// @vitest-environment jsdom
import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/platform/query";
import type { DesktopApi } from "@/shared/desktop-api";

import Layout from "./BaseLayout";

let client = createQueryClient();
function BaseLayout({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <Layout>{children}</Layout>
    </QueryClientProvider>
  );
}

const state = vi.hoisted(() => ({
  collapsed: false,
  pathname: "/",
  navigate: vi.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
  update: vi.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
}));

vi.mock("@tanstack/react-router", () => ({
  useLocation: <T,>(options?: { select?: (location: { pathname: string; search: object }) => T }) => {
    const location = { pathname: state.pathname, search: {} };
    return options?.select ? options.select(location) : location;
  },
  useRouter: () => ({ navigate: state.navigate }),
  useNavigate: () => state.navigate,
}));
vi.mock("../context/DesktopContext", () => ({
  useDesktop: () => ({
    preferences: { sidebarCollapsed: state.collapsed, theme: "light" },
    appInfo: { name: "Test app", version: "1.0.0" },
    permissions: [],
    resolvedTheme: "light",
    updateState: { status: "idle" },
    updatePreferences: state.update,
  }),
  useTasks: () => [],
}));

vi.mock("../context/ScratchpadContext", () => ({
  useOptionalScratchpadActions: () => ({
    draft: "",
    importText: vi.fn<() => void>(),
    exportText: vi.fn<() => void>(),
    saveDraft: () => true,
  }),
  useOptionalScratchpadState: () => null,
}));
beforeEach(() => {
  client = createQueryClient();
  state.collapsed = false;
  state.pathname = "/";
  state.update.mockClear();
  state.navigate.mockClear();
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn<() => void>(),
    removeEventListener: vi.fn<() => void>(),
  }));
  window.desktop = {
    commands: { onCommand: () => () => {} },
    window: { platform: "macos" },
    diagnostics: {
      get: vi.fn<() => Promise<{ rendererHealth: string }>>().mockResolvedValue({ rendererHealth: "healthy" }),
    },
  } as unknown as DesktopApi;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("shell keyboard focus", () => {
  it("keeps the same sidebar toggle mounted and focused through collapse", async () => {
    const { rerender } = render(<BaseLayout>Workspace</BaseLayout>);
    const close = screen.getByRole("button", { name: "Close sidebar" });
    close.focus();
    fireEvent.click(close);
    await waitFor(() => expect(state.update).toHaveBeenCalledWith({ sidebarCollapsed: true }));
    state.collapsed = true;
    rerender(<BaseLayout>Workspace</BaseLayout>);
    expect(screen.getByRole("button", { name: "Open sidebar" })).toBe(close);
    expect(document.activeElement).toBe(close);
  });

  it("dismisses the narrow sidebar with Escape and restores its toggle", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: vi.fn<() => void>(),
      removeEventListener: vi.fn<() => void>(),
    }));
    render(<BaseLayout>Workspace</BaseLayout>);
    fireEvent.click(screen.getByRole("button", { name: "Open sidebar" }));
    expect(document.querySelector("[data-main-frame]")?.hasAttribute("inert")).toBe(true);
    const menuTrigger = screen.getByRole("button", { name: "Test app menu" });
    menuTrigger.focus();
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    fireEvent.keyDown(menuTrigger, { key: "Escape" });
    expect(document.querySelector("[data-main-frame]")?.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open sidebar" }));
  });

  it("opens the command palette from the sidebar search field", async () => {
    render(<BaseLayout>Workspace</BaseLayout>);
    // The palette is code-split: React shows it only when the suspended update is awaited inside act.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Search commands" }));
    });
    expect(await screen.findByRole("combobox", { name: "Search commands" })).toBeTruthy();
  });

  it("opens the component playground from the sidebar in development builds", () => {
    render(<BaseLayout>Workspace</BaseLayout>);
    fireEvent.click(screen.getByRole("button", { name: "Playground" }));
    expect(state.navigate).toHaveBeenCalledWith({ to: "/playground", search: {} });
  });

  it("returns focus to the details trigger after keyboard dismissal", async () => {
    render(<BaseLayout>Workspace</BaseLayout>);
    const toggle = screen.getByRole("button", { name: "Open details" });
    act(() => toggle.focus());
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close details" })).toBe(toggle);
    expect(document.activeElement).toBe(toggle);
    const handle = within(screen.getByRole("complementary", { name: "Details" })).getByRole("separator", {
      name: "Resize details",
    });
    act(() => handle.focus());
    fireEvent.keyDown(handle, { key: "Escape" });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Open details" })).toBe(toggle);
      expect(document.activeElement).toBe(toggle);
    });
  });

  it("closes the details panel with Escape while focus is on the page body", async () => {
    render(<BaseLayout>Workspace</BaseLayout>);
    fireEvent.click(screen.getByRole("button", { name: "Open details" }));
    expect(screen.getByRole("button", { name: "Close details" })).toBeTruthy();
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Open details" })).toBeTruthy());
  });
});

it("opens settings navigation independently and restores the saved workspace collapse state", () => {
  state.collapsed = true;
  const { rerender } = render(<BaseLayout>Page</BaseLayout>);
  expect(screen.getByRole("button", { name: "Open sidebar" })).toBeTruthy();
  state.pathname = "/settings";
  rerender(<BaseLayout>Page</BaseLayout>);
  expect(screen.getByRole("navigation", { name: "Settings categories" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Close sidebar" }));
  expect(state.update).not.toHaveBeenCalled();
  state.pathname = "/";
  rerender(<BaseLayout>Page</BaseLayout>);
  expect(screen.getByRole("button", { name: "Open sidebar" })).toBeTruthy();
});

describe("Northstar demo", () => {
  it("offers the demo in the workspace sidebar in development builds", () => {
    render(<BaseLayout>Workspace</BaseLayout>);
    fireEvent.click(screen.getByRole("button", { name: "Northstar demo" }));
    expect(state.navigate).toHaveBeenCalledWith({ to: "/demo/$page", params: { page: "overview" } });
  });

  it("swaps in the demo sidebar and drops the app's header actions", async () => {
    state.pathname = "/demo/customers";
    // The demo sidebar is code-split: await the suspended render inside act.
    await act(async () => {
      render(<BaseLayout>Page</BaseLayout>);
    });
    const nav = await screen.findByRole("navigation", { name: "Demo navigation" });
    expect(
      within(nav)
        .getByRole("button", { name: /Customers/ })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByRole("banner").textContent).toContain("Customers");
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Open details" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Test app menu" })).toBeNull();
  });

  it("returns to the app from the workspace menu", async () => {
    state.pathname = "/demo/overview";
    await act(async () => {
      render(<BaseLayout>Page</BaseLayout>);
    });
    const workspace = await screen.findByRole("button", { name: /Northstar/ });
    fireEvent.keyDown(workspace, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Back to app" }));
    await waitFor(() => expect(state.navigate).toHaveBeenCalledWith({ to: "/" }));
  });
});
