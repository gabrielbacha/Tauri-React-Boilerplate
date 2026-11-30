// Every change this template makes to copied Arc UI files, as edits that `pnpm run ui:add` re-applies after each install.
// Prefer a token in src/styles/arc-overrides.css: tokens survive an update. Add a patch here only when no token reaches
// the behaviour. `pnpm test` fails when a patch is missing from the copied files or no longer matches the Arc source.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

import { isMain, ROOT } from "./project.mjs";

export const ARC_DIRECTORY = "src/components/arc";

const MOTION_IMPORT = /import \{([^}]*)\} from "motion\/react";/g;
const BARE_HOOK = /(?<!\bas)(^|[\s,])useReducedMotion(?=\s*(,|$))/;
const FULL_MOTION = /(^|[\s,])motion(?=\s*(,|$))/;
const FULL_MOTION_USE = /\bmotion\.(?=[a-z])/g;
const ROW_HEIGHT = "var(--control-height-md)";

/** Each patch names one file, or `files` to match several, and edits it with either find/replace or transform/applied. */
export const PATCHES = [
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
    why: "Components use Motion's slim `m` instead of `motion`, so the animation features load after startup through the LazyMotion in InterfacePreferences. LazyMotion is strict: a `motion.*` component throws.",
    files: (path) => path.endsWith(".tsx"),
    transform: (source) =>
      source
        .replace(MOTION_IMPORT, (statement, names) =>
          FULL_MOTION.test(names) ? statement.replace(names, names.replace(FULL_MOTION, "$1m")) : statement,
        )
        .replace(FULL_MOTION_USE, "m."),
    applied: (source) =>
      [...source.matchAll(MOTION_IMPORT)].every(([, names]) => !FULL_MOTION.test(names)) &&
      source.search(FULL_MOTION_USE) === -1,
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
  ...[
    ["dropdown-menu/dropdown-menu.module.css", "36px"],
    ["context-menu/context-menu.module.css", "34px"],
    ["select/select.module.css", "36px"],
  ].map(([file, height]) => ({
    why: "Desktop density: menu and list rows use the control height token instead of a touch-sized row.",
    file,
    find: `  min-height: ${height};\n`,
    replace: `  min-height: ${ROW_HEIGHT};\n`,
  })),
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
