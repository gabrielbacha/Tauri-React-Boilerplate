//! The shutdown sequence: stop tasks, save, close storage, then exit or restart.

use std::sync::atomic::Ordering;

use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_dialog::{MessageDialogButtons, MessageDialogKind, MessageDialogResult};

use super::workspace::save_session;
use crate::dialogs::{self, Message};
use crate::shutdown::{ShutdownChoice, ShutdownSteps, finish_shutdown};
use crate::state::{AppState, lock};

pub(super) fn spawn_shutdown<R: Runtime>(app: &AppHandle<R>, update: bool) {
    let state = app.state::<AppState>();
    if state.shutting_down.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let mut steps = AppShutdown { app: app.clone() };
        if !finish_shutdown(update, &mut steps).await {
            app.state::<AppState>().shutting_down.store(false, Ordering::SeqCst);
        }
    });
}

struct AppShutdown<R: Runtime> {
    app: AppHandle<R>,
}

impl<R: Runtime> ShutdownSteps for AppShutdown<R> {
    async fn stop(&mut self) {
        self.app.state::<AppState>().tasks.stop().await;
    }

    fn save(&mut self) -> Result<(), String> {
        let state = self.app.state::<AppState>();
        state.tasks.save_stopped().map_err(|error| error.to_string())?;
        let windows = {
            let registry = state.windows();
            if registry.is_empty() { lock(&state.last_session).clone() } else { registry.snapshot() }
        };
        save_session(&state, &windows).map_err(|error| error.to_string())?;
        state.placement.flush().map_err(|error| error.to_string())
    }

    fn close(&mut self) -> Result<(), String> {
        self.app.state::<AppState>().database.close().map_err(|error| error.to_string())
    }

    fn install(&mut self) -> Result<(), String> {
        self.app.state::<AppState>().updater.install().map_err(|error| error.to_string())
    }

    fn restart(&mut self) {
        self.app.state::<AppState>().quitting.store(true, Ordering::SeqCst);
        self.app.restart();
    }

    fn exit(&mut self, code: i32) {
        self.app.state::<AppState>().quitting.store(true, Ordering::SeqCst);
        self.app.exit(code);
    }

    async fn on_install_failure(&mut self, error: String) {
        log::error!("Update installation failed: {error}");
        dialogs::ask(
            &self.app,
            None,
            Message {
                title: "Unable to install update",
                message: "The update could not be installed. Your saved data is preserved. The app will close; reopen it to continue and try updating again.",
                kind: MessageDialogKind::Error,
                buttons: MessageDialogButtons::Ok,
            },
        ).await;
    }

    fn recover(&mut self) {
        self.app.state::<AppState>().tasks.resume_after_shutdown();
    }

    async fn on_failure(&mut self, error: String) -> ShutdownChoice {
        log::error!("Unable to complete shutdown: {error}");
        let result = dialogs::ask(
            &self.app,
            None,
            Message {
                title: "Unable to save before quitting",
                message: "Storage could not be saved. Free disk space or fix folder permissions, then retry. Previously saved \
                          data is preserved. Quit without saving discards unsaved edits and will not install an update.",
                kind: MessageDialogKind::Error,
                buttons: MessageDialogButtons::YesNoCancelCustom("Retry".into(), "Quit without saving".into(), "Cancel".into()),
            },
        )
        .await;
        match result {
            MessageDialogResult::Yes => ShutdownChoice::Retry,
            MessageDialogResult::No => ShutdownChoice::Quit,
            MessageDialogResult::Custom(label) if label == "Retry" => ShutdownChoice::Retry,
            MessageDialogResult::Custom(label) if label == "Quit without saving" => ShutdownChoice::Quit,
            _ => ShutdownChoice::Cancel,
        }
    }
}
