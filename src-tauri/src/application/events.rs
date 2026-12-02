//! Page-load, window and run-loop events.

use std::sync::atomic::Ordering;
use std::time::Duration;

use tauri::webview::{PageLoadEvent, PageLoadPayload};
use tauri::{AppHandle, Manager, RunEvent, Runtime, Webview, Window, WindowEvent};

use super::interruptions::{Scope, deliver_pending_interruptions, request, request_quit};
use super::links::deliver_deep_links;
#[cfg(target_os = "macos")]
use super::workspace::show_workspace;
use super::workspace::{save_placement, schedule_session_save};
use crate::interruption::{InterruptionKind, Proceed};
use crate::menu;
use crate::state::{AppState, lock};
use crate::windows::lifecycle::{CloseAction, close_action};

/// How long a loaded page may take to draw its first frame before the window is shown anyway.
/// A cold development start transforms every module first, so this is generous.
const REVEAL_FALLBACK: Duration = Duration::from_secs(5);

/// Show a hidden window and focus it. A visible window, such as one whose page reloaded, is left alone.
///
/// Debug builds only show it. `tauri dev` relaunches the app after every Rust change, and focusing would pull it in
/// front of whatever you are working in. A window you open from inside the app still becomes the key window,
/// because the app is already active then.
pub fn reveal_window<R: Runtime>(app: &AppHandle<R>, label: &str) {
    let Some(window) = app.get_webview_window(label) else {
        return;
    };
    if window.is_visible().unwrap_or(true) {
        return;
    }
    let _ = window.show();
    #[cfg(not(debug_assertions))]
    let _ = window.set_focus();
}

pub fn on_page_load<R: Runtime>(webview: &Webview<R>, payload: &PageLoadPayload<'_>) {
    let app = webview.app_handle();
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    let label = webview.label().to_owned();
    match payload.event() {
        PageLoadEvent::Started => {
            let stopped_recording = {
                let mut registry = state.windows();
                let Some(record) = registry.get_mut(&label) else {
                    return;
                };
                record.loaded = false;
                record.subscribed = false;
                std::mem::take(&mut record.recording_shortcut)
            };
            if stopped_recording {
                menu::install(app);
            }
        }
        PageLoadEvent::Finished => {
            if let Some(record) = state.windows().get_mut(&label) {
                record.loaded = true;
            }
            // The interface reveals the window once its first complete frame is drawn (`window_reveal`), so the
            // loading steps never show. If the interface fails before that, the window still appears.
            let app = app.clone();
            tauri::async_runtime::spawn(async move {
                tokio::time::sleep(REVEAL_FALLBACK).await;
                reveal_window(&app, &label);
            });
        }
    }
}

/// The window subscribed to events and can receive deep links and interruption requests.
pub fn window_ready<R: Runtime>(app: &AppHandle<R>, label: &str) {
    if let Some(record) = app.state::<AppState>().windows().get_mut(label) {
        record.subscribed = true;
    }
    log::info!("Window bridge ready");
    deliver_deep_links(app);
    deliver_pending_interruptions(app, label);
}

pub fn on_window_event<R: Runtime>(window: &Window<R>, event: &WindowEvent) {
    let app = window.app_handle();
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    let label = window.label().to_owned();
    match event {
        WindowEvent::Focused(focused) => {
            let stopped_recording = {
                let mut registry = state.windows();
                registry.set_focused(&label, *focused);
                match registry.get_mut(&label) {
                    Some(record) if !focused => std::mem::take(&mut record.recording_shortcut),
                    _ => false,
                }
            };
            if stopped_recording {
                menu::install(app);
            }
        }
        WindowEvent::Moved(_) | WindowEvent::Resized(_) => save_placement(app, &label),
        WindowEvent::CloseRequested { api, .. } => {
            save_placement(app, &label);
            let action = {
                let registry = state.windows();
                let Some(record) = registry.get(&label) else {
                    return;
                };
                close_action(
                    state.mac,
                    state.is(&state.quitting),
                    record.close_allowed,
                    registry.len() == 1,
                    !record.dirty_sources.is_empty(),
                )
            };
            match action {
                CloseAction::Allow => {}
                CloseAction::Quit => {
                    api.prevent_close();
                    request_quit(app);
                }
                CloseAction::Confirm => {
                    api.prevent_close();
                    let app_for_action = app.clone();
                    let target = label.clone();
                    let proceed: Proceed = Box::new(move || {
                        let state = app_for_action.state::<AppState>();
                        if let Some(record) = state.windows().get_mut(&target) {
                            record.close_allowed = true;
                        }
                        if let Some(window) = app_for_action.get_webview_window(&target) {
                            let _ = window.close();
                        }
                    });
                    request(app, &Scope::Window(label), InterruptionKind::CloseWindow, proceed);
                }
            }
        }
        WindowEvent::Destroyed => {
            let (empty, recording_changed) = {
                let mut registry = state.windows();
                let removed = registry.remove(&label);
                lock(&state.interruptions).set_dirty_sources(registry.dirty_sources());
                (registry.is_empty(), removed.is_some_and(|record| record.recording_shortcut))
            };
            if recording_changed {
                menu::install(app);
            }
            if empty && state.mac && !state.is(&state.quitting) {
                state.closing_last_window.store(true, Ordering::SeqCst);
            }
            if !state.is(&state.shutting_down) && !empty {
                schedule_session_save(app);
            }
        }
        _ => {}
    }
}

pub fn on_run_event<R: Runtime>(app: &AppHandle<R>, event: &RunEvent) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    match event {
        RunEvent::ExitRequested { api, code, .. } => {
            if state.is(&state.quitting) {
                return;
            }
            api.prevent_exit();
            // macOS keeps running without windows; the Dock icon reopens the workspace.
            if code.is_none() && state.closing_last_window.swap(false, Ordering::SeqCst) {
                return;
            }
            request_quit(app);
        }
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { has_visible_windows, .. } if !has_visible_windows && state.is(&state.ready) => {
            show_workspace(app);
        }
        _ => {}
    }
}
