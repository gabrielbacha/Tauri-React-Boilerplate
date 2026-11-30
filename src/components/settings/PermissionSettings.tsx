import { useState, type ReactElement } from "react";

import type { PermissionCapability } from "@/shared/desktop-api";

import { useDesktop } from "../../context/DesktopContext";
import { useFeedbackAction } from "../../hooks/useFeedbackAction";
import { Button } from "../arc/button/button";
import { ConfirmDialog } from "../common/ConfirmDialog";
import MediaPermissionActions from "../layout/MediaPermissionActions";
import { SettingsSection } from "./SettingsPrimitives";

import styles from "./Settings.module.css";

export default function PermissionSettings(): ReactElement {
  const { permissions } = useDesktop();
  const { run, pending } = useFeedbackAction();
  const [mediaBusy, setMediaBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const busy = pending !== null || mediaBusy;
  const resetPermission = (capability: PermissionCapability): void => {
    void run(capability, () => window.desktop.permissions.reset(capability), "Permission decision reset");
  };

  return (
    <SettingsSection
      title="Permissions"
      action={
        <Button
          size="sm"
          variant="ghost"
          disabled={busy || permissions.every((permission) => permission.decision === "prompt")}
          onClick={() => setConfirmReset(true)}
        >
          Reset all permissions
        </Button>
      }
    >
      {permissions.map((permission) => (
        <div
          key={permission.capability}
          id={`setting-${permission.capability}`}
          className={styles.permission}
          role="group"
          aria-labelledby={`permission-${permission.capability}`}
        >
          <div className={styles.permissionText}>
            <h3 id={`permission-${permission.capability}`}>{capitalize(permission.capability)}</h3>
            <p>In this app · {permissionDescription(permission.decision)}</p>
          </div>
          <MediaPermissionActions permission={permission} disabled={busy} onBusyChange={setMediaBusy}>
            <Button
              size="sm"
              variant="ghost"
              loading={pending === permission.capability}
              disabled={pending !== permission.capability && (busy || permission.decision === "prompt")}
              onClick={() => resetPermission(permission.capability)}
            >
              Reset
            </Button>
          </MediaPermissionActions>
        </div>
      ))}
      <ConfirmDialog
        id="reset-permissions-dialog"
        open={confirmReset}
        title="Reset all permissions?"
        description="The app forgets every decision and asks again the next time it needs notifications, the camera or the microphone."
        confirmLabel="Reset permissions"
        destructive
        busy={pending === "permissions"}
        busyLabel="Resetting…"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() =>
          void run("permissions", () => window.desktop.permissions.reset(), "Permission decisions reset").finally(() =>
            setConfirmReset(false),
          )
        }
      />
      <p className={styles.note}>
        Reset clears this app’s decisions only. Device tests briefly access your camera or microphone, then stop
        immediately.
      </p>
    </SettingsSection>
  );
}

function capitalize(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

function permissionDescription(decision: string): string {
  return (
    {
      prompt: "Ask when needed",
      session: "Allowed for this session",
      always: "Always allowed",
      denied: "Access blocked",
    }[decision] ?? decision
  );
}
