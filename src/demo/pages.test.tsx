// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToolbarSlotTarget, ToolbarSlotsProvider } from "@/components/layout/ToolbarSlots";

import { DEMO_PAGES, type DemoSlug } from "./demo-route";
import Activity from "./pages/Activity";
import Analytics from "./pages/Analytics";
import Billing from "./pages/Billing";
import Customers from "./pages/Customers";
import Developers from "./pages/Developers";
import Integrations from "./pages/Integrations";
import Overview from "./pages/Overview";
import Projects from "./pages/Projects";
import Settings from "./pages/Settings";
import Status from "./pages/Status";
import Team from "./pages/Team";

const navigate = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<void>>());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

const PAGES: Record<DemoSlug, ComponentType> = {
  overview: Overview,
  analytics: Analytics,
  customers: Customers,
  projects: Projects,
  team: Team,
  activity: Activity,
  status: Status,
  integrations: Integrations,
  developers: Developers,
  billing: Billing,
  settings: Settings,
};

function renderPage(Page: ComponentType) {
  return render(
    <ToolbarSlotsProvider>
      <header data-testid="actions">
        <ToolbarSlotTarget slot="actions" />
      </header>
      <ToolbarSlotTarget slot="below" />
      <main>
        <Page />
      </main>
    </ToolbarSlotsProvider>,
  );
}

beforeEach(() => {
  navigate.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn<() => void>(),
    removeEventListener: vi.fn<() => void>(),
  }));
  const Observer = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): [] {
      return [];
    }
  };
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("IntersectionObserver", Observer);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("demo pages", () => {
  it.each(DEMO_PAGES.map((page) => [page.slug, page.label] as const))("renders %s", (slug) => {
    renderPage(PAGES[slug]);
    expect(within(screen.getByTestId("actions")).getByRole("button", { name: /notification/i })).toBeTruthy();
    expect(screen.getByRole("main").textContent?.length).toBeGreaterThan(0);
  });

  it("filters customers by health", () => {
    renderPage(Customers);
    expect(screen.getAllByRole("checkbox", { name: /^Select (?!all)/ })).toHaveLength(12);
    fireEvent.click(screen.getByRole("button", { name: /^At risk/ }));
    expect(screen.getAllByRole("checkbox", { name: /^Select (?!all)/ })).toHaveLength(2);
  });

  it("revokes an API key after confirming", async () => {
    renderPage(Developers);
    fireEvent.click(screen.getAllByRole("button", { name: "Revoke" })[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Revoke key" }));
    expect(screen.getAllByRole("button", { name: "Revoke" })).toHaveLength(4);
  });
});
