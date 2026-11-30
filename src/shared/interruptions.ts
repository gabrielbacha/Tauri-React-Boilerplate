export interface InterruptionView {
  kind: "quit" | "install-update" | "close-window" | "reload";
  dirtySources: readonly string[];
  activeTaskCount: number;
}
export function interruptionAction(request: InterruptionView | null): string {
  return request?.kind === "reload"
    ? "Reload"
    : request?.kind === "close-window"
      ? "Close"
      : request?.kind === "install-update"
        ? "Restart"
        : "Quit";
}
/** The one description of a workspace reload, used by every place that confirms it. */
export const RELOAD_DESCRIPTION =
  "Unsaved edits will be discarded. Saved documents and background tasks stay available. Cancel to wait for a save that is still in progress.";

const plural = new Intl.PluralRules("en");
const list = new Intl.ListFormat("en", { type: "conjunction" });
const count = (n: number, one: string, other: string): string => `${n} ${plural.select(n) === "one" ? one : other}`;

export function interruptionDescription(request: InterruptionView | null): string {
  if (!request) return "";
  const details = list.format(
    [
      request.dirtySources.length ? count(request.dirtySources.length, "unsaved item", "unsaved items") : "",
      request.activeTaskCount ? count(request.activeTaskCount, "active task", "active tasks") : "",
    ].filter(Boolean),
  );
  return (
    (details ? `${details[0].toUpperCase()}${details.slice(1)}. ` : "") +
    (request.kind === "reload"
      ? RELOAD_DESCRIPTION
      : "Unsaved edits will be discarded. Saved documents stay. Background tasks are kept, and safe ones restart when the app reopens.")
  );
}
