import { expect, it, vi } from "vitest";

import { connectNotifications, notify } from "./notify";

it("holds toasts until the stack connects, then sends them straight through", () => {
  notify.error("Unable to save.");
  const show = vi.fn<(options: unknown) => void>();
  const disconnect = connectNotifications(show);
  expect(show).toHaveBeenCalledWith({ type: "error", title: "Unable to save.", duration: Infinity });
  notify.success("Saved");
  expect(show).toHaveBeenLastCalledWith({ type: "success", title: "Saved" });
  disconnect();
  notify.info("Later");
  expect(show).toHaveBeenCalledTimes(2);
});
