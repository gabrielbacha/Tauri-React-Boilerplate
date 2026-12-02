//! Commands the windows call. Each is thin: validate, call a service, broadcast the change.
//!
//! Adding a command: write it here, add it to `ipc::builder`, add `allow-<name>` to
//! `permissions/app-commands.toml`, then run `pnpm run bindings`.
//!
//! Tauri runs a non-async command on the main thread, which also drives every window. A command that
//! touches storage (the database, a JSON store, the file system) is `async` and does that work in
//! [`blocking`], so a slow disk never freezes the interface.

pub mod showcase;

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::{AppHandle, Manager, State, WebviewWindow};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_dialog::{MessageDialogButtons, MessageDialogKind, MessageDialogResult};
use tauri_plugin_opener::OpenerExt;
use tauri_specta::Event;
use uuid::Uuid;

use crate::app_config::{PRODUCT_NAME, PROTOCOL};
use crate::application;
use crate::commands_registry::{CommandId, ShortcutOverrides};
use crate::diagnostics::{self, AppInfo, DiagnosticsSnapshot};
use crate::dialogs::{self, Message};
use crate::error::{AppError, AppResult};
use crate::events::{PermissionsChanged, TasksChanged};
use crate::interruption::validate_sources;
use crate::known_links::KnownDestination;
use crate::log_export;
use crate::permissions::{PermissionCapability, PermissionStatus, PromptAnswer};
use crate::preferences::{AppPreferences, LegacyInterfacePreferences, PreferencesPatch};
use crate::state::AppState;
use crate::storage;
use crate::tasks::BackgroundTask;
use crate::updater::{UpdateInfo, UpdateState};
use crate::windows::{WindowSession, WindowSessionPatch};

type Window = WebviewWindow;

/// Run storage work on the blocking thread pool, away from the main thread and the async workers.
pub async fn blocking<T: Send + 'static>(
    app: &AppHandle,
    work: impl FnOnce(&AppHandle, &AppState) -> AppResult<T> + Send + 'static,
) -> AppResult<T> {
    let app = app.clone();
    tauri::async_runtime::spawn_blocking(move || work(&app, &app.state::<AppState>()))
        .await
        .map_err(|_| AppError::internal("The operation stopped unexpectedly."))?
}

/// Broadcast the stored preferences. Reading them here, not passing the caller's copy, means the last
/// event always carries the latest value even when two writes finish out of order.
fn broadcast_preferences(app: &AppHandle, before: &AppPreferences) {
    application::preferences_changed(app, before, &app.state::<AppState>().preferences.get());
}

