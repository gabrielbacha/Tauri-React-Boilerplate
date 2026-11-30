import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  envDir: process.env.TAURI_TEST_ENV_DIR,
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    clearMocks: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
