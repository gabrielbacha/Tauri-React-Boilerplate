// Code-split pages and dialogs. Each loader is the one import the lazy component uses, so preloading it
// leaves nothing for the component to wait for when it first renders.
export const loadHomePage = () => import("../pages/HomePage");
export const loadSettingsPage = () => import("../pages/SettingsPage");
export const loadAboutDialog = () => import("@/components/layout/AboutDialog");
export const loadShareDialog = () => import("@/components/layout/ShareDialog");
export const loadCommandPalette = () => import("@/components/layout/CommandPalette");

/** Fetch the remaining split modules once the window shows, so a first click never waits for a download. */
export function preloadLazyModules(): void {
  for (const load of [loadHomePage, loadSettingsPage, loadCommandPalette, loadAboutDialog, loadShareDialog])
    void load().catch(() => {
      /* The component reports the failure when it renders. */
    });
}
