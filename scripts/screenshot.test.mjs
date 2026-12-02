import assert from "node:assert/strict";
import { test } from "node:test";

import { parseOptions, selectPages } from "./screenshot.mjs";

const PAGES = [
  { name: "overview", href: "/" },
  { name: "settings-general", href: "/settings?section=general" },
  { name: "settings-advanced", href: "/settings?section=advanced" },
  { name: "demo-overview", href: "/demo/overview" },
];

test("defaults to WebKit, light, at two widths", () => {
  assert.deepEqual(parseOptions([]), {
    pages: [],
    widths: [1024, 1440],
    themes: ["light"],
    full: false,
    browser: "webkit",
  });
  assert.deepEqual(parseOptions(["--", "--width", "800", "--theme", "light,dark", "--full", "--page", "demo"]), {
    pages: ["demo"],
    widths: [800],
    themes: ["light", "dark"],
    full: true,
    browser: "webkit",
  });
});

test("rejects options it cannot honour", () => {
  assert.throws(() => parseOptions(["--width", "wide"]), /--width/);
  assert.throws(() => parseOptions(["--width", "100"]), /--width/);
  assert.throws(() => parseOptions(["--theme", "sepia"]), /--theme/);
  assert.throws(() => parseOptions(["--browser", "firefox"]), /--browser/);
  assert.throws(() => parseOptions(["--unknown"]));
});

test("selects pages by name, path or prefix, in page order", () => {
  assert.deepEqual(selectPages(PAGES, []), PAGES);
  assert.deepEqual(
    selectPages(PAGES, ["settings"]).map((page) => page.name),
    ["settings-general", "settings-advanced"],
  );
  assert.deepEqual(
    selectPages(PAGES, ["/demo/overview", "overview"]).map((page) => page.name),
    ["overview", "demo-overview"],
  );
  assert.throws(() => selectPages(PAGES, ["billing"]), /No page matches "billing"\. Pages: overview/);
});
