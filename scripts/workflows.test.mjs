import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { parse } from "yaml";

import { WINDOWS_SIGNING } from "./make.mjs";

const workflow = (name) => parse(readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), "utf8"));
const commands = (job) => new Set(job.steps.map((step) => step.run ?? ""));

test("CI requires manual dispatch; only version tags trigger releases", () => {
  assert.deepEqual(Object.keys(workflow("ci.yml").on), ["workflow_dispatch"]);
  const release = workflow("release.yml");
  assert.deepEqual(Object.keys(release.on), ["push"]);
  assert.deepEqual(Object.keys(release.on.push), ["tags"]);
});

test("releases run every quality gate before building and publishing", () => {
  const release = workflow("release.yml");
  const quality = commands(release.jobs.quality);
  for (const command of [
    "pnpm run check",
    "node scripts/verify-config.mjs --strict",
    "dbus-run-session -- xvfb-run -a pnpm run smoke",
    "dbus-run-session -- xvfb-run -a pnpm run test:e2e",
  ])
    assert.ok(quality.has(command), command);
  assert.equal(release.jobs.build.needs, "quality");
  assert.equal(release.jobs.publish.needs, "build");
  assert.ok(
    commands(release.jobs.publish).has(
      "node scripts/assemble-release.mjs release-input release --require-mac-architectures",
    ),
  );
});

test("releases publish to package.json's publish repository, with RELEASES_TOKEN when it is another one", () => {
  const step = workflow("release.yml").jobs.publish.steps.find((entry) => entry.name === "Publish GitHub release");
  assert.equal(step.env.RELEASES_TOKEN, "${{ secrets.RELEASES_TOKEN }}");
  assert.match(step.run, /require\("\.\/package\.json"\)\.publish/);
  assert.match(step.run, /GH_TOKEN="\$WORKFLOW_TOKEN" gh release create .*--verify-tag/s);
  assert.match(step.run, /GH_TOKEN="\$RELEASES_TOKEN" gh release create .*--repo "\$target"/s);
  assert.match(step.run, /::error::/);
});

test("release builds cover both Mac architectures, Windows, and Linux", () => {
  const targets = workflow("release.yml").jobs.build.strategy.matrix.include.map((entry) => entry.target);
  assert.deepEqual(targets.toSorted(), [
    "aarch64-apple-darwin",
    "x86_64-apple-darwin",
    "x86_64-pc-windows-msvc",
    "x86_64-unknown-linux-gnu",
  ]);
});

test("Windows release builds can sign with Azure Artifact Signing", () => {
  const job = workflow("release.yml").jobs.build;
  for (const name of WINDOWS_SIGNING) assert.ok(job.env[name], `release build env lacks ${name}`);
  const install = job.steps.find((step) => step.name === "Install the Windows signing tool");
  assert.equal(install?.if, "runner.os == 'Windows' && env.AZURE_CLIENT_ID != ''");
  assert.equal(install?.run, "cargo install artifact-signing-cli --locked");
});

test("every job supplies pnpm's supported major version", () => {
  for (const name of ["ci.yml", "release.yml"]) {
    for (const [jobName, job] of Object.entries(workflow(name).jobs)) {
      const setup = job.steps.find((step) => step.uses === "pnpm/action-setup@v4");
      assert.equal(setup?.with?.version, 12, `${name}: ${jobName}`);
    }
  }
});

/** The two runner lists of a matrix written as `fromJSON(inputs.all_platforms && '[…]' || '[…]')`. */
function platformMatrix(expression) {
  const match = /^\$\{\{ fromJSON\(inputs\.all_platforms && '(\[[^']*\])' \|\| '(\[[^']*\])'\) \}\}$/.exec(expression);
  assert.ok(match, `not an all_platforms matrix: ${expression}`);
  return { all: JSON.parse(match[1]), default: JSON.parse(match[2]) };
}

test("template acceptance stays opt in, on Linux unless all_platforms is ticked", () => {
  const ci = workflow("ci.yml");
  assert.equal(ci.on.workflow_dispatch.inputs.all_platforms.default, false);
  const job = ci.jobs.template;
  assert.equal(job.if, "inputs.template");
  assert.deepEqual(platformMatrix(job.strategy.matrix.os), {
    all: ["ubuntu-22.04", "macos-latest", "windows-latest"],
    default: ["ubuntu-22.04"],
  });
  assert.ok(commands(job).has("dbus-run-session -- xvfb-run -a pnpm run test:template"));
  assert.ok(commands(job).has("pnpm run test:template"));
  assert.ok(
    job.steps.some((step) => step.name === "Install matching Edge WebDriver" && step.if === "runner.os == 'Windows'"),
  );
});

test("every job has a timeout and every workflow a concurrency group", () => {
  for (const name of ["ci.yml", "release.yml"]) {
    const file = workflow(name);
    assert.ok(file.concurrency?.group, `${name} has no concurrency group`);
    for (const [id, job] of Object.entries(file.jobs))
      assert.ok(Number.isInteger(job["timeout-minutes"]), `${name} job ${id} has no timeout-minutes`);
  }
});
