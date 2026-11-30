// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";

import { createQueryClient } from "@/platform/query";
import type { AppPreferences, DesktopApi } from "@/shared/desktop-api";

import { createPreferenceWriter } from "./preference-writer";

const KEY = ["desktop", "preferences"];
const SAVED = { zoom: 1, motion: "system", theme: "system", sidebarCollapsed: false } as unknown as AppPreferences;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  delete (window as { desktop?: DesktopApi }).desktop;
});

function setup(update: (patch: Partial<AppPreferences>) => Promise<AppPreferences>, get = async () => SAVED) {
  window.desktop = { preferences: { update, get } } as unknown as DesktopApi;
  const client = createQueryClient();
  client.setQueryData(KEY, SAVED);
  const accept = vi.fn<(value: AppPreferences) => void>();
  return { client, accept, writer: createPreferenceWriter(client, KEY, accept) };
}

it("shows a change before Rust answers and keeps it over an older broadcast", async () => {
  const reply = deferred<AppPreferences>();
  const { client, writer } = setup(() => reply.promise);
  const saving = writer.update({ theme: "dark" });
  expect(client.getQueryData<AppPreferences>(KEY)?.theme).toBe("dark");
  expect(writer.overlay(SAVED).theme).toBe("dark");
  reply.resolve({ ...SAVED, theme: "dark" });
  await saving;
  expect(writer.overlay(SAVED).theme).toBe("system");
});

it("sends writes one at a time, in order", async () => {
  const first = deferred<AppPreferences>();
  const calls: Array<Partial<AppPreferences>> = [];
  const { client, writer } = setup((patch) => {
    calls.push(patch);
    return calls.length === 1 ? first.promise : Promise.resolve({ ...SAVED, theme: "light" });
  });
  const a = writer.update({ theme: "dark" });
  const b = writer.update({ theme: "light" });
  await Promise.resolve();
  expect(calls).toEqual([{ theme: "dark" }]);
  // The reply to the first write must not undo the second choice on screen.
  first.resolve({ ...SAVED, theme: "dark" });
  await a;
  expect(client.getQueryData<AppPreferences>(KEY)?.theme).toBe("light");
  await b;
  expect(calls).toEqual([{ theme: "dark" }, { theme: "light" }]);
});

it("returns to Rust's value and rejects when the write fails", async () => {
  const { client, writer, accept } = setup(() => Promise.reject(new Error("Disk full")));
  await expect(writer.update({ zoom: 1.25 })).rejects.toThrow("Disk full");
  expect(client.getQueryData<AppPreferences>(KEY)?.zoom).toBe(1);
  expect(accept).toHaveBeenLastCalledWith(SAVED);
});
