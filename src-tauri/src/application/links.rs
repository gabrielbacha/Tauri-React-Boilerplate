//! Deep links: registration, second launches, and delivery to the current window.

use tauri::{AppHandle, Manager, Runtime};
use tauri_specta::Event;

use super::workspace::show_workspace;
use crate::app_config::PROTOCOL;
#[cfg(any(windows, target_os = "linux"))]
use crate::app_config::is_development;
use crate::deep_links::{self, DeepLinkIntent};
use crate::events::DeepLinkOpened;
use crate::state::{AppState, lock};

pub(super) fn listen_for_deep_links<R: Runtime>(app: &AppHandle<R>) {
    #[cfg(desktop)]
    {
        use tauri_plugin_deep_link::DeepLinkExt;
        let links = app.deep_link();
        // Packaged Windows and Linux builds register at install time; development builds register here.
        #[cfg(any(windows, target_os = "linux"))]
        if is_development()
            && let Err(error) = links.register_all()
        {
            log::warn!("Unable to register the development protocol: {error}");
        }
        let handle = app.clone();
        links.on_open_url(move |event| {
            for url in event.urls() {
                accept_deep_link(&handle, deep_links::parse(url.as_str(), PROTOCOL));
            }
        });
        if let Ok(Some(urls)) = links.get_current() {
            for url in urls {
                accept_deep_link(app, deep_links::parse(url.as_str(), PROTOCOL));
            }
        }
    }
}

/// Another launch forwards its arguments here (Windows and Linux deep links arrive this way).
pub fn on_second_instance<R: Runtime>(app: &AppHandle<R>, argv: &[String]) {
    accept_deep_link(app, deep_links::extract(argv, PROTOCOL));
    if app.state::<AppState>().is(&app.state::<AppState>().ready) {
        show_workspace(app);
    }
}

pub fn accept_deep_link<R: Runtime>(app: &AppHandle<R>, intent: Option<DeepLinkIntent>) {
    let Some(intent) = intent else { return };
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    lock(&state.deep_links).push(intent);
    if state.is(&state.ready) {
        show_workspace(app);
        deliver_deep_links(app);
    }
}

pub fn deliver_deep_links<R: Runtime>(app: &AppHandle<R>) {
    let state = app.state::<AppState>();
    let label = {
        let registry = state.windows();
        registry.current().filter(|label| registry.is_ready(label))
    };
    let Some(label) = label else { return };
    lock(&state.deep_links).deliver(|intent| match DeepLinkOpened(intent.clone()).emit_to(app, label.as_str()) {
        Ok(()) => true,
        Err(error) => {
            log::error!("Unable to deliver a deep link: {error}");
            false
        }
    });
}
