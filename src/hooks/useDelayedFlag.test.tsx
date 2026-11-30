// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { BUSY_DELAY_MS, BUSY_MIN_MS, useDelayedFlag } from "./useDelayedFlag";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

it("stays off for an action that finishes before the delay", () => {
  const { result, rerender } = renderHook(({ active }) => useDelayedFlag(active), { initialProps: { active: true } });
  act(() => vi.advanceTimersByTime(BUSY_DELAY_MS - 10));
  rerender({ active: false });
  act(() => vi.advanceTimersByTime(BUSY_DELAY_MS));
  expect(result.current).toBe(false);
});

it("turns on after the delay and stays on for the minimum time", () => {
  const { result, rerender } = renderHook(({ active }) => useDelayedFlag(active), { initialProps: { active: true } });
  act(() => vi.advanceTimersByTime(BUSY_DELAY_MS));
  expect(result.current).toBe(true);
  rerender({ active: false });
  act(() => vi.advanceTimersByTime(BUSY_MIN_MS - 50));
  expect(result.current).toBe(true);
  act(() => vi.advanceTimersByTime(50));
  expect(result.current).toBe(false);
});
