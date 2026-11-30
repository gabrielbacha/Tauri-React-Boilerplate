import { expect, it } from "vitest";

import { textStats } from "./text-stats";

it("counts words, characters, lines and bytes as the size limits do", () => {
  expect(textStats("")).toEqual({ words: 0, characters: 0, lines: 0, bytes: 0, readingMinutes: 0 });
  expect(textStats("Hello, world.\nSecond line — ok")).toEqual({
    words: 5,
    characters: 30,
    lines: 2,
    bytes: 32,
    readingMinutes: 1,
  });
  // One emoji is one character but four bytes.
  expect(textStats("👍")).toMatchObject({ characters: 1, bytes: 4 });
});
