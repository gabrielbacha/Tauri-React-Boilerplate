import "./styles/global.css";
import { installDesktopApi } from "./platform/desktop";
import { installErrorLog } from "./platform/error-log";
import { installWindowDrag } from "./platform/window-drag";

const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
document.documentElement.dataset.theme = dark ? "dark" : "light";
document.documentElement.style.colorScheme = dark ? "dark" : "light";

installErrorLog();
installDesktopApi();
document.documentElement.dataset.platform = window.desktop.window.platform === "macos" ? "macos" : "other";
installWindowDrag();
void import("./App");
