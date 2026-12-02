// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { DesktopApi } from "@/shared/desktop-api";

import AdvancedSettings from "./AdvancedSettings";

const notify = vi.hoisted(() => ({
  success: vi.fn<(message: string) => void>(),
  error: vi.fn<(message: string) => void>(),
}));

vi.mock("@/utils/notify", () => ({ notify }));
vi.mock("../../context/DesktopContext", () => ({ useDesktop: () => ({ appInfo: { name: "Test app" } }) }));
vi.mock("@/hooks/useDiagnostics", () => ({
  useDiagnostics: () => ({ data: undefined, isError: false, refetch: vi.fn<() => void>() }),
}));
vi.mock("@/hooks/useSystemSettings", () => ({ useAppFolders: () => ({ data: "/data", logs: "/data/logs" }) }));

const exportLogs = vi.fn<() => Promise<boolean>>();

beforeEach(() => {
  exportLogs.mockReset();
  notify.success.mockClear();
  window.desktop = { diagnostics: { exportLogs }, window: { platform: "macos" } } as unknown as DesktopApi;
});
afterEach(cleanup);

const exportButton = () => screen.getByRole("button", { name: "Export…" });

it("exports the logs and confirms once saved", async () => {
  exportLogs.mockResolvedValue(true);
  render(<AdvancedSettings />);
  fireEvent.click(exportButton());
  await waitFor(() => expect(notify.success).toHaveBeenCalledWith("Logs exported"));
  expect(exportLogs).toHaveBeenCalledOnce();
});

it("says nothing when the save dialog is cancelled", async () => {
  exportLogs.mockResolvedValue(false);
  render(<AdvancedSettings />);
  fireEvent.click(exportButton());
  await waitFor(() => expect(exportLogs).toHaveBeenCalledOnce());
  await waitFor(() => expect(exportButton().hasAttribute("disabled")).toBe(false));
  expect(notify.success).not.toHaveBeenCalled();
});
