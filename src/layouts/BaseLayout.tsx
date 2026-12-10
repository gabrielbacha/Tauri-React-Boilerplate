import { useLocation, useRouter } from "@tanstack/react-router";
import PanelLeft from "lucide-react/dist/esm/icons/panel-left.mjs";
import PanelRight from "lucide-react/dist/esm/icons/panel-right.mjs";
import { motion } from "motion/react";
import { Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { createWorkspaceActions, useShortcutLabel } from "@/actions/workspace-actions";
import { Hint } from "@/components/common/Hint";
import { IconButton } from "@/components/common/IconButton";
import DetailsPanel from "@/components/layout/DetailsPanel";
import DragWindowRegion from "@/components/layout/DragWindowRegion";
import PanelResizeHandle from "@/components/layout/PanelResizeHandle";
import SettingsNavigation from "@/components/layout/SettingsNavigation";
import Sidebar from "@/components/layout/Sidebar";
import ToolbarActions from "@/components/layout/ToolbarActions";
import { ToolbarSlotTarget, ToolbarSlotsProvider } from "@/components/layout/ToolbarSlots";
import WorkspaceDialogs from "@/components/layout/WorkspaceDialogs";
import { CommandsContext } from "@/context/CommandsContext";
import { useDesktop } from "@/context/DesktopContext";
import { demoTitle, isDemoPath } from "@/demo/demo-route";
import { DemoSidebar } from "@/demo/lazy";
import { useCompactSidebar } from "@/hooks/useCompactSidebar";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useOverlayFocus } from "@/hooks/useOverlayFocus";
import { usePanelMotion } from "@/hooks/usePanelMotion";
import { usePanelWidth } from "@/hooks/usePanelWidth";
import { useSidebarPreference } from "@/hooks/useSidebarPreference";
import { useSidebarPreview } from "@/hooks/useSidebarPreview";
import { useWorkspaceCommands } from "@/hooks/useWorkspaceCommands";
import { PLAYGROUND_LABEL, PLAYGROUND_PATH } from "@/playground/playground-route";
import { CATEGORIES, DEFAULT_SETTINGS_CATEGORY, validateSettingsSearch } from "@/settings/settings-navigation";
import { APP_ROUTES, type AppRoutePath } from "@/shared/routes";
import { isOverlayOpen } from "@/utils/dom-overlays";

import styles from "./BaseLayout.module.css";

