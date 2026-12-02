import { getIdentifier, getName, getTauriVersion, getVersion } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { appConfigDir, appDataDir, resourceDir } from "@tauri-apps/api/path";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { currentMonitor, getCurrentWindow } from "@tauri-apps/api/window";
import { attachConsole } from "@tauri-apps/plugin-log";
import {
  AlertTriangleIcon,
  CopyIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  PinIcon,
  RefreshCwIcon,
  TerminalSquareIcon,
  XIcon,
} from "lucide-react";
import * as React from "react";

import { Badge, type BadgeTone } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { Hint } from "@/components/common/Hint";
import { IconButton } from "@/components/common/IconButton";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/common/Menu";
import { router } from "@/routes/router";

import {
  DEBUG_EVENT_NAME,
  type DebugEvent,
  type LogDebugEvent,
  type RuntimeEventDebugEvent,
  emitDebugEvent,
  serializeError,
} from "./debug-events";
import { boundedDebugValue, debugText } from "./debug-value";
import { DisposableScope, collectDisposers } from "./disposable-scope";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./primitives";

import styles from "./DebugPanel.module.css";

type AppDiagnostics = {
  name: string | null;
  version: string | null;
  identifier: string | null;
  tauriVersion: string | null;
};

type WindowDiagnostics = {
  label: string;
  title: string | null;
  viewportSize: { width: number; height: number } | null;
  tauriInnerSize: { width: number; height: number } | null;
  outerSize: { width: number; height: number } | null;
  outerPosition: { x: number; y: number } | null;
  scaleFactor: number | null;
  visible: boolean | null;
  focused: boolean | null;
  maximized: boolean | null;
  fullscreen: boolean | null;
  decorated: boolean | null;
  monitor: {
    name: string | null;
    size: { width: number; height: number };
    scaleFactor: number;
  } | null;
};

type ThemeDiagnostics = {
  system: "dark" | "light";
  current: "dark" | "light";
  htmlClass: string;
};

type PathDiagnostics = {
  appDataDir: string | null;
  appConfigDir: string | null;
  resourceDir: string | null;
};

type ErrorLog = {
  id: string;
  timestamp: string;
  source: "error" | "unhandledrejection";
  message: string;
};

type LocationState = {
  pathname: string;
  href: string;
  search: string;
  hash: string;
};

type DebugPanelSide = "left" | "right" | "bottom";
type DebugPanelTab = "overview" | "runtime" | "system" | "errors";

const MAX_LOG_ITEMS = 10;
const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)";
const DEBUG_PANEL_SIDE_KEY = "debug-panel-side";
const DEBUG_PANEL_TAB_KEY = "debug-panel-tab";
const DEBUG_PANEL_ATTACH_KEY = "debug-panel-attach";
// Capped so the panel never covers most of a narrow or zoomed window.
const SIDE_PANEL_WIDTH = "min(480px, 60vw)";
const BOTTOM_PANEL_HEIGHT = "min(360px, 50dvh)";
function isDebugPanelSide(value: string): value is DebugPanelSide {
  return value === "left" || value === "right" || value === "bottom";
}

function isDebugPanelTab(value: string): value is DebugPanelTab {
  return value === "overview" || value === "runtime" || value === "system" || value === "errors";
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function readLocationState(): LocationState {
  return {
    pathname: router.state.location.pathname,
    href: router.state.location.href,
    search: router.state.location.searchStr,
    hash: router.state.location.hash,
  };
}

function formatTimestamp(value: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function parsePluginLogMessage(message: string) {
  const match = message.match(/^\[([^\]]+)\]\[([^\]]+)\]\[([^\]]+)\]\[([A-Z]+)\]\s*(.*)$/);

  if (!match) {
    return null;
  }

  const [, date, time, target, level, text] = match;

  return {
    date,
    time,
    target,
    level: level.toLowerCase(),
    text,
  };
}

const LOG_LEVEL_TONES: Record<string, BadgeTone> = {
  error: "danger",
  warn: "warning",
  info: "success",
  debug: "info",
};

