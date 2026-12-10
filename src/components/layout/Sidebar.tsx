import { useLocation, useNavigate } from "@tanstack/react-router";
import LayoutGrid from "lucide-react/dist/esm/icons/layout-grid.mjs";
import Settings from "lucide-react/dist/esm/icons/settings.mjs";
import Shapes from "lucide-react/dist/esm/icons/shapes.mjs";
import Sparkles from "lucide-react/dist/esm/icons/sparkles.mjs";
import { motion, useTransform, type MotionValue } from "motion/react";
import type { ReactNode } from "react";

import { DEMO_ENABLED, DEMO_LABEL } from "@/demo/demo-route";
import { PLAYGROUND_LABEL, PLAYGROUND_PATH } from "@/playground/playground-route";
import { PRODUCT_NAME } from "@/shared/bindings";
import { APP_ROUTES } from "@/shared/routes";

import { useShortcutLabel, type WorkspaceAction, type WorkspaceActionId } from "../../actions/workspace-actions";
import appMark from "../../assets/app-mark.png";
import { useDesktop } from "../../context/DesktopContext";
import ActivityPopover from "./ActivityPopover";
import AppMenu from "./AppMenu";
import NavItem from "./NavItem";
import SidebarSearch from "./SidebarSearch";

import styles from "./Sidebar.module.css";

interface SidebarProps {
  /** 0 to 1 as the sidebar closes and opens. */
  progress: MotionValue<number>;
  /** 0 to 1 as the hover preview of a closed sidebar hides and shows. */
  previewProgress: MotionValue<number>;
  chrome: ReactNode;
  resizeHandle: ReactNode;
  collapsed: boolean;
  preview: boolean;
  floating: boolean;
  narrow: boolean;
  actions: Record<WorkspaceActionId, WorkspaceAction>;
  onAbout: () => void;
  onShortcuts: () => void;
  /** Replaces the app row, search and navigation, as the settings and demo pages do. */
  content?: ReactNode;
  /** Replaces the account menu at the foot; `null` leaves the foot empty. */
  footer?: ReactNode;
}

export default function Sidebar({
  progress,
  previewProgress,
  collapsed,
  preview,
  floating,
  narrow,
  actions,
  onAbout,
  onShortcuts,
  content,
  footer,
  chrome,
  resizeHandle,
}: SidebarProps) {
  const shortcutLabel = useShortcutLabel();
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  const { appInfo } = useDesktop();
  // Only transform and opacity move, set on the sheet itself, so no frame needs layout or a restyle of what is inside.
  // Docked, the sheet slides its own width over a space that opens and closes in one step. The hover preview and the
  // narrow-window overlay float above the page, so they fade and move 8px.
  const slide = useTransform(progress, (value) => `${(value - 1) * 100}%`);
  const nudge = useTransform(progress, (value) => (value - 1) * 8);
  const previewNudge = useTransform(previewProgress, (value) => (value - 1) * 8);
  const motionStyle = floating
    ? { opacity: previewProgress, x: previewNudge }
    : narrow
      ? { opacity: progress, x: nudge }
      : { opacity: progress, x: slide };

  return (
    <div className={styles.slot} data-collapsed={collapsed}>
      <motion.aside
        id="app-sidebar"
        className={styles.sidebar}
        style={motionStyle}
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
          {content ?? (
            <>
              <div className={styles.header}>
                <img className={styles.mark} src={appMark} alt="" width={24} height={24} />
                <span className={styles.product}>{appInfo?.name ?? PRODUCT_NAME}</span>
                <span className={styles.headerAction}>
                  <ActivityPopover />
                </span>
              </div>

              <SidebarSearch
                shortcut={shortcutLabel("commandPalette", window.desktop.window.platform === "macos")}
                onOpen={() => void actions.commandPalette.run()}
              />

              <nav className={styles.nav} aria-label="Primary navigation">
                <NavItem
                  icon={<LayoutGrid />}
                  active={pathname === APP_ROUTES.home.path}
                  onClick={() => void actions.workspace.run()}
                >
                  {APP_ROUTES.home.label}
                </NavItem>
                <NavItem
                  icon={<Settings />}
                  active={pathname === APP_ROUTES.settings.path}
                  onClick={() => void actions.settings.run()}
                >
                  {APP_ROUTES.settings.label}
                </NavItem>
                {import.meta.env.DEV && (
                  <NavItem
                    icon={<Shapes />}
                    active={pathname === PLAYGROUND_PATH}
                    onClick={() => void navigate({ to: PLAYGROUND_PATH, search: {} })}
                  >
                    {PLAYGROUND_LABEL}
                  </NavItem>
                )}
                {DEMO_ENABLED && (
                  <NavItem
                    icon={<Sparkles />}
                    onClick={() => void navigate({ to: "/demo/$page", params: { page: "overview" } })}
                  >
                    {DEMO_LABEL}
                  </NavItem>
                )}
              </nav>
            </>
          )}

          {footer === undefined ? <AppMenu actions={actions} onAbout={onAbout} onShortcuts={onShortcuts} /> : footer}
        </div>
      </motion.aside>
    </div>
  );
}
