import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";

import type { DiagnosticsSnapshot } from "@/shared/desktop-api";
import { RELOAD_DESCRIPTION } from "@/shared/interruptions";
import { notify } from "@/utils/notify";

import { useFeedbackAction } from "../../hooks/useFeedbackAction";
import { Button } from "../arc/button/button";
import { Dialog, DialogContent } from "../arc/dialog/dialog";
import { DialogActions } from "../common/DialogActions";
import { LoadingState, RecoverableError } from "../common/ResourceState";

import styles from "./Settings.module.css";

type Confirmation = "reload" | "reset";

export default function AdvancedSettings(): ReactElement {
  const { run, pending, busy } = useFeedbackAction();
  const [diagnostics, setDiagnostics] = useState<DiagnosticsSnapshot | null>(null);
  const [diagnosticsError, setDiagnosticsError] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const confirmationTrigger = useRef<HTMLButtonElement | null>(null);

  const loadDiagnostics = useCallback(async (): Promise<void> => {
    try {
      const nextDiagnostics = await window.desktop.diagnostics.get();
      setDiagnostics(nextDiagnostics);
      setDiagnosticsError(false);
    } catch {
      setDiagnosticsError(true);
    }
  }, []);
  useEffect(() => {
    void loadDiagnostics();
  }, [loadDiagnostics]);
  return (
    <>
      <section>
        <div className={styles.advanced}>
          {diagnosticsError ? (
            <RecoverableError message="Diagnostics are unavailable." onRetry={() => void loadDiagnostics()} />
          ) : !diagnostics ? (
            <LoadingState label="Collecting diagnostics…" />
          ) : (
            <dl id="setting-diagnostics" tabIndex={-1} className={styles.diagnostics}>
              <Diagnostic label="Application" value={`${diagnostics.app.name} ${diagnostics.app.version}`} />
              <Diagnostic label="System" value={`${diagnostics.app.platform} · ${diagnostics.app.arch}`} />
              <Diagnostic
                label="Runtime"
                value={`Tauri ${diagnostics.versions.tauri} · Webview ${diagnostics.versions.webview}`}
              />
              <Diagnostic label="Webview" value={diagnostics.webviewHealth} />
              <Diagnostic
                label="Protocol"
                value={`${diagnostics.app.protocol} · ${diagnostics.protocolRegistered ? "registered" : "not registered"}`}
              />
              <Diagnostic label="Updater" value={diagnostics.updateStatus} />
            </dl>
          )}
          <div className={styles.actions}>
            <Button
              id="setting-copy-report"
              size="sm"
              variant="secondary"
              loading={pending === "copy"}
              disabled={busy && pending !== "copy"}
              onClick={() => void run("copy", () => window.desktop.diagnostics.copyReport(), "Diagnostics copied")}
            >
              {pending === "copy" ? "Copying…" : "Copy diagnostics"}
            </Button>
            <Button
              id="setting-open-logs"
              size="sm"
              variant="secondary"
              loading={pending === "logs"}
              disabled={busy && pending !== "logs"}
              onClick={() => void run("logs", () => window.desktop.diagnostics.openLogs())}
            >
              Open logs
            </Button>
            <Button
              id="setting-reload-renderer"
              ref={confirmation === "reload" ? confirmationTrigger : undefined}
              size="sm"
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
              id="setting-reset-preferences"
              size="sm"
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
            <Button variant="secondary" disabled={busy} onClick={() => setConfirmation(null)}>
              Cancel
            </Button>
            <Button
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
              {confirmation === "reload"
                ? busy
                  ? "Reloading…"
                  : "Reload workspace"
                : busy
                  ? "Resetting…"
                  : "Reset preferences"}
            </Button>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Diagnostic({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
