// Build installers for this computer's platform into dist/release-input/<platform>-<arch>/.
//   pnpm run make [-- --mac|--win|--linux] [--target <rust-triple>] [--dist]
// `--dist` uses the slow, size-optimized `dist` Cargo profile; without it, the fast `release` profile.
// With TAURI_SIGNING_PRIVATE_KEY and an updater public key, updater archives and signatures are included.
// On Windows, the WINDOWS_SIGNING variables sign every executable and installer with Azure Artifact Signing.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { collectBundles } from "./collect-bundles.mjs";
import { ROOT, cargoPackageName, isMain, paths, readJson, run, targetDirectory } from "./project.mjs";
import { releaseArch } from "./release-artifacts.mjs";

const PLATFORMS = {
  darwin: { flag: "--mac", name: "mac", bundles: "app,dmg" },
  win32: { flag: "--win", name: "win", bundles: "nsis" },
  linux: { flag: "--linux", name: "linux", bundles: "appimage,deb" },
};

/** Azure Artifact Signing: an App Registration that may sign, and the account and certificate profile to use. */
export const WINDOWS_SIGNING = [
  "AZURE_CLIENT_ID",
  "AZURE_CLIENT_SECRET",
  "AZURE_TENANT_ID",
  "ARTIFACT_SIGNING_ENDPOINT",
  "ARTIFACT_SIGNING_ACCOUNT",
  "ARTIFACT_SIGNING_PROFILE",
];

/** The `bundle.windows.signCommand` for artifact-signing-cli, or null when Windows signing is not configured. */
export function windowsSignCommand(env, productName) {
  const missing = WINDOWS_SIGNING.filter((name) => !env[name]?.trim());
  if (missing.length === WINDOWS_SIGNING.length) return null;
  if (missing.length) throw new Error(`Windows signing is partly configured. Set ${missing.join(", ")} too.`);
  return {
    cmd: "artifact-signing-cli",
    args: [
      "-e",
      env.ARTIFACT_SIGNING_ENDPOINT,
      "-a",
      env.ARTIFACT_SIGNING_ACCOUNT,
      "-c",
      env.ARTIFACT_SIGNING_PROFILE,
      // The name Windows shows in the UAC prompt.
      "-d",
      productName,
      "%1",
    ],
  };
}

export function makeOptions(
  argv,
  { platform = process.platform, arch = process.arch, env = process.env, pubkey = "", productName = "" } = {},
) {
  const host = PLATFORMS[platform];
  if (!host) throw new Error(`Unsupported build platform: ${platform}`);
  const requested = Object.values(PLATFORMS).find((candidate) => argv.includes(candidate.flag));
  if (requested && requested !== host)
    throw new Error(`${requested.flag} builds need a ${requested.name} computer or CI runner.`);
  const targetIndex = argv.indexOf("--target");
  const target = targetIndex === -1 ? undefined : argv[targetIndex + 1];
  if (targetIndex !== -1 && !target) throw new Error("--target requires a Rust target triple.");
  const signed = Boolean(env.TAURI_SIGNING_PRIVATE_KEY) && Boolean(pubkey.trim());
  const profile = argv.includes("--dist") ? "dist" : "release";
  const args = ["tauri", "build", "--bundles", host.bundles];
  if (target) args.push("--target", target);
  const signCommand = host.name === "win" ? windowsSignCommand(env, productName) : null;
  const bundle = {
    ...(signed ? { createUpdaterArtifacts: true } : {}),
    ...(signCommand ? { windows: { signCommand } } : {}),
  };
  if (Object.keys(bundle).length) args.push("--config", JSON.stringify({ bundle }));
  if (profile !== "release") args.push("--", "--profile", profile);
  return { host, target, signed, codeSigned: Boolean(signCommand), profile, arch: releaseArch(target ?? arch), args };
}

function main() {
  const files = paths(ROOT);
  const pkg = readJson(files.packageJson);
  const tauri = readJson(files.tauriConfig);
  const options = makeOptions(process.argv.slice(2), {
    pubkey: tauri.plugins.updater.pubkey ?? "",
    productName: pkg.productName,
  });
  if (!options.signed)
    console.warn("Unsigned build: installers only. Updater archives need TAURI_SIGNING_PRIVATE_KEY.");
  if (options.host.name === "win" && !options.codeSigned)
    console.warn(
      "Windows code signing is off, so SmartScreen will warn users. Set the Azure Artifact Signing variables.",
    );
  run("pnpm", options.args);
  run(process.execPath, [
    "scripts/verify-package.mjs",
    "--profile",
    options.profile,
    ...(options.target ? ["--target", options.target] : []),
  ]);
  const releaseDirectory = join(targetDirectory(), ...(options.target ? [options.target] : []), options.profile);
  const slug = cargoPackageName(readFileSync(files.cargoToml, "utf8"));
  const output = join(ROOT, "dist/release-input", `${options.host.name}-${options.arch}`);
  const collected = collectBundles(
    join(releaseDirectory, "bundle"),
    output,
    { slug, version: pkg.version, arch: options.arch },
    {
      signed: options.signed,
    },
  );
  console.log(`Collected ${collected.length} files in ${output}.`);
}

if (isMain(import.meta.url)) main();
