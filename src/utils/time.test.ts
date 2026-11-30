import { expect, it } from "vitest";

import { relativeTime } from "./time";

const NOW = Date.parse("2026-06-15T12:00:00.000Z");
const ago = (seconds: number): string => new Date(NOW - seconds * 1000).toISOString();

it("says how long ago a time was, in the largest whole unit", () => {
  expect(relativeTime(ago(10), NOW)).toBe("just now");
  expect(relativeTime(ago(5 * 60), NOW)).toBe("5 minutes ago");
  expect(relativeTime(ago(3 * 3600), NOW)).toBe("3 hours ago");
  expect(relativeTime(ago(26 * 3600), NOW)).toBe("yesterday");
  expect(relativeTime(ago(10 * 86_400), NOW)).toBe("last week");
  expect(relativeTime("not a date", NOW)).toBe("");
});
