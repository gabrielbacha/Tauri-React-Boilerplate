// Every change this template makes to copied Arc UI files, as edits that `pnpm run ui:add` re-applies after each install.
// Prefer a token in src/styles/arc-overrides.css: tokens survive an update. Add a patch here only when no token reaches
// the behaviour. `pnpm test` fails when a patch is missing from the copied files or no longer matches the Arc source.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

import { isMain, ROOT } from "./project.mjs";

export const ARC_DIRECTORY = "src/components/arc";

const MOTION_IMPORT = /import \{([^}]*)\} from "motion\/react";/g;
const BARE_HOOK = /(?<!\bas)(^|[\s,])useReducedMotion(?=\s*(,|$))/;
// `motion` imported on its own, not `m as motion`.
const FULL_MOTION = /(^|[\s,])(?<!\bas\s)motion(?=\s*(,|$))/;
const DELAYED_SPINNER =
  "A button shows its spinner only when the action outlasts a short delay, so quick IPC calls never flash a spinner and hide the label. Input and aria-busy still follow `loading` at once.";

/** A patch whose replacement keeps the text it looks for, such as an added line: applied once its replacement is present. */
const addition = (file, why, find, replace) => ({
  why,
  file,
  transform: (source) => (source.includes(replace) ? source : source.replace(find, replace)),
  applied: (source) => source.includes(replace),
});

