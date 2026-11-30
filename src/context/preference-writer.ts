import type { QueryClient, QueryKey } from "@tanstack/react-query";

import { setBridged } from "@/platform/query";
import type { AppPreferences } from "@/shared/desktop-api";

type Patch = Partial<AppPreferences>;

export interface PreferenceWriter {
  /** Show the change now, then save it. Rejects when Rust refuses it; the cache then returns to Rust's value. */
  update: (patch: Patch) => Promise<void>;
  /** Lay changes that are still saving over a value Rust sent, so an older event cannot undo them on screen. */
  overlay: (value: AppPreferences) => AppPreferences;
}

/**
 * Optimistic preference writes. Controls move on click instead of after the IPC round trip.
 * Writes go to Rust one at a time and in order, because parallel commands may finish out of order.
 */
export function createPreferenceWriter(
  client: QueryClient,
  key: QueryKey,
  accept: (value: AppPreferences) => void,
): PreferenceWriter {
  const pending: Patch[] = [];
  let queue: Promise<unknown> = Promise.resolve();

  const overlay = (value: AppPreferences): AppPreferences => Object.assign({}, value, ...pending) as AppPreferences;

  const show = (value: AppPreferences): void => {
    const shown = overlay(value);
    accept(shown);
    setBridged(client, key, shown);
  };

  const settle = (patch: Patch): void => {
    const index = pending.indexOf(patch);
    if (index >= 0) pending.splice(index, 1);
  };

  const update = async (patch: Patch): Promise<void> => {
    const current = client.getQueryData<AppPreferences>(key);
    pending.push(patch);
    if (current) show(current);
    const write = queue.then(() => window.desktop.preferences.update(patch));
    queue = write.catch(() => undefined);
    try {
      const saved = await write;
      settle(patch);
      show(saved);
    } catch (error) {
      settle(patch);
      const truth = await window.desktop.preferences.get().catch(() => current);
      if (truth) show(truth);
      throw error;
    }
  };

  return { update, overlay };
}
