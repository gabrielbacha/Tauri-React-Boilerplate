import { useCallback, type ReactElement } from "react";

import { Progress } from "@/components/arc/progress/progress";
import { useUpdateInfo } from "@/hooks/useSystemSettings";
import { PRODUCT_NAME } from "@/shared/bindings";
import type { UpdateInfo, UpdateState } from "@/shared/desktop-api";
import { errorMessage } from "@/shared/errors";
import { notify } from "@/utils/notify";
import { relativeTime } from "@/utils/time";

import { useDesktop } from "../../context/DesktopContext";
import { useAsyncAction } from "../../hooks/useAsyncAction";
import { useFeedbackAction } from "../../hooks/useFeedbackAction";
import { Button } from "../arc/button/button";
import { Switch } from "../arc/switch/switch";
import { SettingRow, SettingsSection } from "./SettingsPrimitives";

export default function UpdateSettings(): ReactElement | null {
  const { preferences, updatePreferences, updateState, checkForUpdates, appInfo } = useDesktop();
  const info = useUpdateInfo(updateState);
  const { run, pending } = useFeedbackAction();
  const checkAction = useAsyncAction(
    useCallback(async () => {
      await checkForUpdates();
    }, [checkForUpdates]),
  );
  if (!preferences) return null;
  const name = appInfo?.name ?? PRODUCT_NAME;
  const configured = info?.configured ?? true;
  const ready = updateState.status === "ready";
  return (
    <SettingsSection title="Software update">
      <SettingRow
        settingId="software-update"
        title={appInfo ? `Version ${appInfo.version}` : "Version"}
        description={updateDescription(updateState, info, name)}
        footer={
          updateState.status === "downloading" ? (
            <Progress
              value={updateState.percent ?? 0}
              label={`Downloading version ${updateState.version ?? ""}`.trim()}
            />
          ) : null
        }
      >
        <Button
          size="sm"
          variant={ready ? "primary" : "secondary"}
          loading={pending === "restart" || checkAction.isRunning || updateState.status === "checking"}
          disabled={!configured || updateState.status === "downloading"}
          onClick={() => (ready ? void run("restart", () => window.desktop.updates.restart()) : void checkAction.run())}
        >
          {ready ? "Restart to update" : "Check now"}
        </Button>
      </SettingRow>
      <SettingRow
        settingId="automatic-checks"
        title="Check automatically"
        description={`Look for a new version each time ${name} starts and download it in the background. It installs the next time you quit or restart.`}
      >
        <Switch
          aria-label="Check automatically"
          checked={preferences.checkForUpdatesAutomatically}
          disabled={!configured}
          onCheckedChange={(checked) => {
            updatePreferences({ checkForUpdatesAutomatically: checked }).catch((error: unknown) =>
              notify.error(errorMessage(error, "Unable to save that setting. Try again.")),
            );
          }}
        />
      </SettingRow>
    </SettingsSection>
  );
}

function updateDescription(state: UpdateState, info: UpdateInfo | undefined, name: string): string {
  if (info && !info.configured)
    return "This build can't update itself. Release builds signed with an updater key check for new versions.";
  if (state.status === "ready") return `Version ${state.version} is downloaded. Restart ${name} to install it.`;
  if (state.status === "downloading")
    return `${state.version ? `Downloading version ${state.version}` : "Downloading the update"}${state.percent == null ? "…" : ` · ${Math.round(state.percent)}%`}`;
  if (state.status === "checking") return "Checking for a new version…";
  if (state.status === "error") return `${state.message} Check your connection and try again.`;
  if (info?.checkedAt) return `${name} is up to date. Checked ${relativeTime(info.checkedAt)}.`;
  return `Not checked since ${name} started.`;
}
