# Repository Guidelines

## Project Structure & Module Organization

Tauri 2 desktop application with a Rust backend and a React + TypeScript interface. `src-tauri/src/lib.rs` wires plugins and events; `application/` owns startup (`mod.rs`), windows and session saves (`workspace.rs`), deep links (`links.rs`), interruptions (`interruptions.rs`), shutdown (`quit.rs`), and window events (`events.rs`); `storage::debounce` coalesces repeated saves onto the blocking pool; each service (`preferences/`, `database/`, `tasks/`, `permissions.rs`, `updater.rs`, …) is plain Rust with tests. `src-tauri/src/ipc.rs` lists every command and event, and tauri-specta generates `src/shared/bindings.ts` (never edit it). `src-tauri/src/commands_registry.rs` owns the menu and shortcut command catalogue; the interface reads it from the bindings. Import interface modules through the `@/` alias. `src/platform/desktop.ts` adapts the bindings to `window.desktop`. State Rust owns lives in the TanStack Query cache: `src/platform/query.ts` writes Rust events into it and keeps an event over an older snapshot, and `DesktopProvider` owns the client. React Compiler runs in the Vite build. Interface code lives in `src/` (components, layouts, routes, pages, hooks, styles). Interface components are free Arc UI items in `src/components/arc/`, added with `pnpm run ui:add <name>` (never Arc Pro source); change their look through tokens in `src/styles/arc-overrides.css`, and make any edit to a copied file a patch in `scripts/arc-patches.mjs`, which `ui:add` re-applies and `pnpm test` checks. Copied files are exempt from a few stylistic lint rules (`.oxlintrc.json`) so they stay close to Arc's source. All 122 free components are installed; `src/playground/` shows each one live in development builds only (sidebar → Playground). Its demos come from the arc-site playground and use the Tailwind-named classes in `src/playground/tw.module.css`, which nothing outside the playground may use. Panels move only `transform` and `opacity`, set on the moving element with Motion values (`Sidebar.tsx`, `DetailsPanel.tsx`): their space in the row opens in one step, because animating a width or a CSS variable on `#app-shell` makes WebKit lay out and repaint the whole page every frame. `patches/framer-motion@14.14.0.patch` stops `AnimatePresence mode="popLayout"` adding a `<style>` block on every exit, which makes WebKit restyle the whole window; redo it when Motion is upgraded. Show toasts with `notify` from `src/utils/notify.ts`. Build screens from Arc items and the app components in `src/components/common/` (`IconButton`, `Hint`, `Menu`, `SelectMenu`, `ConfirmDialog`, `DialogActions`); style each component with a CSS module next to it that uses only Arc tokens and the layout tokens in `src/styles/app.css`. No Tailwind, no global class names, no raw colours. To override an Arc class from a module use element plus class (`button.icon`), because Arc's modules are unlayered. Mark title-bar regions with `data-drag-region` and clickable parts inside them with `data-no-drag`. `src-tauri/Cargo.toml` is a Cargo workspace whose members share `[workspace.lints]`; `pnpm run scaffold:core [-- --cli]` adds a Tauri-free core crate (and a CLI) under `src-tauri/crates/` for logic that should build and test without Tauri. Build settings: `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `vite.config.ts`, `vitest.config.ts`. The web bundle goes to `dist/`; Rust output to `src-tauri/target/`.

## Build, Test, and Development Commands

- `pnpm dev` — Tauri dev with Vite hot reload.
- `pnpm run check` — Oxlint, Oxfmt check, tsc, Vitest, script tests, rustfmt, clippy (`-D warnings`), cargo test, bindings check.
- `pnpm run fix` — Oxlint and Oxfmt fixes plus rustfmt.
- `pnpm run bindings` — regenerate `src/shared/bindings.ts` after changing commands or their types.
- `pnpm run package` then `pnpm run smoke` — debug build and a clean-launch check.
- `pnpm run make` / `pnpm run release` — installers and a verified release.
- `pnpm run test:e2e:docker` — the Linux WebdriverIO suite in Docker.

## Coding Style & Naming Conventions

TypeScript: explicit return types on exported APIs; two-space indentation, double quotes, trailing commas, sorted imports, 120-character lines (Oxfmt). Components and layouts `PascalCase`, hooks `useX`, helpers `camelCase`, constants `SCREAMING_SNAKE_CASE`. Rust: edition 2024, rustfmt at 120 columns, clippy pedantic with warnings as errors, no `unwrap`/`expect` outside tests, no `unsafe`. Commands are `group_method` in snake_case; errors are `AppError` with user-facing messages. A command that touches storage (database, JSON stores, files) is `async` and runs that work through `commands::blocking`; sync commands run on the main thread, and a test rejects storage calls there in `commands/` and `features/`. State every window shows goes out as a typed event that updates the TanStack Query cache (`src/platform/query.ts`); a stream only the caller needs, such as the progress of one export, uses `tauri::ipc::Channel`.

## Testing & QA Guidelines

Put Rust tests beside the logic in `#[cfg(test)]` modules, Vitest tests beside interface code (`*.test.ts[x]`, jsdom per file), and script tests as `scripts/*.test.mjs`. Mock the bridge with `window.desktop` or `@tauri-apps/api/mocks`. Do manual QA for native behavior: menus, dialogs, deep links, signing, and updates.

## Commit & Pull Request Guidelines

Conventional Commits with imperative subjects of 72 characters or fewer. Describe behavior changes and QA in the body. Pull requests include a summary, screenshots for interface changes, and the result of `pnpm run check`.

## Release & Security Notes

Keep credentials out of source control; pass signing secrets through CI. Add privileged behavior as a Rust command with validated input, list its permission in `src-tauri/permissions/app-commands.toml`, and never grant a plugin to the webview directly. Keep the CSP, `withGlobalTauri: false`, and the navigation guard. Before tagging, run `pnpm run check`, `node scripts/verify-config.mjs --strict`, and a smoke test of each platform. See `SECURITY.md` and `README.md`.
