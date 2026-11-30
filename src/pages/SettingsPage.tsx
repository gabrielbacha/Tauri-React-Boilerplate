import { useLocation } from "@tanstack/react-router";

import SettingsControls from "@/components/layout/SettingsControls";
import { DEFAULT_SETTINGS_CATEGORY, validateSettingsSearch } from "@/settings/settings-navigation";

export default function SettingsPage() {
  const location = useLocation();
  const { section = DEFAULT_SETTINGS_CATEGORY, setting } = validateSettingsSearch(location.search);
  return <SettingsControls section={section} setting={setting} />;
}
