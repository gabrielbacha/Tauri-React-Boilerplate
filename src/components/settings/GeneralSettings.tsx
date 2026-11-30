import type { ReactElement } from "react";

import { Switch } from "@/components/arc/switch/switch";
import { SettingRow, SettingsSection, platformWords } from "@/components/settings/SettingsPrimitives";
import { useDesktop } from "@/context/DesktopContext";
import { useLaunchAtLogin } from "@/hooks/useSystemSettings";
import { PRODUCT_NAME } from "@/shared/bindings";
import { errorMessage } from "@/shared/errors";
import { notify } from "@/utils/notify";

export default function GeneralSettings(): ReactElement | null {
  const { preferences, updatePreferences, appInfo } = useDesktop();
  const login = useLaunchAtLogin();
  if (!preferences) return null;
  const name = appInfo?.name ?? PRODUCT_NAME;
  const unavailable = login.state?.available === false;
  return (
    <SettingsSection title="Startup">
      <SettingRow
        settingId="launch-at-login"
        title="Open at login"
        description={
          unavailable
            ? "Works in the installed app. A development build never adds itself to your login items."
            : `Start ${name} when you ${platformWords().logIn}.`
        }
      >
        <Switch
          aria-label="Open at login"
          checked={login.state?.enabled ?? false}
          disabled={login.loading || unavailable}
          onCheckedChange={(checked) => login.set(checked)}
        />
      </SettingRow>
      <SettingRow
        settingId="restore-windows"
        title="Reopen windows"
        description={`When ${name} starts, bring back your windows and the saved documents open in them. Unsaved changes aren't kept.`}
      >
        <Switch
          aria-label="Reopen windows"
          checked={preferences.restoreWindows}
          onCheckedChange={(checked) => {
            updatePreferences({ restoreWindows: checked }).catch((error: unknown) =>
              notify.error(errorMessage(error, "Unable to save that setting. Try again.")),
            );
          }}
        />
      </SettingRow>
    </SettingsSection>
  );
}