/** Each patch names one file, or `files` to match several, and edits it with either find/replace or transform/applied. */
export const PATCHES = [
  {
    why: "The sorted column's tint followed the table's width through React state, so any width change (the details panel opening, a window resize) re-rendered every row on each frame. The observer now moves the tint element itself.",
    file: "sortable-data-table/sortable-data-table.tsx",
    find: "  const [band, setBand] = useState<{ left: number; width: number } | null>(null);\n",
    replace: "  const bandRef = useRef<HTMLSpanElement>(null);\n",
  },
  {
    why: "The sorted column's tint is placed by its resize observer, without a render.",
    file: "sortable-data-table/sortable-data-table.tsx",
    find: "      setBand((current) =>\n        !cell\n          ? null\n          : current?.left === cell.offsetLeft && current.width === cell.offsetWidth\n            ? current\n            : { left: cell.offsetLeft, width: cell.offsetWidth },\n      );\n",
    replace:
      "      const node = bandRef.current;\n      if (!node) return;\n      node.hidden = !cell;\n      if (cell) {\n        node.style.left = `${cell.offsetLeft}px`;\n        node.style.width = `${cell.offsetWidth}px`;\n      }\n",
  },
  {
    why: "The sorted column's tint is always in the DOM, hidden until its observer places it.",
    file: "sortable-data-table/sortable-data-table.tsx",
    find: '        {band ? (\n          <span className={styles.band} style={{ left: band.left, width: band.width }} aria-hidden="true" />\n        ) : null}\n',
    replace: '        <span ref={bandRef} className={styles.band} hidden aria-hidden="true" />\n',
  },
  {
    why: "Motion's plain hook reads only the operating system. The config-aware hook also follows the in-app Motion setting, which InterfacePreferences passes to MotionConfig.",
    files: (path) => path.endsWith(".tsx"),
    transform: (source) =>
      source.replace(MOTION_IMPORT, (statement, names) =>
        BARE_HOOK.test(names)
          ? statement.replace(names, names.replace(BARE_HOOK, "$1useReducedMotionConfig as useReducedMotion"))
          : statement,
      ),
    applied: (source) => [...source.matchAll(MOTION_IMPORT)].every(([, names]) => !BARE_HOOK.test(names)),
  },
  {
    why: "Components use Motion's slim `m` instead of `motion`, so the animation features load after startup through the LazyMotion in InterfacePreferences. LazyMotion is strict: a `motion.*` component throws. The import is `m as motion`, so `motion.div` stays as Arc wrote it and a local variable named `m` cannot shadow it.",
    files: (path) => path.endsWith(".tsx"),
    transform: (source) =>
      source.replace(MOTION_IMPORT, (statement, names) =>
        FULL_MOTION.test(names) ? statement.replace(names, names.replace(FULL_MOTION, "$1m as motion")) : statement,
      ),
    applied: (source) => [...source.matchAll(MOTION_IMPORT)].every(([, names]) => !FULL_MOTION.test(names)),
  },
  {
    why: "The switch removed its keyboard focus outline and drew nothing instead. Without the rule the foundation's outline shows.",
    file: "switch/switch.module.css",
    find: ".switch:focus-visible {\n  outline: none;\n}\n",
    replace: "",
    absent: /\.switch:focus-visible\s*\{\s*outline:\s*(none|0)/,
  },
  {
    why: "Menus open many times a session, so they appear at once. The exit stays.",
    file: "dropdown-menu/dropdown-menu.module.css",
    find: /@starting-style \{\n {2}\.menu\[data-state="open"\] \{[^}]*\}\n {2}\.menu\[data-state="open"\] \.item \{[^}]*\}\n\}\n/,
    replace: "",
    absent: /@starting-style/,
  },
  {
    why: "Menus open many times a session, so rows appear at once instead of one after another.",
    file: "context-menu/context-menu.module.css",
    find: "  animation: context-item-in var(--duration-standard) var(--ease-enter) both;\n  animation-delay: calc(min(var(--i, 0), 4) * 35ms);\n",
    replace: "",
    absent: /animation: context-item-in/,
  },
  {
    why: "The context menu's scroll listener never cancels the scroll, so it is passive and cannot hold up scrolling.",
    file: "context-menu/context-menu.tsx",
    find: 'window.addEventListener("scroll", closeOnViewportChange, true);',
    replace: 'window.addEventListener("scroll", closeOnViewportChange, { capture: true, passive: true });',
  },
  {
    why: "The context menu's scroll listener never cancels the scroll, so it is passive and cannot hold up scrolling.",
    file: "context-menu/context-menu.tsx",
    find: 'window.removeEventListener("scroll", closeOnViewportChange, true);',
    replace: 'window.removeEventListener("scroll", closeOnViewportChange, { capture: true });',
  },
  {
    why: "Menus open many times a session, so the context menu appears at once. The exit stays.",
    file: "context-menu/context-menu.tsx",
    find: "initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}",
    replace: "initial={false}",
  },
  {
    why: "A dialog scales from 0.98 and leaves at 0.99: a calmer entrance for an app that opens dialogs often.",
    file: "dialog/dialog.tsx",
    find: "{ opacity: 0, y: 8, scale: 0.96 }",
    replace: "{ opacity: 0, y: 8, scale: 0.98 }",
  },
  {
    why: "A dialog scales from 0.98 and leaves at 0.99: a calmer entrance for an app that opens dialogs often.",
    file: "dialog/dialog.tsx",
    find: "{ opacity: 0, y: 4, scale: 0.98, transition: leave }",
    replace: "{ opacity: 0, y: 4, scale: 0.99, transition: leave }",
  },
  {
    why: "The CSS fallback of the dialog entrance matches the Motion one.",
    file: "dialog/dialog.module.css",
    find: "transform: translateY(8px) scale(0.96);",
    replace: "transform: translateY(8px) scale(0.98);",
  },
  {
    why: "The CSS fallback of the dialog exit matches the Motion one.",
    file: "dialog/dialog.module.css",
    find: "transform: translateY(4px) scale(0.98);",
    replace: "transform: translateY(4px) scale(0.99);",
  },
  addition(
    "button/button.tsx",
    DELAYED_SPINNER,
    'import { motionTokens } from "../lib/motion-tokens";\n',
    'import { useDelayedFlag } from "@/hooks/useDelayedFlag";\n\nimport { motionTokens } from "../lib/motion-tokens";\n',
  ),
  addition(
    "button/button.tsx",
    DELAYED_SPINNER,
    "  const reduceMotion = useReducedMotion() ?? false;\n  const buttonRef",
    "  const reduceMotion = useReducedMotion() ?? false;\n  const showLoading = useDelayedFlag(loading);\n  const buttonRef",
  ),
  {
    why: DELAYED_SPINNER,
    file: "button/button.tsx",
    find: "        {loading ? (\n",
    replace: "        {showLoading ? (\n",
  },
  {
    why: DELAYED_SPINNER,
    file: "button/button.tsx",
    find: /(?<!show)loading \? styles\.loadingLabel/,
    replace: "showLoading ? styles.loadingLabel",
  },
  {
    why: "Only menu, popover and dialog triggers count as layer anchors. A tooltip also passes data-state to its trigger, which turned off the press animation of every button with a hint.",
    file: "button/button.tsx",
    find: '    props.role === "combobox" ||\n    (props as Record<string, unknown>)["data-state"] !== undefined;\n',
    replace: '    props.role === "combobox" ||\n    props["aria-expanded"] !== undefined;\n',
  },
  {
    why: "Only menu, popover and dialog triggers count as layer anchors. A tooltip also passes data-state to its trigger, which turned off the press animation of every button with a hint.",
    file: "button/button.module.css",
    find: '.button:is([aria-haspopup]:not([aria-haspopup="false"]), [data-state], [role="combobox"])',
    replace: '.button:is([aria-haspopup]:not([aria-haspopup="false"]), [aria-expanded], [role="combobox"])',
  },
  addition(
    "button/button.module.css",
    "A pressed ghost button gets a deeper fill than its hover, so a click on a hovered icon button is visible.",
    ".danger:active:not(:disabled) {\n",
    ".ghost:active:not(:disabled) {\n  background: color-mix(in oklab, var(--surface-muted), var(--foreground) 7%);\n}\n.danger:active:not(:disabled) {\n",
  ),
  ...["input/input.module.css", "textarea/textarea.module.css"].map((file) => ({
    why: "Text fields draw the light --border edge, as the fields in Arc's demo do, instead of --border-strong.",
    file,
    find: "  border: 1px solid var(--border-strong);\n",
    replace: "  border: 1px solid var(--border);\n",
  })),
  ...[
    ["input/input.module.css", ".input"],
    ["textarea/textarea.module.css", ".control"],
  ].map(([file, field]) =>
    addition(
      file,
      "A field with an error keeps its red border on focus, so focus adds a second red line inside it: without it, focus on an invalid field changed nothing.",
      `${field}[aria-invalid="true"] {\n  border-color: var(--danger);\n}\n`,
      `${field}[aria-invalid="true"] {\n  border-color: var(--danger);\n}\n${field}[aria-invalid="true"]:focus-visible {\n  box-shadow: inset 0 0 0 1px var(--danger);\n}\n`,
    ),
  ),
  {
    why: "The chosen segment takes --control-selected where the theme sets one, so in dark mode it is lighter than the track and reads as raised, not pressed in.",
    file: "segmented-control/segmented-control.module.css",
    find: "  border-radius: inherit;\n  background: var(--surface);\n  box-shadow: var(--shadow-resting);\n",
    replace:
      "  border-radius: inherit;\n  background: var(--control-selected, var(--surface));\n  box-shadow: var(--shadow-resting);\n",
  },
  {
    why: "`Reorder` from motion/react is built on the full `motion` component, which the strict LazyMotion in InterfacePreferences rejects with a warning on every render. motion/react-m has the same `Reorder` built on `m`.",
    file: "reorderable-list/reorderable-list.tsx",
    find: '  AnimatePresence,\n  Reorder,\n  m,\n  useDragControls,\n  useMotionValue,\n  useReducedMotionConfig as useReducedMotion,\n  type Variants,\n} from "motion/react";\n',
    replace:
      '  AnimatePresence,\n  m,\n  useDragControls,\n  useMotionValue,\n  useReducedMotionConfig as useReducedMotion,\n  type Variants,\n} from "motion/react";\nimport { Reorder } from "motion/react-m";\n',
  },
];

