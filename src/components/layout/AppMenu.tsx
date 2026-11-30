import CircleHelp from "lucide-react/dist/esm/icons/circle-help.mjs";
import Info from "lucide-react/dist/esm/icons/info.mjs";
import Keyboard from "lucide-react/dist/esm/icons/keyboard.mjs";
import LogOut from "lucide-react/dist/esm/icons/log-out.mjs";
import Monitor from "lucide-react/dist/esm/icons/monitor.mjs";
import Moon from "lucide-react/dist/esm/icons/moon.mjs";
import Settings2 from "lucide-react/dist/esm/icons/settings-2.mjs";
import Sun from "lucide-react/dist/esm/icons/sun.mjs";
import type { ReactElement } from "react";

import { PRODUCT_NAME } from "@/shared/bindings";
import type { ThemeMode } from "@/shared/desktop-api";
import { notify } from "@/utils/notify";

import { useShortcutLabel, type WorkspaceAction, type WorkspaceActionId } from "../../actions/workspace-actions";
import { useDesktop } from "../../context/DesktopContext";
import { Hint } from "../common/Hint";
import { IconButton } from "../common/IconButton";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "../common/Menu";

import styles from "./AppMenu.module.css";

export default function AppMenu({
  actions,
  onAbout,
  onShortcuts,
}: {
  actions: Record<WorkspaceActionId, WorkspaceAction>;
  onAbout: () => void;
  onShortcuts: () => void;
}): ReactElement {
  const shortcutLabel = useShortcutLabel();
  const { appInfo, preferences, updatePreferences } = useDesktop();
  const name = appInfo?.name ?? PRODUCT_NAME;
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  const setTheme = async (theme: ThemeMode): Promise<void> => {
    try {
      await updatePreferences({ theme });
    } catch {
      notify.error("Unable to save the appearance setting.");
    }
  };

  return (
    <div className={styles.footer}>
      <Menu>
        <MenuTrigger asChild>
          <button type="button" className={styles.profile} aria-label="Open app menu">
            <span className={styles.avatar} aria-hidden="true">
              {initials}
            </span>
            <span className={styles.name}>{name}</span>
          </button>
        </MenuTrigger>
        <MenuContent side="top" align="start" className={styles.menu}>
          <MenuLabel className={styles.heading}>
            <span className={styles.avatar} aria-hidden="true">
              {initials}
            </span>
            <span>
              {name}
              <small>{appInfo ? `Version ${appInfo.version}` : "Loading…"}</small>
            </span>
          </MenuLabel>
          <MenuSeparator />
          <MenuItem
            icon={<Settings2 />}
            shortcut={shortcutLabel("settings", window.desktop.window.platform === "macos")}
            onSelect={() => void actions.settings.run()}
          >
            Settings
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger icon={preferences?.theme === "dark" ? <Moon /> : <Sun />}>Appearance</MenuSubTrigger>
            <MenuSubContent>
              <MenuRadioGroup
                value={preferences?.theme ?? "system"}
                onValueChange={(value) => void setTheme(value as ThemeMode)}
              >
                <MenuRadioItem value="light" icon={<Sun />}>
                  Light
                </MenuRadioItem>
                <MenuRadioItem value="dark" icon={<Moon />}>
                  Dark
                </MenuRadioItem>
                <MenuRadioItem value="system" icon={<Monitor />}>
                  System
                </MenuRadioItem>
              </MenuRadioGroup>
            </MenuSubContent>
          </MenuSub>
          <MenuItem icon={<Info />} onSelect={onAbout}>
            About
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<LogOut />} onSelect={() => void window.desktop.window.quit()}>
            Quit
          </MenuItem>
        </MenuContent>
      </Menu>
      <Menu>
        <Hint label="Help" side="top">
          <MenuTrigger asChild>
            <IconButton label="Help">
              <CircleHelp aria-hidden="true" />
            </IconButton>
          </MenuTrigger>
        </Hint>
        <MenuContent side="top" align="end">
          <MenuItem icon={<Keyboard />} onSelect={onShortcuts}>
            Keyboard shortcuts
          </MenuItem>
          <MenuItem icon={<Info />} onSelect={onAbout}>
            About
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
}
