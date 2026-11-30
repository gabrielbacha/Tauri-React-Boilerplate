import { createElement, use, type ComponentType } from "react";

type Module<P> = { default: ComponentType<P> };

export interface SplitComponent<P> {
  Component: ComponentType<P>;
  /** Start the download; the same promise is shared with the component. */
  load: () => Promise<Module<P>>;
}

/**
 * A code-split component that renders at once when its module is already loaded.
 *
 * `React.lazy` suspends on its first render even when the module is in memory, because it only learns
 * of the loaded module from a promise callback. React then holds the content back for up to 300ms
 * (its fallback throttle), which shows as a lag the first time a dialog or page opens. Here the
 * component reads the loaded module directly and suspends only while the download is really running.
 */
function split<P extends object>(importer: () => Promise<Module<P>>): SplitComponent<P> {
  let loaded: Module<P> | undefined;
  let pending: Promise<Module<P>> | undefined;
  const load = (): Promise<Module<P>> => {
    pending ??= importer().then(
      (module) => (loaded = module),
      (error: unknown) => {
        // Let a later render try again instead of keeping the failure.
        pending = undefined;
        throw error;
      },
    );
    return pending;
  };
  function Split(props: P) {
    const module = loaded ?? use(load());
    return createElement(module.default, props);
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
