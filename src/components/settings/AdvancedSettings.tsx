import { useState, type ReactElement } from "react";

import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { useDiagnostics } from "@/hooks/useDiagnostics";
import { useAppFolders } from "@/hooks/useSystemSettings";
import { PRODUCT_NAME } from "@/shared/bindings";
import type { AppFolder, DiagnosticsSnapshot } from "@/shared/desktop-api";
import { notify } from "@/utils/notify";

import { useDesktop } from "../../context/DesktopContext";
import { useFeedbackAction } from "../../hooks/useFeedbackAction";
import { Button } from "../arc/button/button";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { RecoverableError } from "../common/ResourceState";
import { SettingRow, SettingsSection, platformWords } from "./SettingsPrimitives";

import styles from "./Settings.module.css";

export default function AdvancedSettings(): ReactElement {
  const { appInfo } = useDesktop();
  const { run, pending, busy } = useFeedbackAction();
  const { data: diagnostics, isError: diagnosticsError, refetch } = useDiagnostics();
  const folders = useAppFolders();
  const [confirmReset, setConfirmReset] = useState(false);
  const name = appInfo?.name ?? PRODUCT_NAME;
  const reveal = platformWords().reveal;
  const openFolder = (folder: AppFolder): void => {
    void run(folder, () => window.desktop.diagnostics.openFolder(folder));
  };
  const folderRow = (folder: AppFolder, settingId: "data-folder" | "logs-folder", title: string, use: string) => {
    const path = folders?.[folder];
    return (
      <SettingRow
        settingId={settingId}
        title={title}
        description={
          <>
            {use}
            <span className={styles.path}>
              {/* Cut at the start, so the folder name stays visible; <bdi> keeps the path itself left to right. */}
              <code title={path}>
                <bdi>{path ?? "—"}</bdi>
              </code>
              {path ? (
                <CopyButton value={path} label={`Copy ${title.toLowerCase()} path`} iconOnly variant="plain" />
              ) : null}
            </span>
          </>
        }
      >
        <Button
          size="sm"
          variant="secondary"
          loading={pending === folder}
          disabled={busy && pending !== folder}
          onClick={() => openFolder(folder)}
        >
          {reveal}
        </Button>
      </SettingRow>
    );
  };

  return (
    <>
      <SettingsSection title="Storage">
        {folderRow(
          "data",
          "data-folder",
          "Data folder",
          "Your saved documents, settings and window layout. Back up this folder to keep them.",
        )}
        {folderRow(
          "logs",
          "logs-folder",
          "Logs",
          "What the app recorded while it ran. Support may ask for these files.",
        )}
        <SettingRow
          settingId="export-logs"
          title="Export logs"
          description="Save the logs and the diagnostics report as one zip to send to support. Unlike the copied report, log files can include folder paths."
        >
          <Button
            size="sm"
            variant="secondary"
            loading={pending === "export"}
            disabled={busy && pending !== "export"}
            onClick={() =>
              void run("export", async () => {
                if (await window.desktop.diagnostics.exportLogs()) notify.success("Logs exported");
              })
            }
          >
            Export…
          </Button>
        </SettingRow>
      </SettingsSection>

      <SettingsSection
        title="Diagnostics"
        description="Versions and health of this window. Copy them into a bug report."
        action={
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
        }
      >
        {diagnosticsError && !diagnostics ? (
          <RecoverableError message="Diagnostics are unavailable." onRetry={() => void refetch()} />
        ) : (
          // Before the first snapshot the same rows show a dash, so the list keeps its size when values arrive.
          <dl id="setting-diagnostics" className={styles.diagnostics} aria-busy={!diagnostics || undefined}>
            {diagnosticRows(diagnostics).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </SettingsSection>

      <SettingsSection title="Troubleshooting">
        <SettingRow
          settingId="reload-renderer"
          title="Reload window"
          description="Start this window's interface again, for when it stops responding. Unsaved changes ask first."
        >
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void run("reload", () => window.desktop.diagnostics.reload())}
          >
            Reload
          </Button>
        </SettingRow>
        <SettingRow
          settingId="reset-preferences"
          title="Reset all settings"
          description="Return appearance, startup, shortcut and update settings to their defaults. Documents, permissions and Open at login stay as they are."
        >
          <Button size="sm" variant="danger" disabled={busy} onClick={() => setConfirmReset(true)}>
            Reset…
          </Button>
        </SettingRow>
      </SettingsSection>

      <ConfirmDialog
        id="reset-preferences-dialog"
        open={confirmReset}
        title="Reset all settings?"
        description={`Every setting in ${name} goes back to its default, in all windows. This can't be undone.`}
        confirmLabel="Reset settings"
        destructive
        busy={pending === "reset"}
        busyLabel="Resetting…"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() =>
          void run("reset", async () => {
            await window.desktop.diagnostics.resetPreferences();
            notify.success("Settings reset");
          }).finally(() => setConfirmReset(false))
        }
      />
    </>
  );
}

const UPDATE_STATUS: Record<string, string> = {
  idle: "Idle",
  checking: "Checking",
  downloading: "Downloading",
  ready: "Ready to install",
  error: "Last check failed",
};

function diagnosticRows(diagnostics: DiagnosticsSnapshot | undefined): Array<[string, string]> {
  if (!diagnostics) return ["App", "System", "Runtime", "Window", "Deep links", "Updates"].map((label) => [label, "—"]);
  const rows: Array<[string, string]> = [
    ["App", `${diagnostics.app.name} ${diagnostics.app.version}${diagnostics.app.packaged ? "" : " (development)"}`],
    ["System", `${platformName(diagnostics.app.platform)} · ${diagnostics.app.arch}`],
    ["Runtime", `Tauri ${diagnostics.versions.tauri} · Webview ${diagnostics.versions.webview}`],
    ["Window", diagnostics.webviewHealth === "healthy" ? "Responding" : "Loading"],
    [
      "Deep links",
      `${diagnostics.app.protocol}:// · ${diagnostics.protocolRegistered ? "registered" : "not registered"}`,
    ],
    ["Updates", UPDATE_STATUS[diagnostics.updateStatus] ?? diagnostics.updateStatus],
  ];
  if (diagnostics.placementError) rows.push(["Window position", diagnostics.placementError]);
  return rows;
}

function platformName(platform: string): string {
  return { macos: "macOS", windows: "Windows", linux: "Linux" }[platform] ?? platform;
}
