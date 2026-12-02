// Add a Tauri-free core crate to the Rust workspace, and optionally a command-line binary that uses it.
//   pnpm run scaffold:core [-- --cli]
// Logic in the core crate builds and tests without compiling Tauri: `cargo test -p <package>-core`.
import fs from "node:fs";
import { join } from "node:path";

import { ROOT, cargoPackageName, isMain } from "./project.mjs";

/** The `key = value` line of the app's `[package]` table, reused so every crate builds with the same toolchain. */
function packageValue(cargo, key) {
  const value = new RegExp(`^${key}\\s*=\\s*(.+)$`, "m").exec(cargo)?.[1];
  if (!value) throw new Error(`src-tauri/Cargo.toml has no ${key}.`);
  return value.trim();
}

/** The app's own dependency line, so the core crate uses the exact specta version the bridge does. */
function dependencyVersion(cargo, name) {
  const version = new RegExp(`^${name}\\s*=\\s*(?:"([^"]+)"|\\{[^}]*version\\s*=\\s*"([^"]+)")`, "m").exec(cargo);
  if (!version) throw new Error(`src-tauri/Cargo.toml has no ${name} dependency.`);
  return version[1] ?? version[2];
}

/** Add `members` entries to the `[workspace]` table, which must hold them on one line. */
export function addWorkspaceMembers(cargo, members) {
  const pattern = /^members[ \t]*=[ \t]*\[(.*)\][ \t]*$/m;
  const match = pattern.exec(cargo);
  if (!match) throw new Error("src-tauri/Cargo.toml needs a one-line `members = [...]` in its [workspace] table.");
  const current = [...match[1].matchAll(/"([^"]+)"/g)].map((entry) => entry[1]);
  const next = [...new Set([...current, ...members])].toSorted();
  return cargo.replace(pattern, `members = [${next.map((member) => JSON.stringify(member)).join(", ")}]`);
}

/** Insert a dependency line into the app's `[dependencies]` table, in alphabetical order. */
export function addDependency(cargo, line) {
  const lines = cargo.split("\n");
  const start = lines.findIndex((text) => text.trim() === "[dependencies]");
  if (start === -1) throw new Error("src-tauri/Cargo.toml has no [dependencies] table.");
  const name = line.split("=")[0].trim();
  let index = start + 1;
  while (index < lines.length && lines[index].trim() !== "" && !lines[index].startsWith("[")) {
    if (lines[index].split("=")[0].trim() === name) throw new Error(`The app already depends on ${name}.`);
    if (lines[index].split("=")[0].trim() > name) break;
    index += 1;
  }
  lines.splice(index, 0, line);
  return lines.join("\n");
}

function coreFiles({ core, product, edition, rustVersion, specta }) {
  return {
    "Cargo.toml": `[package]
name = "${core}"
version = "0.1.0"
edition = ${edition}
rust-version = ${rustVersion}
publish = false

[features]
# Derives specta types so the app can send core values across the typed bridge.
specta = ["dep:specta"]
# Fixtures other crates can use in their tests: \`${core} = { path = "...", features = ["test-support"] }\` under [dev-dependencies].
test-support = []

[dependencies]
serde = { version = "1", features = ["derive"] }
specta = { version = "${specta}", features = ["derive"], optional = true }

[lints]
workspace = true
`,
    "src/lib.rs": `//! ${product} logic with no Tauri dependency, so it builds and tests in seconds: \`cargo test -p ${core}\`.
//! The app depends on it with the \`specta\` feature; commands in \`src-tauri/src\` stay thin wrappers over it.

use serde::Serialize;

/// The name and version of this crate. Replace it with the product's own types.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "specta", derive(specta::Type))]
#[serde(rename_all = "camelCase")]
pub struct BuildInfo {
    pub name: String,
    pub version: String,
}

pub fn build_info() -> BuildInfo {
    BuildInfo { name: env!("CARGO_PKG_NAME").to_owned(), version: env!("CARGO_PKG_VERSION").to_owned() }
}

/// Fixtures for tests in other crates. Compiled only with the \`test-support\` feature.
#[cfg(feature = "test-support")]
pub mod test_support {
    use super::BuildInfo;

    pub fn sample_build_info() -> BuildInfo {
        BuildInfo { name: "sample".to_owned(), version: "0.0.0".to_owned() }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_this_crate() {
        let info = build_info();
        assert_eq!(info.name, "${core}");
        assert_ne!(info.version, "");
    }
}
`,
  };
}

