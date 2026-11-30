import type { Theme, ThemeSwitchVariant } from "@/components/arc/theme-switch/theme-switch";
import { useDesktop } from "@/context/DesktopContext";
import { notify } from "@/utils/notify";

export interface PlaygroundTheme {
  theme: Theme;
  setTheme: (next: Theme, variant?: ThemeSwitchVariant, trigger?: HTMLElement) => void;
}

/**
 * The theme for the arc-site demos, read from and saved to the app's own theme preference. A theme switch
 * crossfades the window through a view transition, as on arc-site, unless reduced motion is on.
 */
export function useArcTheme(): PlaygroundTheme {
  const { resolvedTheme, updatePreferences } = useDesktop();
  const setTheme = (next: Theme, variant?: ThemeSwitchVariant, trigger?: HTMLElement): void => {
    const root = document.documentElement;
    // The preference applies the theme too; setting it here first lets the view transition capture the change.
    const apply = (): void => {
      root.dataset.theme = next;
      root.style.colorScheme = next;
    };
    void updatePreferences({ theme: next }).catch(() => notify.error("Unable to save the theme. Try again."));
    if (!variant || root.dataset.reducedMotion === "true" || typeof document.startViewTransition !== "function") {
      apply();
      return;
    }
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      root.style.setProperty("--theme-x", `${Math.round(rect.left + rect.width / 2)}px`);
      root.style.setProperty("--theme-y", `${Math.round(rect.top + rect.height / 2)}px`);
    }
    root.dataset.themeTransition = variant;
    void document.startViewTransition(apply).finished.finally(() => {
      delete root.dataset.themeTransition;
    });
  };
  return { theme: resolvedTheme, setTheme };
}
