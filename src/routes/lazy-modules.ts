import { createElement, use, type ComponentType } from "react";

type Module<P> = { default: ComponentType<P> };

export interface SplitComponent<P> {
  Component: ComponentType<P>;
  /** Start the download; the same promise is shared with the component. */
  load: () => Promise<Module<P>>;
}

/** A promise that also records its result, which React's `use` reads to return without suspending. */
type Tracked<T> = Promise<T> & { status?: "fulfilled" | "rejected"; value?: T; reason?: unknown };

/**
 * A code-split component that renders at once when its module is already loaded.
 *
 * `React.lazy` suspends on its first render even when the module is in memory, because it only learns
 * of the loaded module from a promise callback. React then holds the content back for up to 300ms
 * (its fallback throttle), which shows as a lag the first time a dialog or page opens. Here the shared
 * promise records its result when it settles, so `use` returns the module at once and suspends only
 * while the download is really running.
 */
export function split<P extends object>(importer: () => Promise<Module<P>>): SplitComponent<P> {
  let pending: Tracked<Module<P>> | undefined;
  const load = (): Promise<Module<P>> => {
    if (pending) return pending;
    const promise: Tracked<Module<P>> = importer().then(
      (module) => {
        promise.status = "fulfilled";
        promise.value = module;
        return module;
      },
      (error: unknown) => {
        promise.status = "rejected";
        promise.reason = error;
        // The next render tries again instead of keeping the failure.
        if (pending === promise) pending = undefined;
        throw error;
      },
    );
    pending = promise;
    return promise;
  };
  function Split(props: P) {
    return createElement(use(load()).default, props);
  }
  return { Component: Split, load };
}

// Code-split pages and dialogs.
export const HomePage = split(() => import("../pages/HomePage"));
export const SettingsPage = split(() => import("../pages/SettingsPage"));
export const AboutDialog = split(() => import("@/components/layout/AboutDialog"));
export const ShareDialog = split(() => import("@/components/layout/ShareDialog"));
export const CommandPalette = split(() => import("@/components/layout/CommandPalette"));

/** Fetch the remaining split modules once the window shows, so a first click never waits for a download. */
export function preloadLazyModules(): void {
  for (const { load } of [HomePage, SettingsPage, CommandPalette, AboutDialog, ShareDialog])
    void load().catch(() => {
      /* The component reports the failure when it renders. */
    });
}
