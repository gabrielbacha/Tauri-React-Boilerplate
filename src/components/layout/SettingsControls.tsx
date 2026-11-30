import { useLayoutEffect } from "react";

import { LoadingState } from "@/components/common/ResourceState";
import AdvancedSettings from "@/components/settings/AdvancedSettings";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import GeneralSettings from "@/components/settings/GeneralSettings";
import PermissionSettings from "@/components/settings/PermissionSettings";
import UpdateSettings from "@/components/settings/UpdateSettings";
import { useDesktop } from "@/context/DesktopContext";
import { CATEGORIES, focusSetting, type SettingsCategory } from "@/settings/settings-navigation";

import ShortcutSettings from "./ShortcutSettings";

import styles from "@/components/settings/Settings.module.css";

const PAGES: Record<SettingsCategory, () => React.ReactElement | null> = {
  general: GeneralSettings,
  appearance: AppearanceSettings,
  shortcuts: ShortcutSettings,
  permissions: PermissionSettings,
  updates: UpdateSettings,
  advanced: AdvancedSettings,
};

/** One settings category: the Settings page, or the same controls inside an Overview panel (`embedded`). */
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
  const Page = PAGES[section];
  return (
    <div className={embedded ? styles.embedded : styles.view} data-settings-view={embedded ? undefined : ""}>
      {embedded ? null : (
        <header className={styles.heading}>
          <h1>{CATEGORIES[section].label}</h1>
          <p>{CATEGORIES[section].description}</p>
        </header>
      )}
      {preferences ? <Page /> : <LoadingState label="Loading settings…" />}
    </div>
  );
}
