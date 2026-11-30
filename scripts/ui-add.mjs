// Copy free Arc UI items (https://uiarc.dev) into src/components/arc/.
// Usage: pnpm run ui:add <name>... [shadcn flags, such as --overwrite]
// After each install it re-applies the template's edits to Arc files, listed in scripts/arc-patches.mjs.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

import { applyPatches } from "./arc-patches.mjs";
import { isMain } from "./project.mjs";

const SHADCN = "shadcn@4.23.1";
const REGISTRY = "https://uiarc.dev/r";
const root = resolve(import.meta.dirname, "..");

export async function freeItemError(name, fetchItem = fetch) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) return `"${name}" is not an Arc item name.`;
  const response = await fetchItem(`${REGISTRY}/${name}.json`);
  if (!response.ok) return `Arc has no item "${name}" (HTTP ${response.status}).`;
  // A Pro item answers with the site's HTML page rather than registry JSON.
  const item = await response.json().catch(() => null);
  // Pro source is licensed per seat and must never be committed to this MIT template.
  if (item?.meta?.tier !== "free") return `"${name}" is not a free Arc item, so it can't be added to this template.`;
  return null;
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function main(argv) {
  const names = argv.filter((arg) => !arg.startsWith("-"));
  const flags = argv.filter((arg) => arg.startsWith("-"));
  if (names.length === 0) {
    console.error("Usage: pnpm run ui:add <name>... (names from https://uiarc.dev/components)");
    process.exit(1);
  }
  const errors = (await Promise.all(names.map((name) => freeItemError(name)))).filter(Boolean);
  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  run("pnpm", ["dlx", SHADCN, "add", ...names.map((name) => `@uiarc/${name}`), "--yes", ...flags]);
  run("pnpm", ["exec", "oxlint", "--fix", "src/components/arc"]);
  run("pnpm", ["exec", "oxfmt", "src/components/arc"]);
  const patchErrors = applyPatches(root);
  run("pnpm", ["exec", "oxfmt", "src/components/arc"]);
  for (const error of patchErrors) console.error(error);
  if (patchErrors.length > 0) process.exit(1);
}

if (isMain(import.meta.url)) await main(process.argv.slice(2));
