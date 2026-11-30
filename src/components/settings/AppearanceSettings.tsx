import type { ReactElement } from "react";

import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Switch } from "@/components/arc/switch/switch";
import { SelectMenu } from "@/components/common/SelectMenu";
import { SettingRow, SettingsSection } from "@/components/settings/SettingsPrimitives";
import { useDesktop } from "@/context/DesktopContext";
import { useFeedbackAction } from "@/hooks/useFeedbackAction";
import { setInterfacePreferences, useInterfacePreferences, ZOOM_LEVELS } from "@/preferences/interface-preferences";
import type { ThemeMode } from "@/shared/desktop-api";

const themes: Array<{ value: ThemeMode; label: string }> = [
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
  { value: "dark", label: "Dark" },
];
export default function AppearanceSettings(): ReactElement | null {
  const { preferences, updatePreferences } = useDesktop();
  const interfacePreferences = useInterfacePreferences();
  const { run, busy } = useFeedbackAction();
  if (!preferences) return null;
  return (
    <SettingsSection title="Appearance">
      <SettingRow
        settingId="restore-windows"
        title="Restore previous windows on startup"
        description="Reopen window layouts and saved documents. Unsaved edits are not restored."
      >
        <Switch
          aria-label="Restore previous windows on startup"
          checked={preferences.restoreWindows}
          onCheckedChange={(checked) => {
            if (!busy) void run("restore", () => updatePreferences({ restoreWindows: checked }));
          }}
        />
      </SettingRow>
      <SettingRow settingId="theme" title="Theme" description="Choose how the app looks on this device.">
        <SegmentedControl
          label="Theme"
          options={themes}
          value={preferences.theme}
          onValueChange={(theme) => {
            if (!busy) void run("theme", () => updatePreferences({ theme: theme as ThemeMode }));
          }}
        />
      </SettingRow>
      <SettingRow
        settingId="interface-size"
        title="Interface size"
        description="Scale text and controls throughout the app."
      >
        <SelectMenu
          data-id="interface-size-select"
          label="Interface size"
          value={String(interfacePreferences.zoom)}
          onValueChange={(value) => {
            if (!busy) void run("interface", async () => setInterfacePreferences({ zoom: Number(value) }));
          }}
          options={ZOOM_LEVELS.map((zoom) => ({
            value: String(zoom),
            label: `${Math.round(zoom * 100)}%${zoom === 1 ? " (default)" : ""}`,
          }))}
        />
      </SettingRow>
      <SettingRow
        settingId="motion"
        title="Motion"
        description="Follow your system preference or choose how the interface animates."
      >
        <SelectMenu<"system" | "reduced" | "full">
          data-id="motion-select"
          label="Motion"
          value={interfacePreferences.motion}
          onValueChange={(motion) => {
            if (!busy) void run("interface", async () => setInterfacePreferences({ motion }));
          }}
          options={[
            { value: "system", label: "Follow system" },
            { value: "reduced", label: "Reduced" },
            { value: "full", label: "Full" },
          ]}
        />
      </SettingRow>
    </SettingsSection>
  );
}
