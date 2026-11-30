import { resolve } from "node:path";

import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const host = process.env.TAURI_DEV_HOST;
const platform = process.env.TAURI_ENV_PLATFORM;
const debug = Boolean(process.env.TAURI_ENV_DEBUG);

// Tauri serves the build from the system webview: WebView2 (Chromium) on Windows, WebKit elsewhere.
export default defineConfig({
  envDir: process.env.TAURI_TEST_ENV_DIR,
  // React Compiler memoizes components and hooks, so code needs no hand-written useMemo or useCallback.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  clearScreen: false,
  envPrefix: ["VITE_", "TAURI_ENV_"],
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
    // Transform the startup graph and the split pages before the webview asks, so the first view and the
    // first visit to Settings don't wait for React Compiler to run over each file in development.
    warmup: {
      clientFiles: ["./src/index.ts", "./src/App.tsx", "./src/pages/*.tsx", "./src/components/layout/*.tsx"],
    },
    // Tauri adds app.security.headers to the built app only; send the same headers in development.
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  },
  build: {
    target: platform === "windows" ? "chrome120" : "safari16",
    minify: !debug,
    sourcemap: debug,
  },
});
