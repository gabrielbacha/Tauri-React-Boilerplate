import { useRef, useState, type ReactElement } from "react";

import { useDiagnostics } from "@/hooks/useDiagnostics";
import type { DiagnosticsSnapshot } from "@/shared/desktop-api";
import { RELOAD_DESCRIPTION } from "@/shared/interruptions";
import { notify } from "@/utils/notify";

import { useFeedbackAction } from "../../hooks/useFeedbackAction";
import { Button } from "../arc/button/button";
import { Dialog, DialogContent } from "../arc/dialog/dialog";
import { DialogActions } from "../common/DialogActions";
import { RecoverableError } from "../common/ResourceState";

import styles from "./Settings.module.css";

type Confirmation = "reload" | "reset";

export default function AdvancedSettings(): ReactElement {
  const { run, pending, busy } = useFeedbackAction();
  const { data: diagnostics, isError: diagnosticsError, refetch } = useDiagnostics();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const confirmationTrigger = useRef<HTMLButtonElement | null>(null);

  return (
    <>
      <section>
        <div className={styles.advanced}>
          {diagnosticsError && !diagnostics ? (
            <RecoverableError message="Diagnostics are unavailable." onRetry={() => void refetch()} />
          ) : (
            // Before the first snapshot the same rows show a dash, so the list keeps its size when values arrive.
            <dl id="setting-diagnostics" className={styles.diagnostics} aria-busy={!diagnostics || undefined}>
              {diagnosticRows(diagnostics).map(([label, value]) => (
                <Diagnostic key={label} label={label} value={value} />
              ))}
            </dl>
          )}
          <div className={styles.actions}>
            <Button
              size="sm"
              id="setting-copy-report"

              variant="secondary"
              loading={pending === "copy"}
              disabled={busy && pending !== "copy"}
              onClick={() => void run("copy", () => window.desktop.diagnostics.copyReport(), "Diagnostics copied")}
            >
              Copy diagnostics
            </Button>
            <Button
              size="sm"
              id="setting-open-logs"

              variant="secondary"
              loading={pending === "logs"}
              disabled={busy && pending !== "logs"}
              onClick={() => void run("logs", () => window.desktop.diagnostics.openLogs())}
            >
              Open logs
            </Button>
            <Button
              size="sm"
              id="setting-reload-renderer"
              ref={confirmation === "reload" ? confirmationTrigger : undefined}

              variant="secondary"
              disabled={busy}
              onClick={(event) => {
                confirmationTrigger.current = event.currentTarget;
                void window.desktop.diagnostics.reload();
              }}
            >
              Reload workspace…
            </Button>
            <Button
              size="sm"
              id="setting-reset-preferences"

              variant="danger"
              disabled={busy}
              onClick={(event) => {
                confirmationTrigger.current = event.currentTarget;
                setConfirmation("reset");
              }}
            >
              Reset preferences
            </Button>
          </div>
        </div>
      </section>
      <Dialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirmation(null);
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            confirmationTrigger.current?.focus();
          }}
          onEscapeKeyDown={(event) => busy && event.preventDefault()}
          onInteractOutside={(event) => busy && event.preventDefault()}
          role="alertdialog"
          title={confirmation === "reload" ? "Reload this workspace?" : "Reset preferences?"}
          description={
            confirmation === "reload"
              ? RELOAD_DESCRIPTION
              : "Appearance, sidebar, shortcut, and update settings will return to their defaults."
          }
        >
          <DialogActions>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirmation(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={busy}
              onClick={() =>
                void run("confirm", async () => {
                  if (confirmation === "reload") await window.desktop.diagnostics.reload();
                  else {
                    await window.desktop.diagnostics.resetPreferences();
                    notify.success("Preferences reset");
                  }
                  setConfirmation(null);
                })
              }
            >
              {confirmation === "reload" ? "Reload workspace" : "Reset preferences"}
            </Button>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </>
  );
}

function diagnosticRows(diagnostics: DiagnosticsSnapshot | undefined): Array<[string, string]> {
  if (!diagnostics)
    return ["Application", "System", "Runtime", "Webview", "Protocol", "Updater"].map((label) => [label, "—"]);
  return [
    ["Application", `${diagnostics.app.name} ${diagnostics.app.version}`],
    ["System", `${diagnostics.app.platform} · ${diagnostics.app.arch}`],
    ["Runtime", `Tauri ${diagnostics.versions.tauri} · Webview ${diagnostics.versions.webview}`],
    ["Webview", diagnostics.webviewHealth],
    ["Protocol", `${diagnostics.app.protocol} · ${diagnostics.protocolRegistered ? "registered" : "not registered"}`],
    ["Updater", diagnostics.updateStatus],
  ];
}

function Diagnostic({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