function cliFiles({ cli, core, coreLib, product, edition, rustVersion }) {
  return {
    "Cargo.toml": `[package]
name = "${cli}"
version = "0.1.0"
edition = ${edition}
rust-version = ${rustVersion}
publish = false

[dependencies]
clap = { version = "4", features = ["derive"] }
${core} = { path = "../${core}" }
serde_json = "1"

[lints]
workspace = true
`,
    "src/main.rs": `//! Command line for ${product}, built on the same core crate as the app: \`cargo run -p ${cli} -- --json\`.

use std::process::ExitCode;

use clap::Parser;

#[derive(Parser)]
#[command(version, about = "${product.replaceAll('"', '\\"')} on the command line")]
struct Cli {
    /// Print machine-readable JSON.
    #[arg(long)]
    json: bool,
}

fn main() -> ExitCode {
    let cli = Cli::parse();
    let info = ${coreLib}::build_info();
    if cli.json {
        match serde_json::to_string(&info) {
            Ok(text) => println!("{text}"),
            Err(error) => {
                eprintln!("Unable to write JSON: {error}");
                return ExitCode::FAILURE;
            }
        }
    } else {
        println!("{} {}", info.name, info.version);
    }
    ExitCode::SUCCESS
}
`,
  };
}

/** Re-export the core crate from the app library, after its `pub mod` lines, so commands reach it as `crate::<core>`. */
export function addReexport(lib, coreLib) {
  const lines = lib.split("\n");
  const last = lines.findLastIndex((line) => /^pub mod \w+;$/.test(line));
  if (last === -1) throw new Error("src-tauri/src/lib.rs has no `pub mod` lines.");
  lines.splice(
    last + 1,
    0,
    "",
    "/// Product logic with no Tauri dependency (`src-tauri/crates`).",
    `pub use ${coreLib};`,
  );
  return lines.join("\n");
}

/** Create the crates under `src-tauri/crates` and wire them into the workspace. Changes nothing when a step fails. */
export function scaffoldCore(root, { cli = false } = {}) {
  const cargoFile = join(root, "src-tauri/Cargo.toml");
  const cargo = fs.readFileSync(cargoFile, "utf8");
  const libFile = join(root, "src-tauri/src/lib.rs");
  const lib = fs.readFileSync(libFile, "utf8");
  const pkg = JSON.parse(fs.readFileSync(join(root, "package.json"), "utf8"));
  const name = cargoPackageName(cargo);
  const context = {
    core: `${name}-core`,
    cli: `${name}-cli`,
    coreLib: `${name.replaceAll("-", "_")}_core`,
    product: pkg.productName ?? name,
    edition: packageValue(cargo, "edition"),
    rustVersion: packageValue(cargo, "rust-version"),
    specta: dependencyVersion(cargo, "specta"),
  };
  const crates = [[context.core, coreFiles(context)]];
  if (cli) crates.push([context.cli, cliFiles(context)]);

  let next = addWorkspaceMembers(
    cargo,
    crates.map(([crate]) => `crates/${crate}`),
  );
  next = addDependency(next, `${context.core} = { path = "crates/${context.core}", features = ["specta"] }`);
  const nextLib = addReexport(lib, context.coreLib);

  const cratesDirectory = join(root, "src-tauri/crates");
  const created = [];
  try {
    fs.mkdirSync(cratesDirectory, { recursive: true });
    for (const [crate, files] of crates) {
      const directory = join(cratesDirectory, crate);
      fs.mkdirSync(directory); // Exclusive: never replace or merge an existing crate.
      created.push(directory);
      fs.mkdirSync(join(directory, "src"));
      for (const [file, source] of Object.entries(files))
        fs.writeFileSync(join(directory, file), source, { flag: "wx" });
    }
    fs.writeFileSync(cargoFile, next);
    fs.writeFileSync(libFile, nextLib);
  } catch (error) {
    const failures = [error];
    for (const directory of created)
      try {
        fs.rmSync(directory, { recursive: true, force: true });
      } catch (failure) {
        failures.push(failure);
      }
    for (const [file, source] of [
      [cargoFile, cargo],
      [libFile, lib],
    ])
      try {
        fs.writeFileSync(file, source);
      } catch (failure) {
        failures.push(failure);
      }
    if (error.code === "EEXIST")
      failures[0] = new Error(`${error.path} already exists. Remove it or keep the existing crate.`, { cause: error });
    if (failures.length > 1)
      throw new AggregateError(failures, "Core crate creation and rollback failed.", { cause: error });
    throw failures[0];
  }
  return { ...context, directories: created };
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const unknown = args.filter((arg) => arg !== "--cli");
  if (unknown.length > 0) throw new Error("Usage: pnpm run scaffold:core [-- --cli]");
  const result = scaffoldCore(ROOT, { cli: args.includes("--cli") });
  console.log(`Created ${result.directories.join(" and ")}.`);
  console.log(
    `Run pnpm run test:rust once to add the new crates to Cargo.lock, then move logic into ${result.core} and call it as crate::${result.coreLib} from the app.`,
  );
  if (args.includes("--cli"))
    console.log(`Try the CLI: cargo run --manifest-path src-tauri/Cargo.toml -p ${result.cli} -- --json`);
}
