import { useId, useState, type ReactElement } from "react";

import { Badge, type BadgeTone } from "@/components/arc/badge/badge";
import { PRODUCT_NAME } from "@/shared/bindings";
import type { PermissionCapability, PermissionDecision, PermissionStatus } from "@/shared/desktop-api";

import { useDesktop } from "../../context/DesktopContext";
import { useFeedbackAction } from "../../hooks/useFeedbackAction";
import { Button } from "../arc/button/button";
import { ConfirmDialog } from "../common/ConfirmDialog";
import MediaPermissionActions from "../layout/MediaPermissionActions";
import { SettingsSection, platformWords } from "./SettingsPrimitives";

import styles from "./Settings.module.css";

const CAPABILITIES: Record<PermissionCapability, { label: string; use: string }> = {
  notifications: { label: "Notifications", use: "Alerts you when a background task finishes." },
  camera: { label: "Camera", use: "Used only when you test it here." },
  microphone: { label: "Microphone", use: "Used only when you test it here." },
};

const DECISIONS: Record<PermissionDecision, { label: string; tone: BadgeTone }> = {
  prompt: { label: "Asks first", tone: "neutral" },
  session: { label: "Allowed until quit", tone: "info" },
  always: { label: "Allowed", tone: "success" },
  denied: { label: "Not allowed", tone: "danger" },
};

export default function PermissionSettings(): ReactElement {
  const { permissions, appInfo } = useDesktop();
  const { run, pending } = useFeedbackAction();
  const [mediaBusy, setMediaBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const busy = pending !== null || mediaBusy;
  const name = appInfo?.name ?? PRODUCT_NAME;
  const resetPermission = (capability: PermissionCapability): void => {
    void run(capability, () => window.desktop.permissions.reset(capability), "Permission reset");
  };
  const nothingDecided = permissions.every((permission) => permission.decision === "prompt");

  return (
    <SettingsSection
      title="Device access"
      description={`${name} asks before it uses any of these. ${platformWords().system} keeps its own privacy settings, which can still block access after you allow it here.`}
      action={
        <Button
          id="setting-reset-permissions"
          size="sm"
          variant="ghost"
          disabled={busy || nothingDecided}
          onClick={() => setConfirmReset(true)}
        >
          Reset all…
        </Button>
      }
    >
      {permissions.map((permission) => (
        <PermissionRow
          key={permission.capability}
          permission={permission}
          busy={busy}
          pending={pending === permission.capability}
          onBusyChange={setMediaBusy}
          onReset={() => resetPermission(permission.capability)}
        />
      ))}
      <ConfirmDialog
        id="reset-permissions-dialog"
        open={confirmReset}
        title="Reset all permissions?"
        description={`${name} forgets every answer and asks again the next time it needs notifications, the camera or the microphone. Your system privacy settings stay as they are.`}
        confirmLabel="Reset permissions"
        destructive
        busy={pending === "permissions"}
        busyLabel="Resetting…"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() =>
          void run("permissions", () => window.desktop.permissions.reset(), "Permissions reset").finally(() =>
            setConfirmReset(false),
          )
        }
      />
    </SettingsSection>
  );
}

function PermissionRow({
  permission,
  busy,
  pending,
  onBusyChange,
  onReset,
}: {
  permission: PermissionStatus;
  busy: boolean;
  pending: boolean;
  onBusyChange: (busy: boolean) => void;
  onReset: () => void;
}): ReactElement {
  const id = useId();
  const capability = CAPABILITIES[permission.capability];
  const decision = DECISIONS[permission.decision];
  return (
    <div id={`setting-${permission.capability}`} className={styles.row} role="group" aria-labelledby={id}>
      <div className={styles.rowText}>
        <h3 id={id}>
          {capability.label}
          <Badge tone={decision.tone} size="sm">
            {decision.label}
          </Badge>
        </h3>
        <p className={styles.description}>{capability.use}</p>
      </div>
      <MediaPermissionActions permission={permission} disabled={busy} onBusyChange={onBusyChange}>
        <Button
          size="sm"
          variant="ghost"
          loading={pending}
          disabled={!pending && (busy || permission.decision === "prompt")}
          onClick={onReset}
        >
          Reset
        </Button>
      </MediaPermissionActions>
    </div>
  );
}
