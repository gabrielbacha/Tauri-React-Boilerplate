/* eslint-disable no-await-in-loop -- One browser page visits each route in turn, and settling polls until requests stop. */
// Screenshots of every page of the interface, without opening the app.
//   pnpm run screenshot [-- --page settings --width 1024,1440 --theme light,dark --full --browser chromium]
// The real interface renders in Playwright WebKit (the engine Tauri uses on macOS and Linux) against the stand-in
// bridge in src/platform/desktop-preview.ts. Native parts (menus, title bar, dialogs) are not in the pictures.
import { mkdirSync } from "node:fs";
import { createServer as createNetServer } from "node:net";
import { join, relative } from "node:path";
import { parseArgs } from "node:util";

import { ROOT, isMain } from "./project.mjs";

const BROWSERS = ["webkit", "chromium"];
const THEMES = ["light", "dark"];
const HEIGHT = 900;

const list = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export function parseOptions(argv) {
  const { values } = parseArgs({
    args: argv.filter((arg) => arg !== "--"),
    options: {
      page: { type: "string", multiple: true, default: [] },
      width: { type: "string", default: "1024,1440" },
      theme: { type: "string", default: "light" },
      full: { type: "boolean", default: false },
      browser: { type: "string", default: "webkit" },
    },
    strict: true,
  });
  const widths = list(values.width).map(Number);
  if (widths.length === 0 || widths.some((width) => !Number.isInteger(width) || width < 320 || width > 3840))
    throw new Error("--width takes whole numbers from 320 to 3840, separated by commas.");
  const themes = list(values.theme);
  if (themes.length === 0 || themes.some((theme) => !THEMES.includes(theme)))
    throw new Error(`--theme takes ${THEMES.join(" and/or ")}.`);
  if (!BROWSERS.includes(values.browser)) throw new Error(`--browser takes ${BROWSERS.join(" or ")}.`);
  return { pages: values.page, widths, themes, full: values.full, browser: values.browser };
}

/** The pages `--page` names: an exact name or path, or a prefix such as `settings` for every settings section. */
export function selectPages(pages, wanted) {
  if (wanted.length === 0) return pages;
  const selected = new Set();
  for (const query of wanted) {
    const matches = pages.filter(
      (page) => page.name === query || page.href === query || page.name.startsWith(`${query}-`),
    );
    if (matches.length === 0)
      throw new Error(`No page matches "${query}". Pages: ${pages.map((page) => page.name).join(", ")}.`);
    for (const page of matches) selected.add(page);
  }
  return pages.filter((page) => selected.has(page));
}

async function freePort() {
  const server = createNetServer();
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

/** Wait until no request has been in flight for a moment, then for fonts and two frames, so lazy pages have drawn. */
async function settle(page, inflight) {
  const deadline = Date.now() + 15_000;
  let quietSince = Date.now();
  while (Date.now() < deadline) {
    if (inflight.size > 0) quietSince = Date.now();
    else if (Date.now() - quietSince >= 300) break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  await page.evaluate(
    () =>
      document.fonts.ready.then(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      ),
    null,
  );
}

async function launch(browserName) {
  const playwright = await import("playwright");
  try {
    return await playwright[browserName].launch();
  } catch (error) {
    if (/Executable doesn't exist|install/i.test(String(error?.message)))
      throw new Error(`Playwright ${browserName} is not installed. Run pnpm run screenshot:install first.`, {
        cause: error,
      });
    throw error;
  }
}

export async function takeScreenshots(options) {
  const { createServer } = await import("vite");
  const port = await freePort();
  const server = await createServer({
    root: ROOT,
    configFile: join(ROOT, "vite.config.ts"),
    logLevel: "warn",
    server: { port, strictPort: true, host: "127.0.0.1", hmr: false, warmup: { clientFiles: [] } },
  });
  await server.listen();
  const browser = await launch(options.browser).catch(async (error) => {
    await server.close();
    throw error;
  });
  const failures = [];
  const written = [];
  try {
    for (const theme of options.themes)
      for (const width of options.widths) {
        const context = await browser.newContext({
          viewport: { width, height: HEIGHT },
          colorScheme: theme,
          reducedMotion: "reduce",
          deviceScaleFactor: 2,
        });
        const page = await context.newPage();
        const inflight = new Set();
        page.on("request", (request) => inflight.add(request));
        page.on("requestfinished", (request) => inflight.delete(request));
        page.on("requestfailed", (request) => inflight.delete(request));
        let current = "startup";
        const fail = (message) => failures.push(`${theme} ${width}px ${current}: ${message}`);
        page.on("pageerror", (error) => fail(error.message));
        page.on("console", (message) => {
          if (message.type() === "error") fail(message.text());
        });
        await page.goto(`http://127.0.0.1:${port}/preview.html`);
        await page.waitForFunction(() => window.preview, null, { timeout: 30_000 });
        await page.evaluate(() => window.preview.ready, null);
        const pages = selectPages(await page.evaluate(() => window.preview.pages, null), options.pages);
        const folder = join(ROOT, "screenshots", `${theme}-${width}`);
        mkdirSync(folder, { recursive: true });
        for (const { name, href } of pages) {
          current = name;
          await page.evaluate((target) => window.preview.go(target), href);
          await settle(page, inflight);
          const file = join(folder, `${name}.png`);
          await page.screenshot({ path: file, fullPage: options.full, animations: "disabled" });
          written.push(file);
        }
        await context.close();
      }
  } finally {
    await browser.close();
    await server.close();
  }
  return { written, failures };
}

if (isMain(import.meta.url)) {
  const options = parseOptions(process.argv.slice(2));
  const { written, failures } = await takeScreenshots(options);
  console.log(`Wrote ${written.length} screenshots to ${relative(process.cwd(), join(ROOT, "screenshots")) || "."}/.`);
  if (failures.length > 0) {
    console.error(`Errors while rendering:\n${failures.map((failure) => `  ${failure}`).join("\n")}`);
    process.exitCode = 1;
  }
}
