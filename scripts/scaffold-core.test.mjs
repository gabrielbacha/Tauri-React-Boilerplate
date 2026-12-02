import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";

import { cargoPackageName, ROOT } from "./project.mjs";
import { addDependency, addWorkspaceMembers, scaffoldCore } from "./scaffold-core.mjs";

let root;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "scaffold-core-test-"));
  mkdirSync(join(root, "src-tauri/src"), { recursive: true });
  for (const file of ["package.json", "src-tauri/Cargo.toml", "src-tauri/src/lib.rs"])
    cpSync(join(ROOT, file), join(root, file));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (file) => readFileSync(join(root, file), "utf8");

test("creates a Tauri-free core crate and wires it into the workspace", () => {
  const name = cargoPackageName(read("src-tauri/Cargo.toml"));
  const result = scaffoldCore(root);
  const cargo = read("src-tauri/Cargo.toml");
  assert.match(cargo, new RegExp(`^members = \\["crates/${name}-core"\\]$`, "m"));
  assert.match(
    cargo,
    new RegExp(`^${name}-core = \\{ path = "crates/${name}-core", features = \\["specta"\\] \\}$`, "m"),
  );
  assert.match(read("src-tauri/src/lib.rs"), new RegExp(`^pub use ${result.coreLib};$`, "m"));
  const crate = read(`src-tauri/crates/${name}-core/Cargo.toml`);
  assert.doesNotMatch(crate.split("[dependencies]")[1], /^tauri/m);
  assert.match(crate, /^\[lints\]\nworkspace = true$/m);
  assert.match(crate, /^specta = \["dep:specta"\]$/m);
  assert.match(crate, /^test-support = \[\]$/m);
  // The core crate uses the exact specta version the bridge does.
  const specta = /^specta = \{ version = "([^"]+)"/m.exec(cargo)[1];
  assert.match(crate, new RegExp(`version = "${specta.replaceAll(".", "\\.")}"`));
  assert.match(read(`src-tauri/crates/${name}-core/src/lib.rs`), /#\[test\]/);
  assert.equal(existsSync(join(root, `src-tauri/crates/${name}-cli`)), false);
});

test("--cli adds a clap binary on the same core", () => {
  const name = cargoPackageName(read("src-tauri/Cargo.toml"));
  const result = scaffoldCore(root, { cli: true });
  assert.match(read("src-tauri/Cargo.toml"), new RegExp(`members = \\["crates/${name}-cli", "crates/${name}-core"\\]`));
  assert.match(
    read(`src-tauri/crates/${name}-cli/Cargo.toml`),
    new RegExp(`${name}-core = \\{ path = "../${name}-core" \\}`),
  );
  assert.match(read(`src-tauri/crates/${name}-cli/src/main.rs`), new RegExp(`${result.coreLib}::build_info\\(\\)`));
});

test("never replaces an existing crate and undoes a failed run", () => {
  const name = cargoPackageName(read("src-tauri/Cargo.toml"));
  const cargo = read("src-tauri/Cargo.toml");
  const lib = read("src-tauri/src/lib.rs");
  mkdirSync(join(root, `src-tauri/crates/${name}-cli`), { recursive: true });
  assert.throws(() => scaffoldCore(root, { cli: true }), /already exists/);
  assert.equal(existsSync(join(root, `src-tauri/crates/${name}-core`)), false);
  assert.equal(read("src-tauri/Cargo.toml"), cargo);
  assert.equal(read("src-tauri/src/lib.rs"), lib);
});

test("edits Cargo tables without disturbing other lines", () => {
  assert.equal(addWorkspaceMembers('members = ["b"]\n', ["a", "b"]), 'members = ["a", "b"]\n');
  assert.throws(() => addWorkspaceMembers("[workspace]\n", ["a"]), /members/);
  const source = '[dependencies]\nalpha = "1"\nzeta = "1"\n\n[dev-dependencies]\n';
  assert.equal(
    addDependency(source, 'mid = "1"'),
    '[dependencies]\nalpha = "1"\nmid = "1"\nzeta = "1"\n\n[dev-dependencies]\n',
  );
  assert.throws(() => addDependency(source, 'alpha = "2"'), /already depends/);
});
