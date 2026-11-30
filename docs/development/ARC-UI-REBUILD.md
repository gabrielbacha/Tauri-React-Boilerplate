# Plan: rebuild the interface on Arc UI

Status: all seven phases done (2026-11-30); decisions approved as recommended. Owner: Gabriel. Date: 2026-11-29.

## Goal

Replace the whole front-end presentation layer with components from [Arc UI](https://uiarc.dev/). Remove Tailwind, the hand-written Radix wrappers in `src/components/ui/`, sonner and the 2,000 lines of custom CSS in `src/styles/`. Keep the template easy to extend: a new feature adds Arc components the same way the template's own screens do.

The bridge, data and logic layers stay as they are: `window.desktop`, the TanStack Query layer, routes, contexts and hooks, and the command registry. This plan changes what renders, not how data moves.

## What Arc is

- **Copy-paste source, not a package.** Arc items are TSX files plus CSS modules, installed with the shadcn CLI from `https://uiarc.dev/r/{name}.json` into `components/arc/<name>/`. You own the copied code.
- **Licence.** The 147 free items are MIT licensed. Pro items cost $149 a year or $249 once per person, and the licence forbids passing Arc on as a component kit.
- **Styling.** CSS modules and CSS variables (`foundation.css`). No Tailwind.
- **Under the hood.** Radix provides the interactive parts (dialog, dropdown menu, select, switch, tabs, tooltip, popover). Motion handles animation and lucide-react the icons.
- **Theming.** Dark mode is `html[data-theme="dark"]`, and the accent is `html[data-accent]`.

**Consequence: this template may use only free items.** It is a public MIT repository, so Pro source must never be committed. That excludes Arc's Pro Sidebar block.

## Component map

| Current (`src/`)                                                                  | Arc item(s)                                                              | Notes                                                                                                                                                                    |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `components/ui/button.tsx`                                                        | `button`, `button-group`, `copy-button`                                  | Variants map to Arc's; `danger` for destructive actions                                                                                                                  |
| `components/ui/dialog.tsx`, `confirm-dialog.tsx`                                  | `dialog`                                                                 | Arc has no alert dialog and no footer. Build `ConfirmDialog` on Arc `Dialog` with `role="alertdialog"` and a footer row in a CSS module. Keep busy state and `busyLabel` |
| `components/ui/dropdown-menu.tsx`                                                 | `dropdown-menu`, `context-menu`                                          | App menu, "More actions", task actions                                                                                                                                   |
| `components/ui/popover.tsx`                                                       | `popover`                                                                | Activity popover                                                                                                                                                         |
| `components/ui/tooltip.tsx`                                                       | `tooltip` + `ShortcutKbd` from `shortcut-recorder`                       | Hints keep platform shortcut labels from the command registry                                                                                                            |
| `components/ui/select-menu.tsx`                                                   | `select`                                                                 | Interface-size select                                                                                                                                                    |
| `components/ui/radio-group.tsx`                                                   | `segmented-control`                                                      | Theme and motion preferences (System / Light / Dark)                                                                                                                     |
| `components/ui/switch.tsx`                                                        | `switch`                                                                 | Patch its invisible keyboard focus (see Arc patches)                                                                                                                     |
| `components/ui/sonner.tsx` + 17 `toast()` call sites                              | `toast-stack`                                                            | Keep one `src/lib/notify.ts` with the same imperative API, backed by `useToastStack()` through a store. Mount `ToastStackProvider` at the App root                       |
| `layout/CommandPalette.tsx`                                                       | `command-palette` (block)                                                | Feed it `COMMAND_REGISTRY`. Keep run-after-close, focus return, wrap-around arrows and the IME guard                                                                     |
| `layout/Sidebar.tsx`, `BaseLayout.tsx`                                            | `button`, `tooltip`, `scroll-area`, `resizable-panels`                   | A free Sidebar doesn't exist, so compose it. Keep hover preview, narrow mode and Escape order                                                                            |
| `layout/PanelResizeHandle.tsx`, `hooks/usePanelWidth.ts`                          | `resizable-panels`                                                       | Persist with `onLayoutChange` into the existing `usePanelWidth` storage. Check keyboard resize and drag-to-collapse first (see Risks)                                    |
| `layout/DetailsPanel.tsx`                                                         | `card`, `accordion`, `code-block`                                        | App info, protocol, paths                                                                                                                                                |
| `layout/ActivityPopover.tsx`, `dashboard/TaskPanel.tsx`, `TaskRow.tsx`            | `card`, `progress`, `badge`, `button`, `empty-state`                     | Arc Progress supplies `tabular-nums` and a transform-based fill                                                                                                          |
| `dashboard/DemoPanel.tsx`, `pages/HomePage.tsx`                                   | `card`, `input`, `textarea`, `button`, `alert`                           | Scratchpad editor, saved documents, conflict banner                                                                                                                      |
| `pages/StarterPage.tsx`                                                           | `empty-state`, `button`                                                  | The clean variant's first screen                                                                                                                                         |
| `pages/SettingsPage.tsx`, `settings/*`, `SettingsNavigation.tsx`                  | `tabs` or nav `button`s, `card`, `switch`, `segmented-control`, `select` | One `SettingsRow` pattern in a CSS module                                                                                                                                |
| `layout/ShortcutSettings.tsx`                                                     | `shortcut-recorder` (`ShortcutRecorder`, `ShortcutList`, `ShortcutKbd`)  | Rust still validates and suspends menu accelerators through `shortcuts_record`. Errors stay inline                                                                       |
| `layout/UpdateDialog.tsx`, `QuitDialog.tsx`, `ShareDialog.tsx`, `AboutDialog.tsx` | `dialog`, `progress`, `copy-button`                                      | Copy and behaviour unchanged                                                                                                                                             |
| `common/ResourceState.tsx`, `ErrorBoundary.tsx`                                   | `skeleton`, `empty-state`, `alert`                                       | ErrorBoundary stops hard-coding a stone/amber palette                                                                                                                    |
| `dev/DebugPanel.tsx` (development only)                                           | `tabs`, `json-viewer`, `code-block`, `badge`                             | Last, since it never ships                                                                                                                                               |
| `DragWindowRegion.tsx` (caption buttons)                                          | `button` (icon-only)                                                     | Keep the `data-tauri-drag-region` / no-drag split                                                                                                                        |
| Separator, Kbd                                                                    | Arc tokens (`--border-subtle`), `Kbd` from `shortcut-recorder`           | Arc has no separator, so use a border token or spacing (no component)                                                                                                    |

## Arc patches the template must carry

These come from the `better-interface` review below. Put each as a token override in `src/styles/arc-overrides.css` (loaded after `foundation.css`) or a small edit in the copied module, with a comment saying why. Every edit to a copied file is a patch in `scripts/arc-patches.mjs`: `ui:add` re-applies them after each install, and `pnpm test` fails when one is missing or no longer matches Arc's source.

1. **Switch focus.** `switch.module.css` sets `.switch:focus-visible { outline: none; }` and draws nothing else, so keyboard users can't see focus. Delete the rule, so the foundation's `:focus-visible` outline applies.
2. **Reduced motion follows the in-app setting.** Arc reads only the system setting (`useReducedMotion()`). Wrap the root in `<MotionConfig reducedMotion={reduced ? "always" : "user"}>` and switch the copied files to the config-aware hook. Keep the `html[data-reduced-motion]` CSS reset after the Arc modules.
3. **Desktop density.** Arc is sized for touch: controls 32/40/44px, 15px body text, 34–38px menu rows. Override `--control-height-*`, `--text-base` (14px), `--radius-control/panel/surface` (8/10/16px) and `--text-field` (14px, no 16px step-up under 640px). Change the hard-coded row heights in dropdown-menu, context-menu and command-palette to the control-height token.
4. **Fonts.** Arc names Inter and Geist but ships no `@font-face`, and the CSP allows only self-hosted fonts. Default to the platform's system UI font through `--font-body`/`--font-display`, which suits a desktop app and adds no weight. Bundling Inter (`@fontsource-variable/inter`) is the alternative (see Decisions).
5. **Theme switch.** Set `data-theme` on `<html>` in `src/index.ts` (pre-paint) and `DesktopContext`, replacing the `.dark` class. Rust's `apply_theme` keeps the native title bar in step.
6. **Frequent menus open at once.** Remove `@starting-style` entry animations and staggered item delays from dropdown-menu and context-menu, and keep the exit.
7. **Command palette.** Add the `isComposing` guard to Enter. Stop springing the result height and re-animating rows on every keystroke.
8. **Toast stack.** `hotkey={false}`. Arc's global Alt+T bypasses the command registry and blocks typing Option+T in text fields on macOS.
9. **Dialog.** Enter scale 0.98 and exit 0.99 (Arc uses 0.96/0.98). Z-index from the app's `--z-modal`. The width is a prop, since the palette needs 540px.
10. **Window chrome.** Turn the 156px/152px caption-button clearance and the 88px macOS traffic-light clearance into tokens (`--caption-controls-width`, `--safe-header-left`).

## Fixes to make during the rebuild (current UI)

- Error toasts show the `AppError` message from Rust and fall back to the generic text only when there is none (`useFeedbackAction.ts:20`).
- The reload confirmation uses the danger button, like the quit dialog (`WorkspaceDialogs.tsx:168`).
- One word for background work ("background tasks") and one name for the activity button ("Activity"). "System" for the theme option everywhere. Plurals through `Intl.PluralRules`. No "Please". The Dismiss action uses `X`, not `Trash2`.
- The sidebar spring uses `bounce: 0`, and the route-change scroll respects the in-app reduced-motion setting.
- One icon stroke width (Arc's 1.75).

## Must keep working

- Escape order: hover preview, then the narrow sidebar, then the details panel. Focus returns to the trigger, and `main` is `inert` under overlays.
- Hover preview opens only for a mouse pointer.
- Panel widths persist and resize from the keyboard.
- Window chrome: the macOS clearance divided by zoom, custom caption buttons elsewhere, and the drag and no-drag regions.
- ConfirmDialog's busy state.
- UpdateDialog can't be dismissed while restarting and remembers the version you dismissed.
- Delete dialog copy names the object and the consequence.
- Interruption copy counts unsaved items and active tasks.
- States: "Loading workspace…" (`role="status"`), RecoverableError with Retry, and the loading copy.
- In-app Motion and Interface-size preferences, and the theme following the system live.
- Every accessible name the e2e suite uses (`aria/Document title`, `aria/Scratchpad draft`, `button=Save document`, `input[aria-label="Search commands"]`). Keeping them means the e2e specs still pass unchanged.

## Boilerplate friendliness

- **One install path.** `components.json` registers `"@uiarc": "https://uiarc.dev/r/{name}.json"` with the `components` alias at `@/components`. A `pnpm run ui:add <name>` script wraps `shadcn add @uiarc/<name>`, then runs `pnpm run fix`. Items land in `src/components/arc/<name>/`.
- **Layering.** `src/components/arc/` holds unmodified Arc source plus the documented patches. App components in `src/components/<area>/` compose them, and features import app components or Arc items, never Radix directly.
- **Styling rule.** CSS modules next to the component, with semantic tokens only (`--surface`, `--foreground`, `--accent`…). No raw colours, no Tailwind, no global class names apart from the foundation.
- **Scaffold.** `scripts/scaffold-feature.mjs` also writes `src/features/<name>/<Name>Panel.tsx` and a `.module.css` that use Arc `card`, `button` and `empty-state` with a `useQuery` call, so a new feature starts in the house style.
- **Licence.** Add `src/components/arc/LICENSE` (Arc's MIT notice) and a README line: free items only; Pro items are per-seat and must not be committed to the template.
- **Docs.** AGENTS.md, the README architecture section and `docs/development/EXTENDING.md` describe Arc, the overrides file, `ui:add` and `scripts/arc-patches.mjs`.

## Phases

Every phase ends with `pnpm run check` and the e2e suite green, so the app keeps working throughout.

1. **Foundation (no visible change).** Add `components.json` registries and the `ui:add` script. Install `arc-foundation` and `arc-motion-tokens`. Wrap `foundation.css` in `@layer arc` and rename the current colliding variables to `--legacy-*`, because both stylesheets define `--background`, `--foreground`, `--radius-*`, `--text-*` and `--ease-*`, and an `hsl(var(--background))` reading Arc's oklch value breaks every surface. Add `arc-overrides.css`, the `data-theme` switch, `MotionConfig`, the font decision and the licence notice.
2. **Primitives.** `ui:add` button, dialog, dropdown-menu, context-menu, popover, tooltip, select, segmented-control, switch, toast-stack, input, textarea, card, badge, progress, skeleton, empty-state, alert, scroll-area, resizable-panels, shortcut-recorder and copy-button. Apply the Arc patches. Rebuild `ConfirmDialog` and `notify.ts`.
3. **Shell.** BaseLayout, Sidebar, toolbar, AppMenu, DragWindowRegion, DetailsPanel and resizable panels.
4. **Overlays.** Command palette, Quit, Update, Share, About and Activity.
5. **Pages.** Home (scratchpad, documents, tasks), Starter, and Settings (appearance, shortcuts, permissions, updates, advanced).
6. **Dev panel.** DebugPanel on tabs, json-viewer and code-block.
7. **Removal.** Delete `src/components/ui/`, `src/styles/{tokens,shell,controls,settings,dashboard,activity}.css` and the `--legacy-*` layer. Remove these packages: `tailwindcss`, `@tailwindcss/vite`, `tailwind-merge`, `tailwindcss-animate`, `class-variance-authority`, `sonner` and any `@radix-ui/*` that Arc no longer imports. Delete the `sortTailwindcss` block in `.oxfmtrc.json`, the Tailwind plugin in `vite.config.ts` and `src/utils/tailwind.ts`. Update the scaffold and the docs.

### Phase 2 notes

- Installed: button, dialog, dropdown-menu, context-menu, popover, tooltip, select, segmented-control, switch, toast-stack, input, textarea, card, badge, progress, skeleton, empty-state, alert, scroll-area, resizable-panels, shortcut-recorder and copy-button.
- Patched (see `scripts/arc-patches.mjs`): the config-aware reduced-motion hook in every component, the Switch focus outline, menus that open at once, 28px menu and list rows, and the dialog scale. Toasts pass `hotkey={false}` at the call site, so the toast stack needs no patch.
- `ConfirmDialog` (`src/components/common/`) is Arc Dialog and Button with `role="alertdialog"`; the busy answer uses Button's `loading`, which keeps focus. Reload now uses the danger button.
- `notify` (`src/utils/notify.ts`) replaces sonner on Arc's toast stack, mounted once in `App`. Action errors now show the message Rust sent.
- **Stacking.** Arc's own order is kept (dialog 50 and 51, menus 60, popover 80, tooltip 90, select 1000); the shell stays below 50. Patch 9's `--z-modal` is dropped, because the app's `--z-*` tokens leave with the legacy CSS.
- **Gap found for phase 3.** Arc's `DropdownMenu` takes a list of items and draws its own text trigger. It has no icon trigger, radio items or shortcut hints, which the app menu, "More actions" and task actions need. Per decision 4, build an app `Menu` on the Radix dropdown primitives that reuses `dropdown-menu.module.css`.

### Phases 3–7 notes

- **Shell.** BaseLayout, Sidebar, toolbar, AppMenu, DragWindowRegion, DetailsPanel and SettingsNavigation use CSS modules and Arc tokens. Caption-button and traffic-light clearance are the tokens `--caption-controls-width` and `--safe-header-left` in `src/styles/app.css`, switched by `html[data-platform]`.
- **App components** (`src/components/common/`): `IconButton` (Arc ghost Button, square), `Hint` (Arc Tooltip with a shortcut), `Menu` (Radix dropdown primitives drawn with Arc's `dropdown-menu.module.css`: icon triggers, radio items, submenus and shortcut hints), `SelectMenu` (searchable single choice on `Menu`, because Arc's Select has no search), `ConfirmDialog` and `DialogActions`.
- **Resize handle.** The in-house `PanelResizeHandle` stays, restyled with tokens: it already persists widths, resizes from the keyboard and drags to collapse. Arc's `resizable-panels` is installed but unused.
- **Command palette.** Radix Dialog with Arc's dialog styles, not Arc's 17 KB palette block. Search, wrap-around arrows, the IME guard, run-after-close and focus return are unchanged.
- **Shortcut settings.** Arc Button and `ShortcutKbd`; the recording logic stays, because Rust validates bindings and suspends menu accelerators through `shortcuts_record`.
- **Pages.** Home uses Arc Input, Textarea, Alert, Badge, Progress and EmptyState; the delete and import-replace dialogs are `ConfirmDialog`s. Theme is a SegmentedControl. ErrorBoundary uses tokens instead of a stone and amber palette.
- **Dev panel.** CSS module and Arc Badge, IconButton and Menu; its own tab parts stay, because SegmentedControl has no tab roles.
- **Removed.** `src/components/ui/`, `src/utils/tailwind.ts`, the six legacy stylesheets and the `--legacy-*` variables; the packages `tailwindcss`, `@tailwindcss/vite`, `tailwind-merge`, `tailwindcss-animate`, `class-variance-authority`, `clsx`, `@radix-ui/react-slot` and `@radix-ui/react-radio-group`; the Tailwind block in `.oxfmtrc.json` and the Vite plugin. `vitest.setup.ts` stubs `ResizeObserver` for jsdom.
- **Not done.** The scaffold writes no panel file, since it would not compile until the command is wired; its guide carries an Arc panel example instead. Dark mode, 760px, 200% size and a keyboard-only pass were not reviewed by eye.

## Verification

- `pnpm run check` and `pnpm run test:e2e` after every phase, with unit tests rewritten to query by role and name rather than class.
- `pnpm run package && pnpm run smoke`, and `pnpm run test:template` for both variants.
- The browser review fixture (`tests/browser/review.mjs`) at 760px, 1280px and 200% interface size, in light, dark and reduced motion. Keyboard-only pass: Tab through every screen and confirm a visible focus ring on each control, the Switch included.
- `rg -n "tailwind|cva\\(|cn\\(|sonner|@radix-ui" src` returns nothing outside `src/components/arc/`.
- macOS and Windows manual QA from `docs/development/QA.md`: window chrome, menus and the shortcut recorder.

## Risks

- **Resizable panels.** Arc's version persists nothing itself, and its keyboard resize and drag-to-collapse need checking against the current `PanelResizeHandle`. If they fall short, keep the current handle logic and style it with Arc tokens. That is the one place "Arc only" may not hold.
- **Owning the copies.** Registry updates won't arrive automatically, and `scripts/arc-patches.mjs` re-applies the patches and fails a test when one stops matching.
- **Contrast.** Arc's `--text-muted` (`oklch(59% 0 0)` on white) and `--border` (`oklch(93.5% 0 0)`) look low for small text and for input borders. A colours and accessibility review couldn't run, because `better-accessibility` and `better-colors` aren't installed. Measure both in the review fixture before phase 3.
- **Size.** Arc items are larger than the current wrappers: the command palette alone is 17 KB of TSX. Check the bundle size after phase 2, now that React Compiler is in the build.

## Decisions for Gabriel

1. **Free items only** (recommended; required for a public MIT template), or buy Pro for your own apps and keep it out of this repo.
2. **Fonts:** system UI font (recommended for a native desktop feel and zero weight), or bundled Inter/Geist (Arc's own look, about 300 KB).
3. **Density:** desktop-dense overrides (recommended), or Arc's default sizes, which read like a touch-first web app.
4. **Strictness where Arc has a gap** (Sidebar, the resize handle if it falls short): compose them from Arc parts and tokens (recommended), or allow a small in-house component styled with Arc tokens.

## Review this plan is based on

A `better-interface` review on 2026-11-29 covered the current `src/` interface and the downloaded Arc sources (foundation, dialog, dropdown-menu, context-menu, command-palette, toast-stack, switch, select, tabs, input, button, resizable-panels, shortcut-recorder).

| Domain                                  | Status                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------- |
| Layout, writing, typography, UI, motion | Reviewed: findings above                                                  |
| Accessibility, colours                  | Not reviewed: `better-accessibility` and `better-colors` aren't installed |

Not verified: nothing was rendered, so every visual claim comes from declared values. Arc's motion tokens (`arc-motion-tokens`) were not downloaded, so their spring values are unchecked.