export default function BaseLayout({ children }: { children: ReactNode }) {
  const shortcutLabel = useShortcutLabel();
  const { appInfo, preferences, updatePreferences, updateState } = useDesktop();
  const router = useRouter();
  // Only what the shell shows, so a change to another search parameter doesn't re-render it.
  const pathname = useLocation({ select: (location) => location.pathname });
  const settingsSection = useLocation({ select: (location) => validateSettingsSearch(location.search).section });
  const sidebarPreference = useSidebarPreference(preferences?.sidebarCollapsed ?? false, async (sidebarCollapsed) => {
    await updatePreferences({ sidebarCollapsed });
  });
  const isSettings = pathname === APP_ROUTES.settings.path;
  const isDemo = isDemoPath(pathname);
  const workspaceSidebar = useCompactSidebar(sidebarPreference.collapsed);
  const { narrow, setNarrowOverride } = workspaceSidebar;
  const [settingsCollapsed, setSettingsCollapsed] = useState(false);
  useLayoutEffect(() => {
    setSettingsCollapsed(false);
  }, [isSettings]);
  // A route change can unmount the focused control (the settings sidebar's "Back to app", for one).
  // Move focus to the new page's heading then, so keyboard users don't restart from the top of the window.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (document.activeElement && document.activeElement !== document.body) return;
      const heading = document.querySelector<HTMLElement>("#main-content h1");
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  const collapsed = isSettings ? settingsCollapsed : workspaceSidebar.collapsed;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const preview = useSidebarPreview(collapsed && !narrow && !paletteOpen);
  const { progress: previewProgress } = usePanelMotion(preview.open);
  // One width for the workspace and settings sidebars, so switching pages never moves the panel edge.
  const sidebarSize = usePanelWidth("sidebar", 248, 220);
  const sidebarMotion = usePanelMotion(!collapsed);
  const sidebarProgress = sidebarMotion.progress;
  const [detailsOpen, setDetailsOpen] = useState(false);
  // The details panel describes the open document, so only the Overview has one.
  const detailsAvailable = pathname === APP_ROUTES.home.path;
  useLayoutEffect(() => {
    if (!detailsAvailable) setDetailsOpen(false);
  }, [detailsAvailable]);
  const { progress: detailsProgress } = usePanelMotion(detailsOpen);
  const detailsSize = usePanelWidth("details", 320, 280, 400 + (!collapsed && !narrow ? sidebarSize.width : 0));
  const [shareOpen, setShareOpen] = useState(false);
  const detailsOverlay = useMediaQuery("(max-width: 1099px)");
  useOverlayFocus(narrow && !collapsed, "#app-sidebar", "#sidebar-toggle");
  useOverlayFocus(detailsOverlay && detailsOpen && !(narrow && !collapsed), "#app-details", "#details-trigger");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [reloadOpen, setReloadOpen] = useState(false);
  const platform = window.desktop.window.platform === "macos" ? "macos" : "other";

  const navigate = async (to: AppRoutePath): Promise<void> => {
    preview.close();
    await router.navigate({ to });
    if (narrow) setNarrowOverride(true);
  };
  const actions = createWorkspaceActions({
    commandPalette: () => {
      preview.close();
      setPaletteOpen(true);
    },
    workspace: () => navigate(APP_ROUTES.home.path),
    settings: () => navigate(APP_ROUTES.settings.path),
    toggleDetails: () => {
      if (detailsAvailable) setDetailsOpen((open) => !open);
    },
    toggleSidebar: async () => {
      // Docking the hover preview keeps the sidebar where it is instead of collapsing it and growing it back.
      if (collapsed && preview.open) sidebarMotion.snap(1);
      preview.close();
      if (isSettings) {
        setSettingsCollapsed((value) => !value);
        return;
      }
      if (narrow) {
        setNarrowOverride(!collapsed);
        return;
      }
      await sidebarPreference.set(!collapsed);
    },
  });

  const { executeCommand, paletteCommands, runAction, pendingAction } = useWorkspaceCommands({
    actions,
    narrow,
    setSettingsCollapsed,
    setReloadOpen,
    setAboutOpen,
    setShareOpen,
  });

  const toggleRef = useRef<HTMLButtonElement>(null);
  const detailsTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreToggleFocus = useRef(false);
  useLayoutEffect(() => {
    if (!detailsOpen && document.activeElement?.closest("#app-details")) detailsTriggerRef.current?.focus();
  }, [detailsOpen]);
  useLayoutEffect(() => {
    if (restoreToggleFocus.current) {
      toggleRef.current?.focus();
      restoreToggleFocus.current = false;
    }
  }, [collapsed]);
  const closeSidebar = (): void => {
    restoreToggleFocus.current = true;
    if (isSettings) setSettingsCollapsed(true);
    else setNarrowOverride(true);
  };
  const closeDetails = (): void => {
    setDetailsOpen(false);
    detailsTriggerRef.current?.focus();
  };
  const toggleLabel = collapsed ? "Open sidebar" : "Close sidebar";
  const pageTitle = isDemo
    ? demoTitle(pathname)
    : isSettings
      ? CATEGORIES[settingsSection ?? DEFAULT_SETTINGS_CATEGORY].label
      : import.meta.env.DEV && pathname === PLAYGROUND_PATH
        ? PLAYGROUND_LABEL
        : APP_ROUTES.home.label;
  const demoSidebar =
    isDemo && DemoSidebar ? (
      <Suspense fallback={null}>
        <DemoSidebar.Component
          searchShortcut={shortcutLabel("commandPalette", platform === "macos")}
          onSearch={() => void actions.commandPalette.run()}
          onExit={() => void actions.workspace.run()}
          onNavigate={() => {
            preview.close();
            if (narrow) setNarrowOverride(true);
          }}
        />
      </Suspense>
    ) : undefined;
  const sidebarToggle = (
    <Hint label={toggleLabel} shortcut={shortcutLabel("toggleSidebar", platform === "macos")} side="bottom">
      <IconButton
        id="sidebar-toggle"
        ref={toggleRef}
        label={toggleLabel}
        aria-expanded={!collapsed || preview.open}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") preview.enter();
        }}
        onPointerLeave={preview.cancel}
        aria-controls="app-sidebar"
        disabled={!preferences}
        onClick={() => {
          restoreToggleFocus.current = true;
          void actions.toggleSidebar.run();
        }}
      >
        <PanelLeft aria-hidden="true" />
      </IconButton>
    </Hint>
  );
  // On the document, not the shell: after a click WebKit leaves focus on <body>, outside the shell, so a handler there
  // never saw the key. Dialogs, menus and popovers handle their own Escape.
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || isOverlayOpen()) return;
    if (preview.open) {
      preview.close();
      toggleRef.current?.focus();
    } else if (narrow && !collapsed) closeSidebar();
    else if (detailsOpen) closeDetails();
    else return;
    event.preventDefault();
  });
  useEffect(() => {
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);
  return (
    <ToolbarSlotsProvider>
      <motion.div
        id="app-shell"
        className={styles.shell}
        data-app-shell
        style={
          {
            "--sidebar-width": `${sidebarSize.width}px`,
          } as React.ComponentProps<typeof motion.div>["style"]
        }
        data-sidebar-collapsed={collapsed}
        data-sidebar-preview={preview.open}
        data-platform={platform}
        data-details-open={detailsOpen}
        data-details-available={detailsAvailable}
        data-demo={isDemo || undefined}
      >
        <div className={styles.toggle}>{sidebarToggle}</div>
        <motion.button
          type="button"
          className={styles.backdrop}
          style={{ opacity: sidebarProgress }}
          aria-hidden={collapsed || !narrow}
          tabIndex={-1}
          data-open={narrow && !collapsed}
          aria-label="Dismiss sidebar"
          onClick={closeSidebar}
        />
        <Sidebar
          progress={sidebarProgress}
          previewProgress={previewProgress}
          collapsed={collapsed}
          preview={preview.open}
          floating={preview.present}
          narrow={narrow}
          actions={actions}
          onAbout={() => {
            preview.close();
            setAboutOpen(true);
          }}
          onShortcuts={() => {
            preview.close();
            executeCommand("shortcuts");
          }}
          footer={demoSidebar ? null : undefined}
          content={
            demoSidebar ??
            (isSettings ? (
              <SettingsNavigation
                onBack={() => void actions.workspace.run()}
                onNavigate={() => {
                  if (narrow) setSettingsCollapsed(true);
                }}
              />
            ) : undefined)
          }
          chrome={null}
          resizeHandle={
            <PanelResizeHandle
              label="Resize sidebar"
              controls="app-sidebar"
              edge="right"
              {...sidebarSize}
              id="sidebar-resize-handle"
              variable={{ name: "--sidebar-width", on: "#app-shell" }}
              onCommit={sidebarSize.commit}
              onReset={sidebarSize.reset}
              onCollapse={() => {
                toggleRef.current?.focus();
                if (isSettings) setSettingsCollapsed(true);
                else void sidebarPreference.set(true);
              }}
            />
          }
        />
        <div className={styles.main} data-main-frame inert={narrow && !collapsed ? true : undefined}>
          <ToolbarActions
            {...{
              platform,
              executeCommand,
              pageTitle,
              pendingAction,
              updateState,
            }}
            packaged={appInfo?.packaged ?? false}
            leadingToggle={collapsed || narrow}
            detailsOpen={detailsOpen}
            pageControls={isDemo}
          />
          <ToolbarSlotTarget slot="below" className={styles.below} />

          <div className={styles.content}>
            <main id="main-content" inert={detailsOpen && detailsOverlay ? true : undefined}>
              <CommandsContext.Provider value={executeCommand}>{children}</CommandsContext.Provider>
            </main>
          </div>
        </div>
        <DetailsPanel
          obscured={narrow && !collapsed}
          open={detailsOpen}
          onClose={closeDetails}
          progress={detailsProgress}
          size={detailsSize}
          overlay={detailsOverlay}
        />
        <div
          className={styles.detailsToggle}
          hidden={!detailsAvailable}
          inert={narrow && !collapsed ? true : undefined}
        >
          <Hint
            label={detailsOpen ? "Close details" : "Open details"}
            shortcut={shortcutLabel("toggleDetails", platform === "macos")}
            side="bottom"
          >
            <IconButton
              id="details-trigger"
              ref={detailsTriggerRef}
              label={detailsOpen ? "Close details" : "Open details"}
              aria-expanded={detailsOpen}
              aria-controls="app-details"
              onClick={() => executeCommand("toggleDetails")}
            >
              <PanelRight aria-hidden="true" />
            </IconButton>
          </Hint>
        </div>
        <DragWindowRegion />
      </motion.div>

      <WorkspaceDialogs
        {...{
          shareOpen,
          setShareOpen,
          aboutOpen,
          setAboutOpen,
          paletteOpen,
          setPaletteOpen,
          reloadOpen,
          setReloadOpen,
          paletteCommands,
          pendingAction,
          runAction,
        }}
      />
    </ToolbarSlotsProvider>
  );
}
