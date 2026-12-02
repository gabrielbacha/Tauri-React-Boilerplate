// Development only: boots the real interface on the stand-in bridge in `platform/desktop-preview.ts`, so a plain
// browser can render every page. `pnpm run screenshot` opens /preview.html and drives it through `window.preview`.
import "./styles/global.css";
import { DEMO_PAGES } from "./demo/demo-route";
import { createPreviewDesktop } from "./platform/desktop-preview";
import { PLAYGROUND_CATEGORIES } from "./playground/catalog";
import { PLAYGROUND_PATH } from "./playground/playground-route";
import { SETTINGS_CATEGORIES } from "./settings/settings-navigation";
import type { DesktopPlatform } from "./shared/desktop-api";
import { APP_ROUTES } from "./shared/routes";

export interface PreviewPage {
  /** File name of its screenshot, and what `--page` matches. */
  name: string;
  href: string;
}

declare global {
  interface Window {
    preview?: { ready: Promise<void>; pages: PreviewPage[]; go: (href: string) => Promise<void> };
  }
}

/** Every page the interface can show. New routes, settings sections, playground categories and demo pages appear here. */
function previewPages(): PreviewPage[] {
  return [
    { name: "overview", href: APP_ROUTES.home.path },
    ...SETTINGS_CATEGORIES.map((section) => ({
      name: `settings-${section}`,
      href: `${APP_ROUTES.settings.path}?section=${section}`,
    })),
    ...PLAYGROUND_CATEGORIES.map(({ id }) => ({ name: `playground-${id}`, href: `${PLAYGROUND_PATH}?category=${id}` })),
    ...DEMO_PAGES.map(({ slug }) => ({ name: `demo-${slug}`, href: `/demo/${slug}` })),
  ];
}

const requested = new URLSearchParams(window.location.search).get("platform");
const platform: DesktopPlatform = requested === "windows" || requested === "linux" ? requested : "macos";
const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
document.documentElement.dataset.theme = dark ? "dark" : "light";
document.documentElement.style.colorScheme = dark ? "dark" : "light";
document.documentElement.dataset.platform = platform === "macos" ? "macos" : "other";

let revealed: () => void = () => {};
const ready = new Promise<void>((resolve) => {
  revealed = resolve;
});
window.desktop = createPreviewDesktop({ platform, onReveal: () => revealed() });

const { router } = await import("./routes/router");
window.preview = {
  ready,
  pages: previewPages(),
  go: async (href) => {
    await router.navigate({ href });
  },
};
void import("./App");
