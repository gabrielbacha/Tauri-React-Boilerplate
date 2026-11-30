import { useLayoutEffect } from "react";

import { LoadingState } from "@/components/common/ResourceState";
import AdvancedSettings from "@/components/settings/AdvancedSettings";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import PermissionSettings from "@/components/settings/PermissionSettings";
import UpdateSettings from "@/components/settings/UpdateSettings";
import { useDesktop } from "@/context/DesktopContext";
import { CATEGORY_LABELS, focusSetting, type SettingsCategory } from "@/settings/settings-navigation";

import styles from "@/components/settings/Settings.module.css";

export default function SettingsControls({
  section,
  setting,
  embedded = false,
}: {
  section: SettingsCategory;
  setting?: string;
  embedded?: boolean;
}) {
  // Before paint, so a new section never shows one frame at the previous section's scroll position.
  useLayoutEffect(() => {
    if (setting) {
      const frame = requestAnimationFrame(() => focusSetting(setting));
      return () => cancelAnimationFrame(frame);
    }
    if (!embedded) document.querySelector("[data-settings-view]")?.scrollTo(0, 0);
  }, [section, setting, embedded]);
  const { preferences } = useDesktop();
  if (!preferences) {
    return (
      <div className={embedded ? styles.embedded : styles.view} data-settings-view={embedded ? undefined : ""}>
        <LoadingState label="Loading preferences…" />
      </div>
    );
  }
  return (
    <div className={embedded ? styles.embedded : styles.view} data-settings-view={embedded ? undefined : ""}>
      {!embedded ? (
        <header className={styles.heading}>
          <h1>{CATEGORY_LABELS[section]}</h1>
          <p>
            {
              {
                appearance: "Choose how the app looks and moves.",
                updates: "Manage software updates and automatic checks.",
                permissions: "Control access to notifications, camera, and microphone.",
                shortcuts: "Customize keyboard shortcuts.",
                advanced: "Inspect diagnostics and recover your workspace.",
              }[section]
            }
          </p>
        </header>
      ) : null}

      {section === "appearance" ? <AppearanceSettings /> : null}
      {section === "updates" ? <UpdateSettings /> : null}
      {section === "permissions" ? <PermissionSettings /> : null}
      {section === "advanced" ? <AdvancedSettings /> : null}
    </div>
  );
}
