// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import AboutDialog from "./AboutDialog";

const desktop = vi.hoisted(() => ({ supportEmail: "help@example.com" }));

vi.mock("../../context/DesktopContext", () => ({
  useDesktop: () => ({
    appInfo: {
      name: "Test app",
      description: "",
      version: "1.0.0",
      platform: "macos",
      arch: "aarch64",
      supportEmail: desktop.supportEmail,
    },
  }),
}));

afterEach(cleanup);

it("shows the support email as a mail link", () => {
  desktop.supportEmail = "help@example.com";
  render(<AboutDialog open onOpenChange={() => {}} />);
  const link = screen.getByRole("link", { name: "help@example.com" });
  expect(link.getAttribute("href")).toBe("mailto:help@example.com");
});

it("leaves the support row out when there is no email", () => {
  desktop.supportEmail = "";
  render(<AboutDialog open onOpenChange={() => {}} />);
  expect(screen.queryByRole("link")).toBeNull();
});
