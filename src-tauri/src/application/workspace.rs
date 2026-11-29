//! Opening and showing windows, and saving the window session and placement.

use tauri::{AppHandle, Manager, Runtime, WebviewWindow};
use uuid::Uuid;

use crate::error::{AppError, AppResult};
use crate::interruption::InterruptionCoordinator;
use crate::preferences::ThemeMode;
use crate::state::{AppState, lock};
use crate::windows::{self, SavedWindow, WindowRecord, WindowSession};
use crate::{database, menu};

pub fn create_window<R: Runtime>(app: &AppHandle<R>, saved: Option<SavedWindow>) -> AppResult<String> {
    let state = app.state::<AppState>();
    if state.is(&state.shutting_down) {
        return Err(AppError::unavailable("Application is shutting down."));
    }
    if state.windows().len() >= database::MAX_WINDOWS {
        return Err(AppError::invalid("Close a window before opening another (20 maximum)."));
    }
    let id = saved.as_ref().map_or_else(Uuid::new_v4, |saved| saved.id);
    let placement = saved.as_ref().map(|saved| saved.placement).or_else(|| state.placement.load());
    let dark = state.preferences.get().theme == ThemeMode::Dark;
    let (label, window, placement) = windows::build(app, id, placement, dark)?;
    state.windows().add(
        label.clone(),
        WindowRecord {
            id,
            loaded: false,
            subscribed: false,
            session: saved.map_or_default(|saved| saved.session),
            dirty_sources: Vec::new(),
            close_allowed: false,
            recording_shortcut: false,
            placement,
            interruptions: InterruptionCoordinator::default(),
        },
    );
    drop(window);
    schedule_session_save(app);
    Ok(label)
}

pub fn show_workspace<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<AppState>();
    if state.is(&state.shutting_down) {
        return;
    }
    let label = state.windows().current();
    let label = match label {
        Some(label) => label,
        None => match create_window(app, None) {
            Ok(label) => label,
            Err(error) => {
                log::error!("Unable to open a window: {error}");
                return;
            }
        },
    };
    if let Some(window) = app.get_webview_window(&label) {
        let _ = window.unminimize();
        if state.windows().get(&label).is_some_and(|record| record.loaded) {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

/// Save the window session [`windows::SAVE_DELAY`] after the last change.
pub fn schedule_session_save<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<AppState>();
    if state.is(&state.shutting_down) {
        return;
    }
    *lock(&state.last_session) = state.windows().snapshot();
    let app = app.clone();
    state.session_writes.schedule(windows::SAVE_DELAY, move || {
        let state = app.state::<AppState>();
        if state.is(&state.shutting_down) {
            return;
        }
        let session = lock(&state.last_session).clone();
        if let Err(error) = save_session(&state, &session) {
            log::error!("Unable to save the window session: {error}");
        }
    });
}

pub(super) fn save_session(state: &AppState, windows: &[SavedWindow]) -> AppResult<()> {
    let rows: Vec<(Uuid, String)> =
        windows.iter().filter_map(|window| serde_json::to_string(window).ok().map(|data| (window.id, data))).collect();
    state.database.save_windows(&rows)
}

/// Suspend menu accelerators while a window records a shortcut.
pub fn set_recording<R: Runtime>(app: &AppHandle<R>, window: &WebviewWindow<R>, active: bool) -> AppResult<()> {
    let state = app.state::<AppState>();
    if active && !window.is_focused().unwrap_or(false) {
        return Err(AppError::invalid("Focus the app to record a shortcut."));
    }
    let changed = {
        let mut registry = state.windows();
        let Some(record) = registry.get_mut(window.label()) else {
            return Ok(());
        };
        let changed = record.recording_shortcut != active;
        record.recording_shortcut = active;
        changed
    };
    if changed {
        menu::install(app);
    }
    Ok(())
}

pub(super) fn save_placement<R: Runtime>(app: &AppHandle<R>, label: &str) {
    let state = app.state::<AppState>();
    if state.is(&state.shutting_down) {
        return;
    }
    let Some(window) = app.get_webview_window(label) else {
        return;
    };
    let maximized = window.is_maximized().unwrap_or(false);
    let normal = windows::placement_of(&window);
    let placement = {
        let mut registry = state.windows();
        let Some(record) = registry.get_mut(label) else {
            return;
        };
        if let Some(normal) = normal {
            record.placement = normal;
        }
        record.placement.is_maximized = maximized;
        record.placement
    };
    state.placement.save(app, placement);
    schedule_session_save(app);
}

pub fn session_of<R: Runtime>(app: &AppHandle<R>, label: &str) -> WindowSession {
    app.state::<AppState>().windows().get(label).map_or_default(|record| record.session.clone())
}
