import { useEffect, useRef, useState, type ReactNode } from "react";

import type { PermissionStatus } from "@/shared/desktop-api";

import { Button } from "../arc/button/button";
import { platformWords } from "../settings/SettingsPrimitives";

import styles from "../settings/Settings.module.css";

export default function MediaPermissionActions({
  permission,
  disabled,
  onBusyChange,
  children,
}: {
  children?: ReactNode;
  permission: PermissionStatus;
  disabled: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const mounted = useRef(true);
  const pending = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const granted = permission.decision === "session" || permission.decision === "always";
  const device = permission.capability === "camera" ? "camera" : "microphone";
  async function run(): Promise<void> {
    if (pending.current) return;
    pending.current = true;
    onBusyChange?.(true);
    setBusy(true);
    setMessage("");
    try {
      const status = await window.desktop.permissions.request(permission.capability);
      if (status.decision !== "session" && status.decision !== "always") {
        if (mounted.current) setMessage("Not allowed. Reset this permission to be asked again.");
        return;
      }
      if (!mounted.current) return;
      if (permission.capability === "notifications") {
        setMessage("Notifications are allowed.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia(
        permission.capability === "camera" ? { video: true } : { audio: true },
      );
      try {
        if (mounted.current) setMessage(`The ${device} works. Nothing was recorded, and it is off again.`);
      } finally {
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch (error) {
      if (mounted.current)
        setMessage(
          error instanceof DOMException && error.name === "NotFoundError"
            ? `No ${device} was found. Connect one and test again.`
            : error instanceof DOMException && error.name === "NotAllowedError"
              ? `${platformWords().system} blocks the ${device} for this app. Allow it in your system privacy settings, then test again. Reset here doesn't change that setting.`
              : `Unable to use the ${device}. Check that no other app is using it, then test again.`,
        );
    } finally {
      pending.current = false;
      onBusyChange?.(false);
      if (mounted.current) setBusy(false);
    }
  }
  // Allowed notifications have nothing to test: the next finished task shows one.
  const action = granted && permission.capability === "notifications" ? null : granted ? "Test" : "Ask now";
  return (
    <div className={styles.permissionControls}>
      <div className={styles.permissionActions}>
        {action ? (
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            disabled={!busy && (disabled || permission.decision === "denied")}
            onClick={() => void run()}
          >
            {action}
          </Button>
        ) : null}
        {children}
      </div>
      {message ? (
        <p role="status" className={styles.feedback}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
