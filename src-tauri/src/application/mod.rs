//! Startup, windows, deep links, and the quit flow. Each submodule owns one of these.

mod events;
mod interruptions;
mod links;
mod quit;
mod workspace;

pub use events::{on_page_load, on_run_event, on_window_event, reveal_window, window_ready};
pub use interruptions::{
    request_quit, request_reload, request_update_restart, resolve_interruption, set_dirty_sources,
};
pub use links::{accept_deep_link, deliver_deep_links, on_second_instance};
pub use workspace::{create_window, schedule_session_save, session_of, set_recording, show_workspace};

use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_opener::OpenerExt;
use tauri_specta::Event;

use crate::app_config::{APP_ID, PROTOCOL, is_development};
use crate::commands_registry::CommandId;
use crate::database::Database;
use crate::deep_links::{self, DeepLinkQueue};
use crate::dialogs;
use crate::events::{CommandRun, PreferencesChanged, TasksChanged};
use crate::interruption::InterruptionCoordinator;
use crate::known_links::{self, KnownDestination};
use crate::menu;
use crate::permissions::{PermissionBroker, PermissionCapability};
use crate::preferences::{AppPreferences, PreferencesStore, ThemeMode};
use crate::state::{AppState, DatabaseJobs, lock};
use crate::storage::bootstrap::{ProfileOptions, initialize_profile, prepare_settings};
use crate::storage::debounce::Debouncer;
use crate::tasks::{self, BackgroundTask, CompletionTracker, TaskManager, TaskPersistence};
use crate::updater::Updater;
use crate::windows::{PlacementStore, SavedWindow, WindowRegistry};
use links::listen_for_deep_links;

/// Open storage, restore windows, and start background work. Any storage failure stops startup.
pub fn setup<R: Runtime>(app: &mut tauri::App<R>) -> Result<(), Box<dyn std::error::Error>> {
    let handle = app.handle().clone();
    let state = match open_state(&handle) {
        Ok(state) => state,
        Err(message) => {
            log::error!("Startup failed: {message}");
            dialogs::error(
                &handle,
                "Unable to open application storage",
                &format!(
                    "{message}\n\nCheck disk space and folder permissions. If this profile was opened by a newer app, \
                     install that version. Your existing files have been preserved."
                ),
            );
            std::process::exit(1);
        }
    };
    let restore = state.preferences.get().restore_windows;
    let check_updates = state.preferences.get().check_for_updates_automatically;
    let saved: Vec<SavedWindow> = if restore {
        state.database.load_windows().unwrap_or_default().iter().filter_map(|data| SavedWindow::parse(data)).collect()
    } else {
        Vec::new()
    };
    app.manage(state);
    apply_theme(&handle, handle.state::<AppState>().preferences.get().theme);
    watch_tasks(&handle);
    listen_for_deep_links(&handle);
    menu::install(&handle);

    if saved.is_empty() {
        create_window(&handle, None)?;
    } else {
        for window in saved {
            create_window(&handle, Some(window))?;
        }
    }
    if check_updates {
        let app = handle.clone();
        tauri::async_runtime::spawn(async move {
            tokio::time::sleep(Duration::from_secs(8)).await;
            app.state::<AppState>().updater.check(&app, false).await;
        });
    }
    let state = handle.state::<AppState>();
    state.ready.store(true, Ordering::SeqCst);
    state.tasks.start();
    accept_deep_link(&handle, deep_links::extract(&std::env::args().collect::<Vec<_>>(), PROTOCOL));
    Ok(())
}

