import type { ReactElement } from "react";

import { useShortcutLabel } from "@/actions/workspace-actions";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { SelectMenu } from "@/components/common/SelectMenu";
import { SettingRow, SettingsSection, platformWords } from "@/components/settings/SettingsPrimitives";
import { useDesktop } from "@/context/DesktopContext";
import { useInterfacePreferences, ZOOM_LEVELS } from "@/preferences/interface-preferences";
import type { AppPreferences, MotionPreference, ThemeMode } from "@/shared/desktop-api";
import { errorMessage } from "@/shared/errors";
import { notify } from "@/utils/notify";

const THEMES: Array<{ value: ThemeMode; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const MOTION: Array<{ value: MotionPreference; label: string }> = [
  { value: "system", label: "Follow system" },
  { value: "reduced", label: "Reduced" },
  { value: "full", label: "Full" },
];

export default function AppearanceSettings(): ReactElement | null {
  const { preferences, updatePreferences } = useDesktop();
  const interfacePreferences = useInterfacePreferences();
  const shortcutLabel = useShortcutLabel();
  if (!preferences) return null;
  const words = platformWords();
  const mac = window.desktop.window.platform === "macos";
  const zoomKeys = [shortcutLabel("zoomIn", mac), shortcutLabel("zoomOut", mac)].filter(Boolean);
  // Controls move on click; a change Rust refuses returns to the saved value with a toast.
  const save = (patch: Partial<AppPreferences>): void => {
    updatePreferences(patch).catch((error: unknown) =>
      notify.error(errorMessage(error, "Unable to save that setting. Try again.")),
    );
  };
  return (
    <>
      <SettingsSection title="Theme">
        <SettingRow
          settingId="theme"
          title="Theme"
          description={`System switches between light and dark with ${words.system}.`}
        >
          <SegmentedControl
            label="Theme"
            options={THEMES}
            value={preferences.theme}
            onValueChange={(theme) => save({ theme: theme as ThemeMode })}
          />
        </SettingRow>
      </SettingsSection>
      <SettingsSection title="Display">
        <SettingRow
          settingId="interface-size"
          title="Interface size"
          description={
            zoomKeys.length === 2
              ? `Make text and controls larger or smaller in every window. ${zoomKeys[0]} and ${zoomKeys[1]} also work.`
              : "Make text and controls larger or smaller in every window."
          }
        >
          <SelectMenu
            data-id="interface-size-select"
            label="Interface size"
            value={String(interfacePreferences.zoom)}
            onValueChange={(value) => save({ zoom: Number(value) })}
            options={ZOOM_LEVELS.map((zoom) => ({
              value: String(zoom),
              label: `${Math.round(zoom * 100)}%${zoom === 1 ? " (default)" : ""}`,
            }))}
          />
        </SettingRow>
        <SettingRow
          settingId="motion"
          title="Motion"
          description={`Reduced replaces movement with quick fades. Follow system uses the reduce motion setting of ${words.system}.`}
        >
          <SelectMenu<MotionPreference>
            data-id="motion-select"
            label="Motion"
            value={interfacePreferences.motion}
            onValueChange={(motion) => save({ motion })}
            options={MOTION}
          />
        </SettingRow>
      </SettingsSection>
    </>
  );
}
