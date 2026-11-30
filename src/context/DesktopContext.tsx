import { QueryClientProvider, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

import { bridgeEvent, createQueryClient, fetchBridged, setBridged, useBridged } from "@/platform/query";
import type { AppInfo, AppPreferences, BackgroundTask, PermissionStatus, UpdateState } from "@/shared/desktop-api";

import { acceptInterfacePreferences, initializeInterfacePreferences } from "../preferences/interface-preferences";
import { createPreferenceWriter } from "./preference-writer";

import styles from "./DesktopContext.module.css";

/** Query keys for the state Rust owns. Rust events keep each one current. */
export const DESKTOP_KEYS = {
  appInfo: ["desktop", "app-info"],
  preferences: ["desktop", "preferences"],
  updates: ["desktop", "updates"],
  tasks: ["desktop", "tasks"],
  permissions: ["desktop", "permissions"],
} as const;

const IDLE_UPDATES: UpdateState = { status: "idle" };
const NO_PERMISSIONS: PermissionStatus[] = [];
const NO_TASKS: BackgroundTask[] = [];

interface DesktopContextValue {
  appInfo: AppInfo | null;
  resolvedTheme: "light" | "dark";
  preferences: AppPreferences | null;
  updateState: UpdateState;
  permissions: PermissionStatus[];
  updatePreferences: (patch: Partial<AppPreferences>) => Promise<void>;
  checkForUpdates: () => Promise<void>;
}

const DesktopContext = createContext<DesktopContextValue | null>(null);

/** Owns the query client, subscribes to Rust events, and loads the startup snapshot. */
export function DesktopProvider({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <DesktopState>{children}</DesktopState>
    </QueryClientProvider>
  );
}

function DesktopState({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [status, setStatus] = useState<"loading" | "ready" | Error>("loading");
  const appInfo = useBridged<AppInfo>(DESKTOP_KEYS.appInfo) ?? null;
  const preferences = useBridged<AppPreferences>(DESKTOP_KEYS.preferences) ?? null;
  const updateState = useBridged<UpdateState>(DESKTOP_KEYS.updates) ?? IDLE_UPDATES;
  const permissions = useBridged<PermissionStatus[]>(DESKTOP_KEYS.permissions) ?? NO_PERMISSIONS;
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );
  const theme = preferences?.theme;
  const [writer] = useState(() => createPreferenceWriter(client, DESKTOP_KEYS.preferences, acceptInterfacePreferences));

  useEffect(() => {
    let active = true;
    const desktop = window.desktop;
    // Subscribe before reading, so no change between the read and the subscription is lost.
    const unsubscribe = [
      // A change that is still saving stays on screen when an older broadcast arrives.
      bridgeEvent(
        client,
        DESKTOP_KEYS.preferences,
        (callback) => desktop.preferences.onChanged((value) => callback(writer.overlay(value))),
        acceptInterfacePreferences,
      ),
      bridgeEvent(client, DESKTOP_KEYS.updates, desktop.updates.onStateChanged),
      bridgeEvent(client, DESKTOP_KEYS.tasks, desktop.tasks.onChanged),
      bridgeEvent(client, DESKTOP_KEYS.permissions, desktop.permissions.onChanged),
    ];
    void desktop
      .ready()
      .then(() =>
        Promise.all([
          fetchBridged(client, DESKTOP_KEYS.appInfo, () => desktop.app.getInfo()),
          fetchBridged(client, DESKTOP_KEYS.preferences, initializeInterfacePreferences),
          fetchBridged(client, DESKTOP_KEYS.updates, () => desktop.updates.getState()),
          fetchBridged(client, DESKTOP_KEYS.tasks, () => desktop.tasks.list()),
          fetchBridged(client, DESKTOP_KEYS.permissions, () => desktop.permissions.list()),
        ]),
      )
      .then(([info, savedPreferences]) => {
        if (!active) return;
        acceptInterfacePreferences(savedPreferences);
        document.title = info.name;
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (active)
          setStatus(
            error instanceof Error ? error : new Error("The window could not connect to the app. Restart the app."),
          );
      });
    return () => {
      active = false;
      for (const stop of unsubscribe) stop();
    };
  }, [client, writer]);

  useLayoutEffect(() => {
    if (!theme) return undefined;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = (): void => {
      const next = theme === "dark" || (theme === "system" && media.matches) ? "dark" : "light";
      const root = document.documentElement;
      setResolvedTheme(next);
      if (root.dataset.theme === next) return;
      // Colour transitions are paused for the switch, so every surface changes in the same frame
      // instead of buttons fading while the panels behind them snap.
      root.dataset.themeSwitching = "";
      root.dataset.theme = next;
      root.style.colorScheme = next;
      requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.themeSwitching));
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);

  const value = useMemo<DesktopContextValue>(
    () => ({
      appInfo,
      resolvedTheme,
      preferences,
      updateState,
      permissions,
      updatePreferences: writer.update,
      checkForUpdates: async () => {
        setBridged(client, DESKTOP_KEYS.updates, await window.desktop.updates.check());
      },
    }),
    [appInfo, client, permissions, preferences, resolvedTheme, updateState, writer],
  );

  if (status instanceof Error) throw status;

  if (status === "loading" || !preferences)
    return (
      <div role="status" className={styles.loading}>
        Loading workspace…
      </div>
    );

  return <DesktopContext.Provider value={value}>{children}</DesktopContext.Provider>;
}

export const useDesktop = (): DesktopContextValue => {
  const value = useContext(DesktopContext);
  if (!value) throw new Error("useDesktop must be used inside DesktopProvider.");
  return value;
};

/** Background tasks. Separate from `useDesktop`, so progress updates re-render only task views. */
export const useTasks = (): BackgroundTask[] => useBridged<BackgroundTask[]>(DESKTOP_KEYS.tasks) ?? NO_TASKS;
