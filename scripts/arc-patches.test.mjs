import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";

import { ARC_DIRECTORY, applyPatches, patchErrors } from "./arc-patches.mjs";

let root;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "arc-patches-"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const write = (file, content) => {
  mkdirSync(join(root, ARC_DIRECTORY, file, ".."), { recursive: true });
  writeFileSync(join(root, ARC_DIRECTORY, file), content);
};
const read = (file) => readFileSync(join(root, ARC_DIRECTORY, file), "utf8");

test("the copied Arc files carry every patch", () => {
  assert.deepEqual(patchErrors(), []);
});

test("applies patches once and leaves patched files alone", () => {
  write(
    "tooltip/tooltip.tsx",
    'import { motion, useReducedMotion } from "motion/react";\nconst m = sizes.sm;\nconst a = <motion.span />;\nconst b = motionTokens.ease;\n',
  );
  write(
    "switch/switch.module.css",
    ".switch:focus-visible {\n  outline: none;\n}\n.track {\n  width: 42px;\n  height: 24px;\n  padding: 3px;\n}\n.thumb {\n  width: 18px;\n  height: 18px;\n}\n",
  );
  assert.deepEqual(applyPatches(root), []);
  assert.equal(
    read("tooltip/tooltip.tsx"),
    'import { m as motion, useReducedMotionConfig as useReducedMotion } from "motion/react";\nconst m = sizes.sm;\nconst a = <motion.span />;\nconst b = motionTokens.ease;\n',
  );
  assert.equal(
    read("switch/switch.module.css"),
    ".track {\n  width: 42px;\n  height: 24px;\n  padding: 3px;\n}\n.thumb {\n  width: 18px;\n  height: 18px;\n}\n",
  );
  assert.deepEqual(applyPatches(root), []);
  assert.deepEqual(patchErrors(root), []);
});

test("reports a patch that no longer matches an updated Arc file", () => {
  write("switch/switch.module.css", ".switch:focus-visible { outline: 0 }\n");
  write("dialog/dialog.tsx", "initial={{ opacity: 0, y: 6, scale: 0.95 }}\n");
  const errors = applyPatches(root).join("\n");
  assert.match(errors, /switch\/switch.module.css/);
  assert.match(errors, /dialog\/dialog.tsx/);
});
