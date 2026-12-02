// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { LazyMotion, domMax } from "motion/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CATALOG_ITEMS, PLAYGROUND_CATEGORIES } from "./catalog";

vi.mock("@/context/DesktopContext", () => ({
  useDesktop: () => ({ resolvedTheme: "light", updatePreferences: () => Promise.resolve() }),
}));

const DEMOS: Record<string, () => Promise<ComponentType>> = {
  actions: () => import("./demos/actions-demos").then((module) => module.ActionsDemos),
  inputs: () => import("./demos/inputs-demos").then((module) => module.InputsDemos),
  "advanced-inputs": () => import("./demos/advanced-inputs-demos").then((module) => module.AdvancedInputsDemos),
  data: () => import("./demos/data-demos").then((module) => module.DataDemos),
  charts: () => import("./demos/charts-demos").then((module) => module.ChartsDemos),
  disclosure: () => import("./demos/disclosure-demos").then((module) => module.DisclosureDemos),
  feedback: () => import("./demos/feedback-demos").then((module) => module.FeedbackDemos),
};

let warnings: string[] = [];
beforeEach(() => {
  warnings = [];
  vi.spyOn(console, "warn").mockImplementation((...args: unknown[]) => warnings.push(args.join(" ")));
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
      takeRecords(): [] {
        return [];
      }
    },
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("covers every free Arc component once", () => {
  expect(CATALOG_ITEMS).toHaveLength(122);
  expect(new Set(CATALOG_ITEMS.map((item) => item.slug)).size).toBe(122);
  expect(Object.keys(DEMOS).toSorted()).toEqual(PLAYGROUND_CATEGORIES.map((item) => item.id).toSorted());
});

describe.each(PLAYGROUND_CATEGORIES.map((category) => category.id))("the %s demos", (id) => {
  it("render every component of the category under strict LazyMotion, with every class mapped", async () => {
    const Demos = await DEMOS[id]();
    render(
      <LazyMotion features={domMax} strict>
        <Demos />
      </LazyMotion>,
    );
    const missing = CATALOG_ITEMS.filter((item) => item.category === id && !document.getElementById(item.slug));
    expect(missing.map((item) => item.slug)).toEqual([]);
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(0);
    expect(warnings.filter((warning) => warning.includes("tw.module.css"))).toEqual([]);
    // The first category to run imports most of the 122 components cold, which can pass 5s while the whole suite runs.
  }, 20_000);
});