const join = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(" ");

async function handleCopyText(value: string) {
  await navigator.clipboard.writeText(value);
}

function pushRecent<T>(items: T[], nextItem: T) {
  return [nextItem, ...items].slice(0, MAX_LOG_ITEMS);
}

function newestFirst<T extends { timestamp: string }>(items: T[]) {
  return items.toSorted((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime());
}

function DebugSection({
  title,
  description,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={join(styles.section, className)}>
      <div className={styles.sectionHeader}>
        <h3 className={styles.sectionTitle}>{title}</h3>
        {description ? <p className={styles.sectionDescription}>{description}</p> : null}
      </div>
      <div className={join(styles.sectionBody, bodyClassName)}>{children}</div>
    </section>
  );
}

function KeyValueGrid({ entries }: { entries: Array<[label: string, value: React.ReactNode]> }) {
  return (
    <dl className={styles.keyValues}>
      {entries.map(([label, value]) => (
        <div key={label} className={styles.keyValueRow}>
          <dt className={styles.keyLabel}>{label}</dt>
          <dd className={styles.keyValue}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function EntryHighlight() {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setVisible(false);
    }, 180);

    return () => {
      window.clearTimeout(fadeTimer);
    };
  }, []);

  return <span aria-hidden="true" className={styles.highlight} data-visible={visible || undefined} />;
}

export function DebugPanel() {
  const [open, setOpen] = React.useState(false);
  const openRef = React.useRef(open);
  React.useLayoutEffect(() => {
    openRef.current = open;
  }, [open]);
  const [panelSide, setPanelSide] = React.useState<DebugPanelSide>("right");
  const [activeTab, setActiveTab] = React.useState<DebugPanelTab>("overview");
  const [attached, setAttached] = React.useState(false);
  const [tauriReady, setTauriReady] = React.useState(false);
  const [appInfo, setAppInfo] = React.useState<AppDiagnostics>({
    name: null,
    version: null,
    identifier: null,
    tauriVersion: null,
  });
  const [windowInfo, setWindowInfo] = React.useState<WindowDiagnostics>({
    label: "main",
    title: null,
    viewportSize: null,
    tauriInnerSize: null,
    outerSize: null,
    outerPosition: null,
    scaleFactor: null,
    visible: null,
    focused: null,
    maximized: null,
    fullscreen: null,
    decorated: null,
    monitor: null,
  });
  const [themeInfo, setThemeInfo] = React.useState<ThemeDiagnostics>({
    system: "light",
    current: "light",
    htmlClass: "",
  });
  const [pathInfo, setPathInfo] = React.useState<PathDiagnostics>({
    appDataDir: null,
    appConfigDir: null,
    resourceDir: null,
  });
  const [externalLinks, setExternalLinks] = React.useState<{ id: string; href: string }[]>([]);
  const [invokeLogs, setInvokeLogs] = React.useState<DebugEvent[]>([]);
  const [runtimeEvents, setRuntimeEvents] = React.useState<RuntimeEventDebugEvent[]>([]);
  const [logEntries, setLogEntries] = React.useState<LogDebugEvent[]>([]);
  const [highlightedRuntimeEventIds, setHighlightedRuntimeEventIds] = React.useState<string[]>([]);
  const [highlightedLogIds, setHighlightedLogIds] = React.useState<string[]>([]);
  const [errors, setErrors] = React.useState<ErrorLog[]>([]);
  const [copied, setCopied] = React.useState(false);
  const [locationState, setLocationState] = React.useState<LocationState>({
    pathname: "",
    href: "",
    search: "",
    hash: "",
  });
  const highlightTimeoutsRef = React.useRef<number[]>([]);

  React.useEffect(() => {
    setTauriReady(isTauri());
  }, []);

  React.useEffect(() => {
    return () => {
      for (const timeoutId of highlightTimeoutsRef.current) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const savedSide = window.sessionStorage.getItem(DEBUG_PANEL_SIDE_KEY);

    if (savedSide && isDebugPanelSide(savedSide)) {
      setPanelSide(savedSide);
    }

    const savedTab = window.sessionStorage.getItem(DEBUG_PANEL_TAB_KEY);

    if (savedTab && isDebugPanelTab(savedTab)) {
      setActiveTab(savedTab);
    }

    setAttached(window.sessionStorage.getItem(DEBUG_PANEL_ATTACH_KEY) === "true");
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.sessionStorage.setItem(DEBUG_PANEL_SIDE_KEY, panelSide);
  }, [panelSide]);

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.sessionStorage.setItem(DEBUG_PANEL_TAB_KEY, activeTab);
  }, [activeTab]);

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.sessionStorage.setItem(DEBUG_PANEL_ATTACH_KEY, String(attached));
  }, [attached]);

  React.useEffect(() => {
    if (!open) return;
    function updateThemeInfo() {
      const htmlClass = document.documentElement.className;
      const system = window.matchMedia(COLOR_SCHEME_QUERY).matches ? "dark" : "light";

      setThemeInfo({
        system,
        current: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
        htmlClass,
      });
    }

    updateThemeInfo();

    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY);
    const observer = new MutationObserver(() => {
      updateThemeInfo();
    });
    const handleMediaChange = () => {
      updateThemeInfo();
    };

    mediaQuery.addEventListener("change", handleMediaChange);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });

    return () => {
      mediaQuery.removeEventListener("change", handleMediaChange);
      observer.disconnect();
    };
  }, [open]);

  React.useEffect(() => {
    const scope = new DisposableScope();
    async function loadAppInfo() {
      if (!tauriReady || !open) {
        return;
      }

      const [name, version, identifier, tauriVersion] = await Promise.all([
        getName(),
        getVersion(),
        getIdentifier(),
        getTauriVersion(),
      ]);

      if (scope.closed) return;
      setAppInfo({
        name,
        version,
        identifier,
        tauriVersion,
      });
    }

    void loadAppInfo().catch((error) => console.warn("Diagnostic snapshot failed", error));
    return scope.dispose;
  }, [tauriReady, open]);

  React.useEffect(() => {
    const scope = new DisposableScope();
    async function loadPaths() {
      if (!tauriReady || !open) {
        return;
      }

      const [dataPath, configPath, resourcesPath] = await Promise.all([appDataDir(), appConfigDir(), resourceDir()]);

      if (scope.closed) return;
      setPathInfo({
        appDataDir: dataPath,
        appConfigDir: configPath,
        resourceDir: resourcesPath,
      });
    }

    void loadPaths().catch((error) => console.warn("Diagnostic snapshot failed", error));
    return scope.dispose;
  }, [tauriReady, open]);

  React.useEffect(() => {
    function updateLocationState() {
      const nextState = readLocationState();

      setLocationState((current) => {
        if (
          current.pathname === nextState.pathname &&
          current.href === nextState.href &&
          current.search === nextState.search &&
          current.hash === nextState.hash
        ) {
          return current;
        }

        return nextState;
      });
    }

    updateLocationState();

    const removeNavigation = router.subscribe("onResolved", updateLocationState);
    window.addEventListener("hashchange", updateLocationState);
    window.addEventListener("popstate", updateLocationState);

    return () => {
      removeNavigation();
      window.removeEventListener("hashchange", updateLocationState);
      window.removeEventListener("popstate", updateLocationState);
    };
  }, []);

  React.useEffect(() => {
    if (!open || !tauriReady) return;
    const scope = new DisposableScope();
    let frame: number | null = null;
    let busy = false;
    let queued = false;
    async function refreshWindowInfo() {
      if (scope.closed) return;
      busy = true;
      try {
        const currentWindow = getCurrentWindow();
        const currentWebviewWindow = getCurrentWebviewWindow();
        const [
          title,
          tauriInnerSize,
          outerSize,
          outerPosition,
          scaleFactor,
          visible,
          focused,
          maximized,
          fullscreen,
          decorated,
          monitor,
        ] = await Promise.all([
          currentWindow.title(),
          currentWindow.innerSize(),
          currentWindow.outerSize(),
          currentWindow.outerPosition(),
          currentWindow.scaleFactor(),
          currentWindow.isVisible(),
          currentWindow.isFocused(),
          currentWindow.isMaximized(),
          currentWindow.isFullscreen(),
          currentWindow.isDecorated(),
          currentMonitor(),
        ]);

        if (scope.closed) return;
        setWindowInfo({
          label: currentWebviewWindow.label,
          title,
          viewportSize: {
            width: window.innerWidth,
            height: window.innerHeight,
          },
          tauriInnerSize,
          outerSize,
          outerPosition,
          scaleFactor,
          visible,
          focused,
          maximized,
          fullscreen,
          decorated,
          monitor: monitor
            ? {
                name: monitor.name,
                size: monitor.size,
                scaleFactor: monitor.scaleFactor,
              }
            : null,
        });
      } catch (error) {
        console.warn("Diagnostic window snapshot failed", error);
      } finally {
        busy = false;
        if (queued) schedule();
      }
    }
    function schedule() {
      if (scope.closed) return;
      queued = true;
      if (busy || frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        queued = false;
        void refreshWindowInfo();
      });
    }
    scope.add(() => {
      if (frame !== null) cancelAnimationFrame(frame);
    });
    const currentWindow = getCurrentWindow();
    function changed(name: string) {
      if (scope.closed) return;
      emitDebugEvent({
        id: crypto.randomUUID(),
        kind: "runtime-event",
        name,
        source: "window",
        timestamp: new Date().toISOString(),
      });
      schedule();
    }
    void collectDisposers(
      [
        currentWindow.onFocusChanged(() => changed("window:focus-changed")),
        currentWindow.onResized(() => changed("window:resized")),
        currentWindow.onMoved(() => changed("window:moved")),
      ],
      scope,
    ).catch((error) => console.warn("Diagnostic listeners failed", error));
    schedule();
    return scope.dispose;
  }, [tauriReady, open]);

  React.useEffect(() => {
    function queueHighlight(id: string, setIds: React.Dispatch<React.SetStateAction<string[]>>) {
      if (!openRef.current) return;
      setIds((current) => (current.includes(id) ? current : [id, ...current]));

      const timeoutId = window.setTimeout(() => {
        setIds((current) => current.filter((currentId) => currentId !== id));
        highlightTimeoutsRef.current = highlightTimeoutsRef.current.filter(
          (currentTimeoutId) => currentTimeoutId !== timeoutId,
        );
      }, 900);

      highlightTimeoutsRef.current.push(timeoutId);
    }

    function handleDebugEvent(event: Event) {
      const debugEvent = (event as CustomEvent<DebugEvent>).detail;

      if (debugEvent.kind === "external-link") {
        setExternalLinks((current) => pushRecent(current, { id: debugEvent.id, href: debugEvent.href }));
        return;
      }

      if (debugEvent.kind === "runtime-event") {
        setRuntimeEvents((current) => pushRecent(current, debugEvent));
        queueHighlight(debugEvent.id, setHighlightedRuntimeEventIds);
        return;
      }

      if (debugEvent.kind === "log") {
        setLogEntries((current) => pushRecent(current, debugEvent));
        queueHighlight(debugEvent.id, setHighlightedLogIds);
        return;
      }

      setInvokeLogs((current) => pushRecent(current, debugEvent));
    }

    function handleError(event: ErrorEvent) {
      setErrors((current) =>
        pushRecent(current, {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          source: "error",
          message: event.message || "Unknown runtime error",
        }),
      );
    }

    function handleRejection(event: PromiseRejectionEvent) {
      const reason = serializeError(event.reason);

      setErrors((current) =>
        pushRecent(current, {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          source: "unhandledrejection",
          message: reason.message,
        }),
      );
    }

    window.addEventListener(DEBUG_EVENT_NAME, handleDebugEvent as EventListener);
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener(DEBUG_EVENT_NAME, handleDebugEvent as EventListener);
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  React.useEffect(() => {
    const originalConsole = {
      log: window.console.log,
      info: window.console.info,
      warn: window.console.warn,
      error: window.console.error,
      debug: window.console.debug,
    };

    function capture(level: LogDebugEvent["level"], args: unknown[], originalMethod: (...data: unknown[]) => void) {
      const message = debugText(args);
      const timestamp = new Date().toISOString();

      // Libraries log while a component renders (React and Motion warnings). Recording it then would set this
      // panel's state inside another component's render, so it waits until that render is over.
      queueMicrotask(() => emitDebugEvent({ id: crypto.randomUUID(), kind: "log", level, message, timestamp }));

      originalMethod(...args);
    }

    window.console.log = (...args: unknown[]) => {
      capture("log", args, originalConsole.log);
    };

    window.console.info = (...args: unknown[]) => {
      capture("info", args, originalConsole.info);
    };

    window.console.warn = (...args: unknown[]) => {
      capture("warn", args, originalConsole.warn);
    };

    window.console.error = (...args: unknown[]) => {
      capture("error", args, originalConsole.error);
    };

    window.console.debug = (...args: unknown[]) => {
      capture("debug", args, originalConsole.debug);
    };

    const consoleScope = new DisposableScope();

    if (tauriReady) {
      void attachConsole()
        .then((detach) => consoleScope.add(detach))
        .catch((error) => originalConsole.warn("Diagnostic console setup failed", error));
    }

    return () => {
      consoleScope.dispose();
      window.console.log = originalConsole.log;
      window.console.info = originalConsole.info;
      window.console.warn = originalConsole.warn;
      window.console.error = originalConsole.error;
      window.console.debug = originalConsole.debug;
    };
  }, [tauriReady]);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return;
      }

      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) {
        return;
      }

      if (event.key.toLowerCase() !== "d") {
        return;
      }

      if (isTypingTarget(event.target)) {
        return;
      }

      event.preventDefault();
      setOpen((current) => !current);
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  React.useEffect(() => {
    const mainElement = document.querySelector("[data-ui-scroll-container]");

    if (!(mainElement instanceof HTMLElement)) {
      return;
    }

    mainElement.style.paddingLeft = "";
    mainElement.style.paddingRight = "";
    mainElement.style.paddingBottom = "";

    if (open && attached) {
      if (panelSide === "left") {
        mainElement.style.paddingLeft = SIDE_PANEL_WIDTH;
      }

      if (panelSide === "right") {
        mainElement.style.paddingRight = SIDE_PANEL_WIDTH;
      }

      if (panelSide === "bottom") {
        mainElement.style.paddingBottom = BOTTOM_PANEL_HEIGHT;
      }
    }

    return () => {
      mainElement.style.paddingLeft = "";
      mainElement.style.paddingRight = "";
      mainElement.style.paddingBottom = "";
    };
  }, [attached, open, panelSide]);

  async function handleCopySnapshot() {
    const snapshot = {
      tauriReady,
      panelSide,
      attached,
      appInfo,
      locationState,
      windowInfo,
      themeInfo,
      pathInfo,
      externalLinks,
      invokeLogs,
      runtimeEvents,
      logEntries,
      errors,
      capturedAt: new Date().toISOString(),
    };

    await navigator.clipboard.writeText(JSON.stringify(boundedDebugValue(snapshot, 65536)));
    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
    }, 1200);
  }

  const isBottomDock = panelSide === "bottom";
  const runtimeCount = invokeLogs.length + externalLinks.length + runtimeEvents.length + logEntries.length;
  const layoutClassName = (dockedGrid: string) => (isBottomDock ? join(styles.dockGrid, dockedGrid) : styles.stack);
  const tabPanelClassName = join(styles.tabPanel, isBottomDock ? styles.tabPanelScroll : styles.tabPanelClip);
  const listClassName = (compact?: boolean) =>
    join(
      styles.entryList,
      isBottomDock ? styles.entryListFill : compact ? styles.entryListShort : styles.entryListTall,
    );

  const panelContent = (
    <>
      <div className={styles.header}>
        <h2 className={styles.title}>
          <TerminalSquareIcon aria-hidden="true" />
          Development Debug Panel
        </h2>
        <div className={styles.headerActions}>
          <Hint label={attached ? "Detach debug panel" : "Attach debug panel"} side="bottom">
            <IconButton
              label={attached ? "Detach debug panel" : "Attach debug panel"}
              variant={attached ? "secondary" : "ghost"}
              className={styles.compactIcon}
              onClick={() => setAttached((current) => !current)}
              aria-pressed={attached}
            >
              <PinIcon aria-hidden="true" />
            </IconButton>
          </Hint>
          <Menu>
            <MenuTrigger asChild>
              <IconButton label="Debug panel options" className={styles.compactIcon}>
                <EllipsisIcon aria-hidden="true" />
              </IconButton>
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem icon={<CopyIcon />} onSelect={() => void handleCopySnapshot()}>
                {copied ? "Copied snapshot" : "Copy snapshot"}
              </MenuItem>
              <MenuItem icon={<RefreshCwIcon />} onSelect={() => window.location.reload()}>
                Reload app
              </MenuItem>
              <MenuSeparator />
              <MenuLabel>Dock</MenuLabel>
              <MenuRadioGroup
                value={panelSide}
                onValueChange={(value) => {
                  if (isDebugPanelSide(value)) {
                    setPanelSide(value);
                  }
                }}
              >
                <MenuRadioItem value="left">Left</MenuRadioItem>
                <MenuRadioItem value="right">Right</MenuRadioItem>
                <MenuRadioItem value="bottom">Bottom</MenuRadioItem>
              </MenuRadioGroup>
              <MenuSeparator />
              <MenuItem disabled shortcut="⌘/Ctrl+D">
                Toggle panel
              </MenuItem>
            </MenuContent>
          </Menu>
          <IconButton label="Close debug panel" className={styles.compactIcon} onClick={() => setOpen(false)}>
            <XIcon aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (isDebugPanelTab(value)) {
            setActiveTab(value);
          }
        }}
        className={styles.tabs}
      >
        <TabsList className={styles.tabList}>
          <TabsTrigger value="overview" className={styles.tab}>
            Overview
          </TabsTrigger>
          <TabsTrigger value="runtime" className={styles.tab}>
            Runtime
            {runtimeCount ? (
              <Badge size="sm" className={styles.countBadge}>
                {runtimeCount}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="system" className={styles.tab}>
            System
          </TabsTrigger>
          <TabsTrigger value="errors" className={styles.tab}>
            Errors
            {errors.length ? (
              <Badge tone="danger" size="sm" className={styles.countBadge}>
                {errors.length}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className={tabPanelClassName}>
          <div className={layoutClassName(styles.overviewGrid)}>
            <DebugSection title="App" description="Static application metadata from Tauri v2.">
              <KeyValueGrid
                entries={[
                  ["Route", locationState.pathname || "/"],
                  ["URL", locationState.href || "Unavailable"],
                  ["Search", locationState.search || "(none)"],
                  ["Hash", locationState.hash || "(none)"],
                  ["Bridge", tauriReady ? "Tauri" : "Web"],
                  ["Name", appInfo.name ?? "Unavailable"],
                  ["Version", appInfo.version ?? "Unavailable"],
                  ["Identifier", appInfo.identifier ?? "Unavailable"],
                  ["Tauri", appInfo.tauriVersion ?? "Unavailable"],
                  ["Shortcut", "Cmd/Ctrl + D"],
                ]}
              />
            </DebugSection>

            <DebugSection title="Window" description="Current Tauri window and monitor state.">
              <KeyValueGrid
                entries={[
                  ["Label", windowInfo.label],
                  ["Title", windowInfo.title ?? "Unavailable"],
                  [
                    "Viewport",
                    windowInfo.viewportSize
                      ? `${windowInfo.viewportSize.width} × ${windowInfo.viewportSize.height}`
                      : "Unavailable",
                  ],
                  [
                    "Tauri inner",
                    windowInfo.tauriInnerSize
                      ? `${windowInfo.tauriInnerSize.width} × ${windowInfo.tauriInnerSize.height}`
                      : "Unavailable",
                  ],
                  [
                    "Window outer",
                    windowInfo.outerSize
                      ? `${windowInfo.outerSize.width} × ${windowInfo.outerSize.height}`
                      : "Unavailable",
                  ],
                  [
                    "Position",
                    windowInfo.outerPosition
                      ? `${windowInfo.outerPosition.x}, ${windowInfo.outerPosition.y}`
                      : "Unavailable",
                  ],
                  ["Scale", windowInfo.scaleFactor ?? "Unavailable"],
                  ["Focused", String(windowInfo.focused)],
                  ["Visible", String(windowInfo.visible)],
                  ["Maximized", String(windowInfo.maximized)],
                  ["Fullscreen", String(windowInfo.fullscreen)],
                  ["Decorated", String(windowInfo.decorated)],
                  [
                    "Monitor",
                    windowInfo.monitor
                      ? `${windowInfo.monitor.name ?? "Unknown"} (${windowInfo.monitor.size.width} × ${windowInfo.monitor.size.height})`
                      : "Unavailable",
                  ],
                ]}
              />
            </DebugSection>

            <DebugSection title="Theme" description="Theme state from the root HTML element and system media query.">
              <KeyValueGrid
                entries={[
                  ["Current", themeInfo.current],
                  ["System", themeInfo.system],
                  ["HTML class", themeInfo.htmlClass || "(none)"],
                ]}
              />
            </DebugSection>
          </div>
        </TabsContent>

        <TabsContent value="runtime" className={tabPanelClassName}>
          <div className={layoutClassName(styles.halvesGrid)}>
            <DebugSection
              title="Recent invoke() calls"
              description="Calls captured through the tracked Tauri helper."
              bodyClassName={styles.sectionBodyFill}
            >
              {invokeLogs.length ? (
                <div className={listClassName()}>
                  {invokeLogs.map((entry) => {
                    if (entry.kind !== "invoke") {
                      return null;
                    }

                    return (
                      <div key={entry.id} className={styles.entry}>
                        <div className={styles.entryHeader}>
                          <div className={styles.mono}>{entry.command}</div>
                          <div className={styles.entryMeta}>
                            <Badge tone={entry.status === "success" ? "success" : "danger"} size="sm">
                              {entry.status}
                            </Badge>
                            <span className={styles.meta}>{entry.durationMs} ms</span>
                          </div>
                        </div>
                        <pre className={styles.code}>
                          {JSON.stringify(
                            {
                              args: entry.args,
                              result: entry.result,
                              error: entry.error,
                            },
                            null,
                            2,
                          )}
                        </pre>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className={styles.empty}>No tracked Tauri invocations yet.</p>
              )}
            </DebugSection>

            <DebugSection
              title="Runtime events"
              description="Recent Tauri window and emitted event activity."
              bodyClassName={styles.sectionBodyFill}
            >
              {runtimeEvents.length ? (
                <ul className={listClassName()}>
                  {newestFirst(runtimeEvents).map((entry) => (
                    <li key={entry.id} className={styles.entry}>
                      {highlightedRuntimeEventIds.includes(entry.id) ? <EntryHighlight /> : null}
                      <div className={styles.entryHeader}>
                        <span className={styles.mono}>{entry.name}</span>
                        <Badge size="sm" outline>
                          {entry.source}
                        </Badge>
                      </div>
                      <div className={styles.meta}>{formatTimestamp(entry.timestamp)}</div>
                      {entry.payload !== undefined ? (
                        <pre className={styles.code}>{JSON.stringify(entry.payload, null, 2)}</pre>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>No captured runtime events yet.</p>
              )}
            </DebugSection>

            <DebugSection
              title="Plugin logs"
              description="Recent logs surfaced through the browser console and Tauri log plugin."
              bodyClassName={styles.sectionBodyFill}
            >
              {logEntries.length ? (
                <ul className={listClassName()}>
                  {newestFirst(logEntries).map((entry) => {
                    const parsed = parsePluginLogMessage(entry.message);

                    return (
                      <li key={entry.id} className={styles.entry}>
                        {highlightedLogIds.includes(entry.id) ? <EntryHighlight /> : null}
                        {parsed ? (
                          <>
                            <div className={styles.entryHeader}>
                              <div className={styles.entryMeta}>
                                <Badge
                                  tone={LOG_LEVEL_TONES[parsed.level] ?? "neutral"}
                                  size="sm"
                                  outline
                                  className={styles.levelBadge}
                                >
                                  {parsed.level}
                                </Badge>
                                <span className={styles.logTarget}>{parsed.target}</span>
                              </div>
                              <div className={styles.logTime}>
                                <div>{parsed.time}</div>
                                <div>{parsed.date}</div>
                              </div>
                            </div>
                            <p className={styles.message}>{parsed.text}</p>
                          </>
                        ) : (
                          <>
                            <div className={styles.entryHeader}>
                              <Badge size="sm" outline>
                                {entry.level}
                              </Badge>
                              <span className={styles.meta}>{formatTimestamp(entry.timestamp)}</span>
                            </div>
                            <p className={styles.message}>{entry.message}</p>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className={styles.empty}>No captured plugin logs yet.</p>
              )}
            </DebugSection>

            <DebugSection
              title="External links"
              description="URLs intercepted by the external-link guard."
              bodyClassName={styles.sectionBodyFill}
            >
              {externalLinks.length ? (
                <ul className={listClassName(true)}>
                  {externalLinks.map(({ id, href }) => (
                    <li key={id} className={join(styles.entry, styles.linkEntry)}>
                      <ExternalLinkIcon aria-hidden="true" className={styles.linkIcon} />
                      <span className={styles.breakAll}>{href}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>No external links opened yet.</p>
              )}
            </DebugSection>
          </div>
        </TabsContent>

        <TabsContent value="system" className={tabPanelClassName}>
          <div className={layoutClassName(styles.systemGrid)}>
            <DebugSection title="Paths" description="Resolved Tauri application directories.">
              <div className={styles.pathList}>
                {[
                  ["App data", pathInfo.appDataDir],
                  ["App config", pathInfo.appConfigDir],
                  ["Resources", pathInfo.resourceDir],
                ].map(([label, value]) => (
                  <div key={label} className={styles.pathRow}>
                    <div className={styles.keyLabel}>{label}</div>
                    <div className={styles.keyValue}>{value ?? "Unavailable"}</div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={styles.copyButton}
                      disabled={!value}
                      onClick={() => value && void handleCopyText(value)}
                    >
                      <CopyIcon aria-hidden="true" />
                      Copy
                    </Button>
                  </div>
                ))}
              </div>
            </DebugSection>

            <DebugSection title="Webview" description="Current webview identity.">
              <KeyValueGrid entries={[["Current label", windowInfo.label]]} />
            </DebugSection>
          </div>
        </TabsContent>

        <TabsContent value="errors" className={join(styles.tabPanel, styles.tabPanelClip)}>
          <div className={styles.stack}>
            <DebugSection title="Recent errors" description="Uncaught runtime errors and unhandled promise rejections.">
              {errors.length ? (
                <ul className={styles.errorList}>
                  {errors.map((entry) => (
                    <li key={entry.id} className={styles.entry}>
                      <div className={styles.errorHeader}>
                        <AlertTriangleIcon aria-hidden="true" className={styles.errorIcon} />
                        <span className={styles.errorSource}>{entry.source}</span>
                        <span className={styles.meta}>{formatTimestamp(entry.timestamp)}</span>
                      </div>
                      <p className={styles.errorMessage}>{entry.message}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>No captured runtime errors.</p>
              )}
            </DebugSection>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );

  return (
    <>
      {open ? (
        <div
          className={styles.panel}
          data-side={panelSide}
          style={panelSide === "bottom" ? { height: BOTTOM_PANEL_HEIGHT } : { width: SIDE_PANEL_WIDTH }}
        >
          {panelContent}
        </div>
      ) : null}
    </>
  );
}
