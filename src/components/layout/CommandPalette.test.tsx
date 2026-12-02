import { cleanup, fireEvent, render as renderUi, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";

// @vitest-environment jsdom
import CommandPalette, { SEARCH_ONLY_LIMIT, filterCommands } from "./CommandPalette";

afterEach(cleanup);
it("filters by all words across labels and keywords", () => {
  const commands = [
    { id: "logs", label: "Open logs", keywords: "debug", run: () => {} },
    { id: "theme", label: "Appearance: dark", keywords: "theme color", run: () => {} },
  ];
  expect(filterCommands(commands, " DEBUG open ").map((c) => c.id)).toEqual(["logs"]);
  expect(filterCommands(commands, "theme dark").map((c) => c.id)).toEqual(["theme"]);
  expect(filterCommands(commands, "missing")).toEqual([]);
});
it("executes the selected result once after closing and supports empty results", async () => {
  const run = vi.fn<() => void>();
  function Test() {
    const [open, setOpen] = useState(true);
    return (
      <CommandPalette open={open} onOpenChange={setOpen} commands={[{ id: "settings", label: "Settings", run }]} />
    );
  }
  render(<Test />);
  const input = screen.getByRole("combobox", { name: "Search commands" });
  fireEvent.change(input, { target: { value: "xyz" } });
  expect(screen.getByRole("status").textContent).toBe("No matching commands");
  fireEvent.keyDown(input, { key: "Enter" });
  expect(run).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "settings" } });
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => expect(run).toHaveBeenCalledOnce());
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("lists search-only items only for a query, and at most the limit of them", () => {
  const items = Array.from({ length: SEARCH_ONLY_LIMIT + 3 }, (_, n) => ({
    id: `item-${n}`,
    label: `Item ${n}`,
    searchOnly: true,
    run: () => {},
  }));
  const commands = [{ id: "settings", label: "Settings", run: () => {} }, ...items];
  expect(filterCommands(commands, "").map((c) => c.id)).toEqual(["settings"]);
  expect(filterCommands(commands, "item")).toHaveLength(SEARCH_ONLY_LIMIT);
});

it("shows headings only when commands have groups, each labelled by its own id", () => {
  const plain = [{ id: "settings", label: "Settings", run: () => {} }];
  const { unmount } = render(<CommandPalette open onOpenChange={() => {}} commands={plain} />);
  expect(screen.queryByRole("group")).toBeNull();
  unmount();
  const commands = [
    { id: "recent", label: "Notes", detail: "Opened today", group: "Recent files", run: () => {} },
    { id: "settings", label: "Settings", run: () => {} },
  ];
  render(<CommandPalette open onOpenChange={() => {}} commands={commands} />);
  const groups = screen.getAllByRole("group");
  expect(groups.map((group) => group.getAttribute("aria-labelledby")?.includes(" "))).toEqual([false, false]);
  expect(screen.getByRole("group", { name: "Recent files" }).textContent).toContain("Opened today");
  expect(screen.getByRole("group", { name: "Commands" }).textContent).toContain("Settings");
});

function render(ui: ReactElement) {
  return renderUi(ui);
}
