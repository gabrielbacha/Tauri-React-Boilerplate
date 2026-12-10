# Tauri App Starter

A production foundation for desktop applications with Tauri 2, a typed Rust backend, React, TypeScript, Arc UI components, and TanStack Router, with a small binary and deny-by-default capabilities.

## Start here

Requirements: Node.js 24, pnpm 12, and Rust (the version in `rust-toolchain.toml` installs itself). Linux also needs the [Tauri system packages](https://v2.tauri.app/start/prerequisites/).

```bash
pnpm install
pnpm run setup
pnpm dev
```

For a renamed starter with explicit identity and an updater key:

```bash
pnpm run setup --name "My App" --app-id com.example.myapp --repo owner/my-app --variant clean --updater-key ~/.tauri/my-app.key
```

Setup writes the product name, package name, application ID, URL protocol, repository, variant, and updater key to `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, the capability, and `index.html`, with staged files and a flushed recovery journal. If a write fails, it attempts every restore and retains readable backups for any incomplete rollback. New origin metadata is part of that transaction. It then installs dependencies and regenerates the bindings. Treat the application ID as permanent once released. Replace the icons with `pnpm tauri icon <your-icon.png>`. Run `pnpm run verify:config` to check the result.

## Commands

| Command                               | Purpose                                                                                                              |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                            | Start the app with interface hot reload                                                                              |
| `pnpm run check`                      | Lint, format check, typecheck, unit and script tests, Rust checks, bindings                                          |
| `pnpm run fix`                        | Apply lint and format fixes (Oxlint, Oxfmt, rustfmt)                                                                 |
| `pnpm run bindings`                   | Regenerate `src/shared/bindings.ts` from the Rust commands                                                           |
| `pnpm run package`                    | Build and verify a debug app without installers                                                                      |
| `pnpm run smoke`                      | Launch that build with a temporary profile and check it starts cleanly                                               |
| `pnpm run make`                       | Build installers for this computer into `dist/release-input/`; add `--dist` for the smallest binary                  |
| `pnpm run release`                    | Validate, build, and assemble offline host artifacts; publication uses the tagged workflow                           |
| `pnpm run test:e2e`                   | WebdriverIO tests through tauri-driver (Linux, Windows)                                                              |
| `pnpm run test:e2e:docker`            | The Linux end-to-end suite in Docker, from any computer                                                              |
| `pnpm run test:template`              | Rename both variants, validate, test a generated feature, build, launch, and run E2E where supported                 |
| `pnpm run verify:config`              | Check identity, links, icons, and release prerequisites                                                              |
| `pnpm run scaffold:feature -- <name>` | Create a Rust command with tests and wiring steps                                                                    |
| `pnpm run screenshot`                 | Screenshots of every page in WebKit, no app window (`screenshot:install` once first)                                 |
| `pnpm run scaffold:core [-- --cli]`   | Add a Tauri-free core crate to the Rust workspace, and optionally a command-line binary                              |
| `pnpm run ui:add -- <name>`           | Copy a free Arc UI component from the [gbarc fork](https://github.com/gabrielbacha/uiarc) into `src/components/arc/` |

## Architecture

- `src-tauri/src/` owns windows, storage, updates, dialogs, and every privileged operation. `lib.rs` only wires plugins and events; `application/` holds startup, windows, deep links, interruptions, shutdown, and window events, one file each.
- `src-tauri/src/ipc.rs` lists every command and event. tauri-specta exports them to `src/shared/bindings.ts`; the compiler and `pnpm run bindings:check` keep both sides in step.
- `src/platform/desktop.ts` adapts the bindings to one `window.desktop` API, so interface code never calls `invoke` directly.
- `src/shared/` holds types from the bindings and pure helpers. `src/` otherwise is an ordinary React application.
- Interface components come from the free items of [Arc UI](https://uiarc.dev), through Gabriel's calmer fork ([gabrielbacha/uiarc](https://github.com/gabrielbacha/uiarc), registry `@gbarc`), copied unchanged into `src/components/arc/` by `pnpm run ui:add` (MIT, notice in that folder). Desktop sizes and fonts are token overrides in `src/styles/arc-overrides.css`; copied files are never edited here: a fix for every app goes into the fork and comes back with `pnpm run ui:add -- <name> --overwrite`. Arc Pro items are licensed per seat and must not be committed to this template. App components in `src/components/common/` and `layout/` compose Arc items; each component styles itself with a CSS module next to it that uses Arc's tokens, and `src/styles/app.css` holds the app's layout tokens. There is no Tailwind. Window dragging follows `data-drag-region` and `data-no-drag`. The rebuild is recorded in [`docs/development/ARC-UI-REBUILD.md`](docs/development/ARC-UI-REBUILD.md).

`src-tauri/src/commands_registry.rs` owns the command catalogue and tauri-specta exports it as `COMMAND_REGISTRY`, so the macOS menu, toolbar, command palette, and shortcut settings agree. On Windows and Linux the windows are frameless: the in-window app menu and a keyboard handler replace the native menu.

### Features

- Saved documents in SQLite with revision checks. Concurrent edits in two windows keep your draft and offer a reload or a copy.
- UTF-8 `.txt`/`.md` import up to 10,000 characters and 40 KB, and atomic export.
- A background queue (2 running, 10 waiting, 20 kept) with progress, cancel, retry, and recovery of interrupted work after a restart, up to three attempts. The SHA-256 example never exposes the file path.
- Quit, update restart, and window close ask first when work is unsaved or running, in the window or through a native dialog.
- Typed deep links (`<protocol>://open/home`, `/settings`, `/tasks/<uuid>`) through the deep-link and single-instance plugins.
- Deny-by-default permissions for notifications, camera, and microphone, with session or remembered decisions.
- Versioned preferences with field-by-field migration, recordable shortcuts with conflict and reserved-key checks, zoom, motion, and theme.
- Multiple windows (up to 20) with optional restore of layouts and open documents.
- Sanitized diagnostics, copy report, open logs, reload, and reset preferences.
- A development-only debug panel (Cmd/Ctrl+D) that shows every command with its duration and result, runtime events, window state, and console output.

Choose `--variant clean` for an empty workspace. The clean variant does not grant the example commands to the webview.

## Storage and recovery

Data lives in `<appData>/<appId>` (`<appId>.development` for development builds), with logs in `logs/`. Before any store opens, startup proves the folder is writable, refuses settings or a database from a newer version, and renames unreadable settings to `.corrupt-…` beside the original instead of deleting them. Migrations run in one transaction. Debug builds accept `TAURI_APP_PROFILE` for test profiles; release builds ignore it. See [database backup and restore](docs/recipes/database-backup.md) and [secret storage](docs/recipes/secret-storage.md).

## Distribution

Pushing a `vX.Y.Z` tag runs the release workflow. The tag must match `package.json`. Quality checks, the Linux smoke test, and end-to-end tests run first; then macOS (Apple silicon and Intel), Windows x64, and Linux x64 build in parallel. The publish job checks every artifact name, version, and signature, writes the updater feed `latest.json` and `SHA256SUMS.txt`, and creates the GitHub release. Artifact names use the package name and never contain spaces, so update URLs stay valid.

A private codebase can publish to a separate public repository: run setup with `--releases-repo owner/name` (or answer its question). `package.json` `publish` and the updater endpoint then name that repository, while the repository links still name the code. The workflow publishes there with a `RELEASES_TOKEN` secret, a fine-grained token with contents read and write on the releases repository only, and stops with an error if the secret is missing.

Only builds signed with the updater key include updater archives; others ship installers only. Local builds assemble offline output into `dist/release/`; local `--publish` is refused before any build or upload. The tagged workflow owns the supported public platform set. Offline source metadata records the base commit and whether the tree is clean.

Installer-only releases need no updater keys. `node scripts/verify-config.mjs --strict` requires a renamed identity, repository, and custom icons. Add `--updates` to require both the updater public key in configuration and `TAURI_SIGNING_PRIVATE_KEY`. OS signing and notarization are separate distribution requirements. If update installation fails after storage is saved, a native error explains how to reopen the app and the process exits with a failure status.

### Signing environment

| Variable                                                                            | Purpose                                                                                                                                                        |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`                   | Updater signatures (required for update feeds)                                                                                                                 |
| `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`         | macOS code signing                                                                                                                                             |
| `APPLE_API_KEY`, `APPLE_API_ISSUER`, `APPLE_API_KEY_PATH`                           | macOS notarization. In Actions, store the base64 `.p8` as the `APPLE_API_KEY` secret and the key ID as `APPLE_API_KEY_ID`.                                     |
| `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TENANT_ID`                         | Windows code signing with [Azure Artifact Signing](https://v2.tauri.app/distribute/sign/windows/): an App Registration allowed to sign. Store them as secrets. |
| `ARTIFACT_SIGNING_ENDPOINT`, `ARTIFACT_SIGNING_ACCOUNT`, `ARTIFACT_SIGNING_PROFILE` | The signing account's endpoint (for example `https://wus2.codesigning.azure.net`), its name, and the certificate profile. Store them as repository variables.  |

With all six set, `pnpm run make` on Windows passes an `artifact-signing-cli` sign command to Tauri, which signs the app and its installer. The release workflow installs the tool when `AZURE_CLIENT_ID` is set. A partial set stops the build; none means unsigned installers and a warning. Development builds need no credentials.

## Security defaults

Strict CSP and response headers, frozen prototypes, no global Tauri object, deny-by-default app commands, windows that may listen to events but never emit them, plugin access only from Rust, blocked navigation and new windows, typed deep links, and signed updates. Images load only from the app itself and `data:` URLs: to show local files through `convertFileSrc`, enable `app.security.assetProtocol` with a narrow scope and add `asset: http://asset.localhost` to `img-src`. Read [SECURITY.md](SECURITY.md) before adding commands, permissions, or remote content.

## Verification

CI runs when started manually in GitHub Actions. It runs `pnpm run check`, configuration checks, a debug build, the smoke test, and the end-to-end suite under Xvfb on Linux, plus build and smoke tests on macOS and Windows. The `template` option adds a separate three-platform matrix that renames and verifies both variants in temporary copies. Each copy also compiles and tests a generated Rust feature. Linux and Windows run the E2E suite; Windows installs the matching Edge WebDriver.

This suite drives tauri-driver directly, which supports Linux and Windows. macOS interaction stays manual QA; see the [QA checklist](docs/development/QA.md). See [extending the app](docs/development/EXTENDING.md) and [upgrading](docs/development/UPGRADING.md).

### Readiness gates

Template readiness means both renamed variants pass configuration validation, unit and script tests, generated-feature compilation, packaging, smoke tests, and the supported E2E tests. Distribution readiness additionally requires your app's identity and icons, native QA on each shipped platform, OS signing/notarization, and a real signed update from one version to another. A debug smoke test proves startup, storage, and bridge connection; it does not prove installer or update behavior.

| Platform             | Automated coverage configured                                            | Evidence available                                         |
| -------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------- |
| macOS                | Checks, debug package, smoke; opt-in acceptance of both renamed variants | Local validation; see the latest CI run for runner results |
| Windows              | Debug package and smoke; opt-in acceptance and E2E for both variants     | Requires a successful Windows CI run                       |
| Linux                | Checks, debug package, smoke, E2E; opt-in acceptance of both variants    | Requires a successful Linux CI or Docker run               |
| Signed distributions | Release artifact validation; native QA and version-to-version update     | Requires credentials and testing for each derived app      |

Keep the latest successful workflow run and completed QA checklist with your release evidence. The presence of a workflow is not evidence that its platform checks have passed.

Maintainer verification on 2026-10-01: macOS arm64 passed local checks, debug packaging and smoke, and acceptance of both renamed variants with generated-feature tests. Windows/Linux CI, native manual QA, and real signed updates remain unverified. The local Docker daemon was unavailable for Linux E2E.

Text and titles use the Unicode scalar limit Rust enforces (`src/shared/text-vectors.json` is checked by both sides); combining marks count separately, and UTF-8 bytes have a separate cap. Synthetic builds set `TAURI_TEST_ENV_DIR` to an empty generated directory. The optional browser fixture takes a loopback preview URL and an existing pinned Playwright package path; it installs nothing and blocks external requests. Native startup uses a generated debug-only profile. Physical permissions, native focus, signing, and Windows/Linux acceptance remain separate QA steps.
