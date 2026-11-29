import { expect, it } from "vitest";

import { bridgeEvent, createQueryClient, fetchBridged, setBridged } from "./query";

const KEY = ["desktop", "value"] as const;

function eventSource(): {
  subscribe: (callback: (value: string) => void) => () => void;
  emit: (value: string) => void;
} {
  let listener: ((value: string) => void) | null = null;
  return {
    subscribe: (callback) => {
      listener = callback;
      return () => {
        listener = null;
      };
    },
    emit: (value) => listener?.(value),
  };
}

it("returns the snapshot when nothing changed during the read", async () => {
  const client = createQueryClient();
  bridgeEvent(client, KEY, eventSource().subscribe);
  await expect(fetchBridged(client, KEY, async () => "snapshot")).resolves.toBe("snapshot");
  expect(client.getQueryData(KEY)).toBe("snapshot");
});

it("keeps an event that arrives while the read is in flight", async () => {
  const client = createQueryClient();
  const source = eventSource();
  bridgeEvent(client, KEY, source.subscribe);
  let finish!: (value: string) => void;
  const pending = fetchBridged(client, KEY, () => new Promise<string>((resolve) => (finish = resolve)));
  await Promise.resolve();
  source.emit("event");
  finish("stale snapshot");
  await expect(pending).resolves.toBe("event");
  expect(client.getQueryData(KEY)).toBe("event");
});

it("keeps an event that arrives before the read starts", async () => {
  const client = createQueryClient();
  const source = eventSource();
  bridgeEvent(client, KEY, source.subscribe);
  source.emit("event");
  await fetchBridged(client, KEY, async () => "stale snapshot");
  expect(client.getQueryData(KEY)).toBe("event");
});

it("keeps a command result written during the read", async () => {
  const client = createQueryClient();
  bridgeEvent(client, KEY, eventSource().subscribe);
  let finish!: (value: string) => void;
  const pending = fetchBridged(client, KEY, () => new Promise<string>((resolve) => (finish = resolve)));
  await Promise.resolve();
  setBridged(client, KEY, "command result");
  finish("stale snapshot");
  await pending;
  expect(client.getQueryData(KEY)).toBe("command result");
});