function arcFiles(root) {
  const directory = join(root, ARC_DIRECTORY);
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(directory, join(entry.parentPath, entry.name)));
}

const targets = (patch, files) => (patch.files ? files.filter(patch.files) : files.filter((f) => f === patch.file));
const matches = (source, find) => (typeof find === "string" ? source.includes(find) : find.test(source));

function isApplied(patch, source) {
  if (patch.applied) return patch.applied(source);
  if (matches(source, patch.find)) return false;
  return patch.replace ? source.includes(patch.replace) : !patch.absent?.test(source);
}

/** Applies every patch whose file is installed, and returns one message per patch that no longer fits its file. */
export function applyPatches(root = ROOT) {
  const errors = [];
  for (const patch of PATCHES)
    for (const file of targets(patch, arcFiles(root))) {
      const path = join(root, ARC_DIRECTORY, file);
      const source = readFileSync(path, "utf8");
      const next = patch.transform ? patch.transform(source) : source.replace(patch.find, patch.replace);
      if (next !== source) writeFileSync(path, next);
      if (!isApplied(patch, next)) errors.push(`${file}: the patch no longer matches Arc's source. ${patch.why}`);
    }
  return errors;
}

/** Lists installed files that miss a patch, without changing anything. */
export function patchErrors(root = ROOT) {
  const errors = [];
  for (const patch of PATCHES)
    for (const file of targets(patch, arcFiles(root)))
      if (!isApplied(patch, readFileSync(join(root, ARC_DIRECTORY, file), "utf8")))
        errors.push(`${file} misses a patch: ${patch.why} Run node scripts/arc-patches.mjs.`);
  return errors;
}

if (isMain(import.meta.url)) {
  const errors = applyPatches();
  for (const error of errors) console.error(error);
  if (errors.length > 0) process.exit(1);
}