#[tauri::command]
#[specta::specta]
pub fn app_get_info(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<AppInfo> {
    state.caller(&window)?;
    Ok(diagnostics::app_info(&app))
}

#[tauri::command]
#[specta::specta]
pub fn preferences_get(state: State<'_, AppState>, window: Window) -> AppResult<AppPreferences> {
    state.caller(&window)?;
    Ok(state.preferences.get())
}

#[tauri::command]
#[specta::specta]
pub async fn preferences_update(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    patch: PreferencesPatch,
) -> AppResult<AppPreferences> {
    state.caller(&window)?;
    let (before, preferences) = blocking(&app, move |_, state| {
        let before = state.preferences.get();
        Ok((before, state.preferences.update(patch)?))
    })
    .await?;
    broadcast_preferences(&app, &before);
    Ok(preferences)
}

#[tauri::command]
#[specta::specta]
pub async fn preferences_migrate_interface(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    legacy: LegacyInterfacePreferences,
) -> AppResult<AppPreferences> {
    state.caller(&window)?;
    let (before, preferences) = blocking(&app, move |_, state| {
        let before = state.preferences.get();
        Ok((before, state.preferences.migrate_interface(legacy)?))
    })
    .await?;
    if preferences != before {
        broadcast_preferences(&app, &before);
    }
    Ok(preferences)
}

#[tauri::command]
#[specta::specta]
pub async fn shortcuts_set(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    id: CommandId,
    binding: Option<String>,
) -> AppResult<AppPreferences> {
    state.caller(&window)?;
    if binding.as_ref().is_some_and(|binding| binding.chars().count() > 80) {
        return Err(AppError::invalid("That shortcut is too long."));
    }
    let (before, preferences) = blocking(&app, move |_, state| {
        let before = state.preferences.get();
        let mut shortcuts = before.shortcuts.clone();
        shortcuts.insert(id, binding);
        Ok((before, state.preferences.set_shortcuts(&shortcuts)?))
    })
    .await?;
    broadcast_preferences(&app, &before);
    Ok(preferences)
}

/// Reset one shortcut to its default, or every shortcut when `id` is `null`.
#[tauri::command]
#[specta::specta]
pub async fn shortcuts_reset(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    id: Option<CommandId>,
) -> AppResult<AppPreferences> {
    state.caller(&window)?;
    let (before, preferences) = blocking(&app, move |_, state| {
        let before = state.preferences.get();
        let shortcuts = match id {
            Some(id) => {
                let mut shortcuts = before.shortcuts.clone();
                shortcuts.remove(&id);
                shortcuts
            }
            None => ShortcutOverrides::new(),
        };
        Ok((before, state.preferences.set_shortcuts(&shortcuts)?))
    })
    .await?;
    broadcast_preferences(&app, &before);
    Ok(preferences)
}

/// Suspend native menu accelerators while this window records a shortcut.
#[tauri::command]
#[specta::specta]
pub fn shortcuts_record(app: AppHandle, state: State<'_, AppState>, window: Window, active: bool) -> AppResult<()> {
    state.caller(&window)?;
    application::set_recording(&app, &window, active)
}

#[tauri::command]
#[specta::specta]
pub fn links_open_known_destination(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    destination: KnownDestination,
) -> AppResult<()> {
    state.caller(&window)?;
    let url = crate::known_links::url(destination)?;
    app.opener().open_url(url.as_str(), None::<&str>).map_err(|_| AppError::unavailable("Unable to open the link."))
}

#[tauri::command]
#[specta::specta]
pub fn window_new(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    state.caller(&window)?;
    application::create_window(&app, None).map(|_| ())
}

#[tauri::command]
#[specta::specta]
pub fn window_get_session(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<WindowSession> {
    let label = state.caller(&window)?;
    Ok(application::session_of(&app, &label))
}

#[tauri::command]
#[specta::specta]
pub fn window_set_session(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    patch: WindowSessionPatch,
) -> AppResult<()> {
    let label = state.caller(&window)?;
    {
        let mut registry = state.windows();
        let record = registry.get_mut(&label).ok_or_else(|| AppError::not_found("Window not found."))?;
        record.session.apply(patch)?;
    }
    application::schedule_session_save(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn window_quit(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    state.caller(&window)?;
    application::request_quit(&app);
    Ok(())
}

#[derive(Debug, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct DirtyState {
    pub sources: Vec<String>,
}

/// Report the unsaved sources in this window. Quit, update, and close confirm while any exist.
#[tauri::command]
#[specta::specta]
pub fn lifecycle_set_dirty_state(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    dirty: DirtyState,
) -> AppResult<()> {
    let label = state.caller(&window)?;
    if !validate_sources(&dirty.sources) {
        return Err(AppError::invalid("Report at most 20 unsaved sources of 1–80 characters."));
    }
    application::set_dirty_sources(&app, &label, dirty.sources);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn lifecycle_resolve_interruption(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    id: Uuid,
    proceed: bool,
) -> AppResult<()> {
    let label = state.caller(&window)?;
    application::resolve_interruption(&app, &label, id, proceed);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn updates_get_state(state: State<'_, AppState>, window: Window) -> AppResult<UpdateState> {
    state.caller(&window)?;
    Ok(state.updater.state())
}

#[tauri::command]
#[specta::specta]
pub fn updates_get_info(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<UpdateInfo> {
    state.caller(&window)?;
    Ok(state.updater.info(&app))
}

#[tauri::command]
#[specta::specta]
pub async fn updates_check(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<UpdateState> {
    state.caller(&window)?;
    Ok(state.updater.check(&app, true).await)
}

#[tauri::command]
#[specta::specta]
pub fn updates_restart(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    state.caller(&window)?;
    application::request_update_restart(&app)
}

#[tauri::command]
#[specta::specta]
pub fn tasks_list(state: State<'_, AppState>, window: Window) -> AppResult<Vec<BackgroundTask>> {
    state.caller(&window)?;
    Ok(state.tasks.list())
}

#[tauri::command]
#[specta::specta]
pub async fn tasks_cancel(app: AppHandle, state: State<'_, AppState>, window: Window, id: Uuid) -> AppResult<()> {
    state.caller(&window)?;
    blocking(&app, move |_, state| state.tasks.cancel(id)).await
}

#[tauri::command]
#[specta::specta]
pub async fn tasks_retry(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    id: Uuid,
) -> AppResult<BackgroundTask> {
    state.caller(&window)?;
    blocking(&app, move |_, state| state.tasks.retry(id)).await
}

#[tauri::command]
#[specta::specta]
pub async fn tasks_dismiss(app: AppHandle, state: State<'_, AppState>, window: Window, id: Uuid) -> AppResult<()> {
    state.caller(&window)?;
    blocking(&app, move |_, state| state.tasks.dismiss(id)).await
}

#[tauri::command]
#[specta::specta]
pub fn permissions_list(state: State<'_, AppState>, window: Window) -> AppResult<Vec<PermissionStatus>> {
    state.caller(&window)?;
    Ok(state.permissions.list())
}

/// Ask once with a native prompt. Later calls return the remembered decision.
#[tauri::command]
#[specta::specta]
pub async fn permissions_request(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    capability: PermissionCapability,
) -> AppResult<PermissionStatus> {
    state.caller(&window)?;
    let prompt_app = app.clone();
    let prompt_window = window.clone();
    let status = state
        .permissions
        .request(capability, move |capability| async move {
            let label = match capability {
                PermissionCapability::Notifications => "notifications",
                PermissionCapability::Camera => "the camera",
                PermissionCapability::Microphone => "the microphone",
            };
            let message = format!(
                "Allow {PRODUCT_NAME} to use {label}? Choose a session-only grant, remember the grant, or deny it until \
                 reset in Settings."
            );
            let result = dialogs::ask(
                &prompt_app,
                Some(&prompt_window),
                Message {
                    title: "Permission request",
                    message: &message,
                    kind: MessageDialogKind::Info,
                    buttons: MessageDialogButtons::YesNoCancelCustom(
                        "Allow this session".into(),
                        "Always allow".into(),
                        "Don't allow".into(),
                    ),
                },
            )
            .await;
            match result {
                MessageDialogResult::Yes => PromptAnswer::Session,
                MessageDialogResult::Custom(label) if label == "Allow this session" => PromptAnswer::Session,
                MessageDialogResult::No => PromptAnswer::Always,
                MessageDialogResult::Custom(label) if label == "Always allow" => PromptAnswer::Always,
                _ => PromptAnswer::Deny,
            }
        })
        .await?;
    let _ = PermissionsChanged(state.permissions.list()).emit(&app);
    Ok(status)
}

#[tauri::command]
#[specta::specta]
pub async fn permissions_reset(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    capability: Option<PermissionCapability>,
) -> AppResult<Vec<PermissionStatus>> {
    state.caller(&window)?;
    let statuses = blocking(&app, move |_, state| state.permissions.reset(capability)).await?;
    let _ = PermissionsChanged(state.permissions.list()).emit(&app);
    Ok(statuses)
}

#[tauri::command]
#[specta::specta]
pub fn deep_links_get_protocol(state: State<'_, AppState>, window: Window) -> AppResult<String> {
    state.caller(&window)?;
    Ok(PROTOCOL.to_owned())
}

/// The interface drew its first complete frame. The window, hidden until now, appears.
#[tauri::command]
#[specta::specta]
pub fn window_reveal(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    let label = state.caller(&window)?;
    application::reveal_window(&app, &label);
    Ok(())
}

/// The window listens for events. Queued deep links and interruption requests are delivered now.
#[tauri::command]
#[specta::specta]
pub fn deep_links_ready(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    let label = state.caller(&window)?;
    application::window_ready(&app, &label);
    Ok(())
}

fn diagnostics_for(app: &AppHandle, state: &AppState, label: &str) -> DiagnosticsSnapshot {
    let loaded = state.windows().get(label).is_some_and(|record| record.loaded);
    diagnostics::snapshot(app, state.updater.state().status(), loaded)
}

#[tauri::command]
#[specta::specta]
pub fn diagnostics_get(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<DiagnosticsSnapshot> {
    let label = state.caller(&window)?;
    Ok(diagnostics_for(&app, &state, &label))
}

#[tauri::command]
#[specta::specta]
pub fn diagnostics_copy_report(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    let label = state.caller(&window)?;
    let report = serde_json::to_string_pretty(&diagnostics_for(&app, &state, &label))
        .map_err(|_| AppError::internal("Unable to prepare diagnostics."))?;
    app.clipboard().write_text(report).map_err(|_| AppError::unavailable("Unable to copy diagnostics."))
}

/// Save the diagnostics report and the log files as one zip where the user chooses. `false` when they cancel.
#[tauri::command]
#[specta::specta]
pub async fn diagnostics_export_logs(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<bool> {
    let label = state.caller(&window)?;
    let report = serde_json::to_string_pretty(&diagnostics_for(&app, &state, &label))
        .map_err(|_| AppError::internal("Unable to prepare diagnostics."))?;
    let name = log_export::file_name(PRODUCT_NAME, &chrono::Local::now().format("%Y-%m-%d").to_string());
    let Some(target) = dialogs::save_file(&app, &window, "Export logs", &name, ("Zip archive", &["zip"])).await else {
        return Ok(false);
    };
    blocking(&app, move |_, state| {
        let bytes = log_export::archive(&report, &folder_path(state, AppFolder::Logs)).map_err(|error| {
            log::error!("Log export failed: {error}");
            AppError::storage("Unable to collect the logs.")
        })?;
        storage::atomic::write_user_file(&target, &bytes).map_err(|error| {
            log::error!("Log export failed: {error}");
            AppError::storage("Unable to save the zip.")
        })?;
        Ok(true)
    })
    .await
}

/// A folder of the app's profile the interface can show and open.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Type)]
#[serde(rename_all = "lowercase")]
pub enum AppFolder {
    /// The profile: database, preferences and window sessions.
    Data,
    Logs,
}

#[derive(Debug, Clone, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct AppFolders {
    pub data: String,
    pub logs: String,
}

fn folder_path(state: &AppState, folder: AppFolder) -> std::path::PathBuf {
    match folder {
        AppFolder::Data => state.profile.clone(),
        AppFolder::Logs => state.profile.join("logs"),
    }
}

/// Where the app keeps its data and logs. Paths only: the folders may not exist yet.
#[tauri::command]
#[specta::specta]
pub fn diagnostics_get_folders(state: State<'_, AppState>, window: Window) -> AppResult<AppFolders> {
    state.caller(&window)?;
    let text = |folder| folder_path(&state, folder).to_string_lossy().into_owned();
    Ok(AppFolders { data: text(AppFolder::Data), logs: text(AppFolder::Logs) })
}

#[tauri::command]
#[specta::specta]
pub async fn diagnostics_open_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    folder: AppFolder,
) -> AppResult<()> {
    state.caller(&window)?;
    blocking(&app, move |app, state| {
        let path = folder_path(state, folder);
        let failed = || {
            AppError::unavailable(match folder {
                AppFolder::Data => "Unable to open the data folder.",
                AppFolder::Logs => "Unable to open the logs folder.",
            })
        };
        std::fs::create_dir_all(&path).map_err(|_| failed())?;
        app.opener().open_path(path.to_string_lossy(), None::<&str>).map_err(|_| failed())
    })
    .await
}

/// Whether the app opens when the user logs in. The login item itself is the record, so nothing is stored here.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct LaunchAtLogin {
    /// Development builds never register a login item: it would point at a build folder.
    pub available: bool,
    pub enabled: bool,
}

#[cfg(desktop)]
fn launch_at_login(app: &AppHandle) -> AppResult<LaunchAtLogin> {
    use tauri_plugin_autostart::ManagerExt;

    if crate::app_config::is_development() {
        return Ok(LaunchAtLogin { available: false, enabled: false });
    }
    let enabled = app.autolaunch().is_enabled().map_err(|error| {
        log::error!("Unable to read the login item: {error}");
        AppError::unavailable("Unable to read the login item.")
    })?;
    Ok(LaunchAtLogin { available: true, enabled })
}

#[cfg(not(desktop))]
fn launch_at_login(_app: &AppHandle) -> AppResult<LaunchAtLogin> {
    Ok(LaunchAtLogin { available: false, enabled: false })
}

#[tauri::command]
#[specta::specta]
pub async fn startup_get_launch_at_login(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
) -> AppResult<LaunchAtLogin> {
    state.caller(&window)?;
    blocking(&app, |app, _| launch_at_login(app)).await
}

#[tauri::command]
#[specta::specta]
pub async fn startup_set_launch_at_login(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
    enabled: bool,
) -> AppResult<LaunchAtLogin> {
    state.caller(&window)?;
    blocking(&app, move |app, _| {
        if !launch_at_login(app)?.available {
            return Err(AppError::unavailable("Open at login works only in the installed app."));
        }
        #[cfg(desktop)]
        {
            use tauri_plugin_autostart::ManagerExt;

            let manager = app.autolaunch();
            if enabled { manager.enable() } else { manager.disable() }.map_err(|error| {
                log::error!("Unable to change the login item: {error}");
                AppError::unavailable("Unable to change the login item. Try again.")
            })?;
        }
        #[cfg(not(desktop))]
        let _ = enabled;
        launch_at_login(app)
    })
    .await
}

#[tauri::command]
#[specta::specta]
pub fn diagnostics_reload(app: AppHandle, state: State<'_, AppState>, window: Window) -> AppResult<()> {
    state.caller(&window)?;
    application::request_reload(&app, window.label());
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn diagnostics_reset_preferences(
    app: AppHandle,
    state: State<'_, AppState>,
    window: Window,
) -> AppResult<AppPreferences> {
    state.caller(&window)?;
    let (before, preferences) = blocking(&app, |_, state| {
        let before = state.preferences.get();
        Ok((before, state.preferences.reset()?))
    })
    .await?;
    broadcast_preferences(&app, &before);
    Ok(preferences)
}

/// Broadcast the current task list, for commands that change it outside the manager's own events.
pub fn broadcast_tasks(app: &AppHandle) {
    let _ = TasksChanged(app.state::<AppState>().tasks.list()).emit(app);
}

#[cfg(test)]
mod tests {
    /// Calls that reach storage. A sync command runs on the main thread, so it must not make them.
    const STORAGE_CALLS: [&str; 12] = [
        "database.",
        "preferences.update",
        "preferences.set_shortcuts",
        "preferences.reset",
        "preferences.migrate_interface",
        "permissions.reset",
        "tasks.cancel",
        "tasks.retry",
        "tasks.dismiss",
        "tasks.clear_completed",
        "tasks.start_file_hash",
        "std::fs::",
    ];

    /// Every Rust file in `src/commands/` and `src/features/`, so scaffolded features are checked too.
    fn command_sources() -> Vec<(std::path::PathBuf, String)> {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
        let mut sources = Vec::new();
        for directory in ["commands", "features"] {
            for entry in std::fs::read_dir(root.join(directory)).unwrap() {
                let path = entry.unwrap().path();
                if path.extension().is_some_and(|extension| extension == "rs") {
                    let source = std::fs::read_to_string(&path).unwrap();
                    sources.push((path, source));
                }
            }
        }
        sources
    }

    #[test]
    fn sync_commands_do_not_touch_storage() {
        let sources = command_sources();
        assert!(sources.iter().any(|(path, _)| path.ends_with("commands/showcase.rs")));
        for (path, source) in &sources {
            let source = source.split("#[cfg(test)]").next().unwrap_or_default();
            for command in source.split("#[tauri::command]").skip(1) {
                let body = command.split("\n}\n").next().unwrap_or_default();
                if body.contains("pub async fn") {
                    continue;
                }
                let call = STORAGE_CALLS.iter().find(|call| body.contains(*call));
                assert!(
                    call.is_none(),
                    "a sync command in {} calls {call:?}; make it async and use `blocking`:\n{body}",
                    path.display()
                );
            }
        }
    }
}
