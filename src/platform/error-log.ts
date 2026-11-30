import { isTauri } from "@tauri-apps/api/core";
import { error as logError } from "@tauri-apps/plugin-log";

import { serializeError } from "@/components/dev/debug-events";

/** Send one line to the application log. A failed log call is dropped: it must never raise a new rejection,
 * which this module would catch and try to log again, without end. */
function record(message: string): void {
  logError(message).catch(() => undefined);
}

/** Send uncaught interface errors to the application log, beside the Rust log lines. */
export function installErrorLog(): void {
  // Outside Tauri (the interface opened in a browser) there is no log to write to.
  if (!isTauri()) return;
  window.addEventListener("error", (event) => {
    record(`Uncaught interface error: ${event.message}`);
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = serializeError(event.reason);
    record(`Unhandled interface rejection: ${reason.name}: ${reason.message}`);
  });
}
