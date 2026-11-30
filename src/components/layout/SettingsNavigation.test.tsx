// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import SettingsNavigation from "./SettingsNavigation";

vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ pathname: "/settings", search: {} }),
  useRouter: () => ({ navigate: vi.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined) }),
}));
afterEach(cleanup);

it("keeps search results out of the Tab order and exposes the field as a combobox", () => {
  render(<SettingsNavigation onBack={() => {}} onNavigate={() => {}} />);
  const search = screen.getByRole("combobox", { name: "Search settings" });
  fireEvent.change(search, { target: { value: "theme" } });
  expect(search.getAttribute("aria-expanded")).toBe("true");
  const options = screen.getAllByRole("option");
  expect(options.length).toBeGreaterThan(0);
  for (const option of options) expect(option.tabIndex).toBe(-1);
  expect(screen.getByRole("status").textContent).toMatch(/matching settings/);
});
