//! Quit, update-restart, reload and close requests that may interrupt unsaved work.

use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_dialog::{MessageDialogButtons, MessageDialogKind, MessageDialogResult};
use tauri_specta::Event;
use uuid::Uuid;

use super::quit::spawn_shutdown;
use crate::dialogs::{self, Message};
use crate::error::{AppError, AppResult};
use crate::events::InterruptionRequested;
use crate::interruption::{Delivery, InterruptionKind, InterruptionRequest, Proceed, RequestOutcome};
use crate::state::{AppState, lock};

pub(super) enum Scope {
    Global,
    Window(String),
}

pub fn request_quit<R: Runtime>(app: &AppHandle<R>) {
    let app_for_action = app.clone();
    request(app, &Scope::Global, InterruptionKind::Quit, Box::new(move || spawn_shutdown(&app_for_action, false)));
}

pub fn request_update_restart<R: Runtime>(app: &AppHandle<R>) -> AppResult<()> {
    if !app.state::<AppState>().updater.is_ready() {
        return Err(AppError::invalid("No downloaded update is ready."));
    }
    let app_for_action = app.clone();
    request(
        app,
        &Scope::Global,
        InterruptionKind::InstallUpdate,
        Box::new(move || spawn_shutdown(&app_for_action, true)),
    );
    Ok(())
}

pub fn request_reload<R: Runtime>(app: &AppHandle<R>, label: &str) {
    let app_for_action = app.clone();
    let owned_label = label.to_owned();
    request(
        app,
        &Scope::Window(label.to_owned()),
        InterruptionKind::Reload,
        Box::new(move || {
            if let Some(window) = app_for_action.get_webview_window(&owned_label)
                && let Err(error) = window.reload()
            {
                log::error!("Unable to reload workspace: {error}");
            }
        }),
    );
}

pub(super) fn request<R: Runtime>(app: &AppHandle<R>, scope: &Scope, kind: InterruptionKind, proceed: Proceed) {
    let state = app.state::<AppState>();
    // Lock order is always window registry, then interruptions. Task counts are read before either.
    let active_tasks = state.tasks.active_count();
    let outcome = {
        let mut registry = state.windows();
        match scope {
            Scope::Global => {
                let current = registry.current();
                let mut coordinator = lock(&state.interruptions);
                coordinator.set_dirty_sources(registry.dirty_sources());
                coordinator.request(kind, active_tasks, proceed, |label| registry.is_ready(label), current)
            }
            Scope::Window(label) => {
                let ready = registry.is_ready(label);
                let Some(record) = registry.get_mut(label) else {
                    return;
                };
                record.interruptions.request(kind, 0, proceed, |_| ready, Some(label.clone()))
            }
        }
    };
    match outcome {
        RequestOutcome::Proceed(action) => action(),
        RequestOutcome::Deliver(delivery) => deliver(app, scope, delivery),
    }
}

fn deliver<R: Runtime>(app: &AppHandle<R>, scope: &Scope, delivery: Delivery) {
    match delivery {
        Delivery::Nothing => {}
        Delivery::Window(label, request) => {
            if let Some(window) = app.get_webview_window(&label) {
                let _ = window.show();
                let _ = window.set_focus();
            }
            if let Err(error) = InterruptionRequested(request).emit_to(app, label.as_str()) {
                log::error!("Unable to deliver an interruption request: {error}");
            }
        }
        Delivery::Native(request) => {
            let app = app.clone();
            let scope = match scope {
                Scope::Global => Scope::Global,
                Scope::Window(label) => Scope::Window(label.clone()),
            };
            tauri::async_runtime::spawn(async move {
                let proceed = native_confirm(&app, &scope, &request).await;
                let action = resolve_in(&app, &scope, request.id, proceed, None);
                if let Some(action) = action {
                    action();
                }
            });
        }
    }
}

async fn native_confirm<R: Runtime>(app: &AppHandle<R>, scope: &Scope, request: &InterruptionRequest) -> bool {
    let plural = |count: usize, noun: &str| format!("{count} {noun}{}", if count == 1 { "" } else { "s" });
    let mut parts = Vec::new();
    if !request.dirty_sources.is_empty() {
        parts.push(plural(request.dirty_sources.len(), "unsaved source"));
    }
    if request.active_task_count > 0 {
        parts.push(plural(request.active_task_count as usize, "active background task"));
    }
    let (title, action) = match request.kind {
        InterruptionKind::CloseWindow => ("Close window?", "Close"),
        InterruptionKind::Reload => ("Reload workspace?", "Reload"),
        InterruptionKind::Quit => ("Quit application?", "Quit"),
        InterruptionKind::InstallUpdate => ("Restart to install update?", "Restart"),
    };
    let message = format!(
        "Work in progress will be interrupted: {}. Unsaved edits will be discarded. Background jobs are preserved for recovery.",
        if parts.is_empty() { "the renderer will restart".to_owned() } else { parts.join(" and ") }
    );
    let parent = match scope {
        Scope::Window(label) => app.get_webview_window(label),
        Scope::Global => app.state::<AppState>().windows().current().and_then(|label| app.get_webview_window(&label)),
    };
    let result = dialogs::ask(
        app,
        parent.as_ref(),
        Message {
            title,
            message: &message,
            kind: MessageDialogKind::Warning,
            buttons: MessageDialogButtons::OkCancelCustom(action.into(), "Cancel".into()),
        },
    )
    .await;
    matches!(result, MessageDialogResult::Ok) || result == MessageDialogResult::Custom(action.into())
}

fn resolve_in<R: Runtime>(
    app: &AppHandle<R>,
    scope: &Scope,
    id: Uuid,
    proceed: bool,
    sender: Option<&str>,
) -> Option<Proceed> {
    let state = app.state::<AppState>();
    match scope {
        Scope::Global => lock(&state.interruptions).resolve(id, proceed, sender),
        Scope::Window(label) => state.windows().get_mut(label)?.interruptions.resolve(id, proceed, None),
    }
}

/// A window answered an interruption request.
pub fn resolve_interruption<R: Runtime>(app: &AppHandle<R>, label: &str, id: Uuid, proceed: bool) {
    let window_action = resolve_in(app, &Scope::Window(label.to_owned()), id, proceed, None);
    let global_action = resolve_in(app, &Scope::Global, id, proceed, Some(label));
    for action in [window_action, global_action].into_iter().flatten() {
        action();
    }
}

/// Re-send pending requests once a window can show them.
pub fn deliver_pending_interruptions<R: Runtime>(app: &AppHandle<R>, label: &str) {
    let state = app.state::<AppState>();
    let window_delivery = {
        let mut registry = state.windows();
        let ready = registry.is_ready(label);
        registry.get_mut(label).map(|record| record.interruptions.deliver_pending(|_| ready, Some(label.to_owned())))
    };
    if let Some(delivery) = window_delivery {
        deliver(app, &Scope::Window(label.to_owned()), delivery);
    }
    let global_delivery = {
        let registry = state.windows();
        let current = registry.current();
        lock(&state.interruptions).deliver_pending(|candidate| registry.is_ready(candidate), current)
    };
    deliver(app, &Scope::Global, global_delivery);
}

pub fn set_dirty_sources<R: Runtime>(app: &AppHandle<R>, label: &str, sources: Vec<String>) {
    let state = app.state::<AppState>();
    let mut registry = state.windows();
    if let Some(record) = registry.get_mut(label) {
        record.interruptions.set_dirty_sources(sources.clone());
        record.dirty_sources = sources;
    }
    lock(&state.interruptions).set_dirty_sources(registry.dirty_sources());
}
