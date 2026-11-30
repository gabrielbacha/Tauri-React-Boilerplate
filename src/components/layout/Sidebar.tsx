import { useLocation } from "@tanstack/react-router";
import Search from "lucide-react/dist/esm/icons/search.mjs";
import Workflow from "lucide-react/dist/esm/icons/workflow.mjs";
import type { ReactNode } from "react";

import { PRODUCT_NAME } from "@/shared/bindings";
import { APP_ROUTES } from "@/shared/routes";

import { useShortcutLabel, type WorkspaceAction, type WorkspaceActionId } from "../../actions/workspace-actions";
import { useDesktop } from "../../context/DesktopContext";
import { Hint } from "../common/Hint";
import { IconButton } from "../common/IconButton";
import ActivityPopover from "./ActivityPopover";
import AppMenu from "./AppMenu";
import NavItem from "./NavItem";

import styles from "./Sidebar.module.css";

interface SidebarProps {
  chrome: ReactNode;
  resizeHandle: ReactNode;
  collapsed: boolean;
  preview: boolean;
  floating: boolean;
  narrow: boolean;
  actions: Record<WorkspaceActionId, WorkspaceAction>;
  onAbout: () => void;
  onShortcuts: () => void;
  settingsContent?: ReactNode;
}

export default function Sidebar({
  collapsed,
  preview,
  floating,
  narrow,
  actions,
  onAbout,
  onShortcuts,
  settingsContent,
  chrome,
  resizeHandle,
}: SidebarProps) {
  const shortcutLabel = useShortcutLabel();
  const location = useLocation();
  const { appInfo } = useDesktop();

  return (
    <div className={styles.slot}>
      <aside
        id="app-sidebar"
        className={styles.sidebar}
        data-collapsed={collapsed}
        data-narrow={narrow}
        data-preview={preview}
        data-floating={floating}
        aria-label="App sidebar"
        aria-hidden={collapsed && !preview}
        inert={collapsed && !preview ? true : undefined}
      >
        {resizeHandle}
        <div className={styles.chrome} data-drag-region>
          {chrome}
        </div>
        <div className={styles.inner}>
          {settingsContent ?? (
            <>
              <div className={styles.header}>
                <span className={styles.product}>{appInfo?.name ?? PRODUCT_NAME}</span>
                <Hint
                  label="Search commands"
                  shortcut={shortcutLabel("commandPalette", window.desktop.window.platform === "macos")}
                  side="bottom"
                >
                  <IconButton label="Search commands" onClick={() => void actions.commandPalette.run()}>
                    <Search aria-hidden="true" />
                  </IconButton>
                </Hint>
                <ActivityPopover />
              </div>

              <nav className={styles.nav} aria-label="Primary navigation">
                <NavItem
                  icon={<Workflow />}
                  active={location.pathname === APP_ROUTES.home.path}
                  onClick={() => void actions.workspace.run()}
                >
                  {APP_ROUTES.home.label}
                </NavItem>
              </nav>
            </>
          )}

          <AppMenu actions={actions} onAbout={onAbout} onShortcuts={onShortcuts} />
        </div>
      </aside>
    </div>
  );
}