fn open_state<R: Runtime>(app: &AppHandle<R>) -> Result<AppState, String> {
    let app_data = app.path().data_dir().map_err(|error| error.to_string())?;
    let override_path = std::env::var_os("TAURI_APP_PROFILE").map(Into::into);
    let profile = initialize_profile(&ProfileOptions {
        app_data: &app_data,
        app_id: APP_ID,
        development: is_development(),
        override_path,
    })
    .map_err(|error| format!("The profile folder is not writable ({error})."))?;
    app.plugin(
        tauri_plugin_log::Builder::new()
            .level(if is_development() { log::LevelFilter::Debug } else { log::LevelFilter::Info })
            // Debug output of the window and webview crates is a line per event, and each one also reaches the
            // webview's console. Keep them at Info; the app's own Debug lines stay.
            .level_for("tao", log::LevelFilter::Info)
            .level_for("wry", log::LevelFilter::Info)
            .level_for("tauri", log::LevelFilter::Info)
            .level_for("tauri_runtime_wry", log::LevelFilter::Info)
            // The plugin default discards the file at 40 KB. Keep five 1 MB files for "Open logs" and bug reports.
            .max_file_size(1_000_000)
            .rotation_strategy(tauri_plugin_log::RotationStrategy::KeepSome(5))
            .targets([
                tauri_plugin_log::Target::new(tauri_plugin_log::TargetKind::Stdout),
                tauri_plugin_log::Target::new(tauri_plugin_log::TargetKind::Folder {
                    path: profile.join("logs"),
                    file_name: None,
                }),
                tauri_plugin_log::Target::new(tauri_plugin_log::TargetKind::Webview),
            ])
            .build(),
    )
    .map_err(|error| error.to_string())?;
    prepare_settings(&profile).map_err(|error| error.to_string())?;
    let mac = cfg!(target_os = "macos");
    let packaged = !is_development();
    let preferences = PreferencesStore::open(&profile, mac, packaged).map_err(|error| error.to_string())?;
    let permissions = PermissionBroker::open(&profile).map_err(|error| error.to_string())?;
    let database = Arc::new(Database::open(&profile.join("app.sqlite")).map_err(|error| error.to_string())?);
    log::info!("SQLite storage ready");
    let persistence: Arc<dyn TaskPersistence> = Arc::new(DatabaseJobs(database.clone()));
    let tasks = TaskManager::new(tasks::default_runner(), Some(persistence)).map_err(|error| error.to_string())?;
    let placement = PlacementStore::new(&profile);
    Ok(AppState {
        profile,
        mac,
        packaged,
        preferences,
        permissions,
        database,
        tasks,
        updater: Updater::default(),
        placement,
        windows: Mutex::new(WindowRegistry::default()),
        interruptions: Mutex::new(InterruptionCoordinator::default()),
        deep_links: Mutex::new(DeepLinkQueue::default()),
        completion: Mutex::new(CompletionTracker::default()),
        last_session: Mutex::new(Vec::new()),
        session_writes: Debouncer::default(),
        ready: false.into(),
        quitting: false.into(),
        shutting_down: false.into(),
        closing_last_window: false.into(),
    })
}

/// Broadcast task changes and notify about completions while no window is focused.
fn watch_tasks<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<AppState>();
    lock(&state.completion).update(&state.tasks.list());
    let handle = app.clone();
    state.tasks.set_listener(Arc::new(move |tasks: Vec<BackgroundTask>| {
        let state = handle.state::<AppState>();
        let fresh = lock(&state.completion).update(&tasks);
        if let Err(error) = TasksChanged(tasks).emit(&handle) {
            log::error!("Unable to send task changes: {error}");
        }
        if state.windows().any_focused() || !state.permissions.is_granted(PermissionCapability::Notifications) {
            return;
        }
        for task in fresh {
            let file = task.result.as_ref().map_or("Your file", |result| result.file_name.as_str());
            let _ =
                handle.notification().builder().title("File hash complete").body(format!("{file} is ready.")).show();
        }
    }));
}

pub fn run_command_in_current_window<R: Runtime>(app: &AppHandle<R>, command: CommandId) {
    let state = app.state::<AppState>();
    let Some(label) = state.windows().current() else {
        return;
    };
    if state.windows().get(&label).is_none_or(|record| record.recording_shortcut) {
        return;
    }
    if let Some(window) = app.get_webview_window(&label) {
        let _ = window.show();
        let _ = window.set_focus();
    }
    let _ = CommandRun(command).emit_to(app, label.as_str());
}

pub fn open_destination<R: Runtime>(app: &AppHandle<R>, destination: KnownDestination) {
    match known_links::url(destination) {
        Ok(url) => {
            if let Err(error) = app.opener().open_url(url.as_str(), None::<&str>) {
                log::error!("Unable to open a destination: {error}");
            }
        }
        Err(error) => log::error!("{error}"),
    }
}

pub fn apply_theme<R: Runtime>(app: &AppHandle<R>, theme: ThemeMode) {
    app.set_theme(match theme {
        ThemeMode::System => None,
        ThemeMode::Light => Some(tauri::Theme::Light),
        ThemeMode::Dark => Some(tauri::Theme::Dark),
    });
}

/// Apply and broadcast a preferences change. Only the native state that changed is touched:
/// rebuilding the menu and resetting the window theme are slow and redraw native chrome.
pub fn preferences_changed<R: Runtime>(app: &AppHandle<R>, before: &AppPreferences, preferences: &AppPreferences) {
    if before.theme != preferences.theme {
        apply_theme(app, preferences.theme);
    }
    if before.shortcuts != preferences.shortcuts {
        menu::install(app);
    }
    if let Err(error) = PreferencesChanged(preferences.clone()).emit(app) {
        log::error!("Unable to send preferences: {error}");
    }
}
