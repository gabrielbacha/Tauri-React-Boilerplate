import { expect, it } from "vitest";

import { textWithinLimits } from "./text-policy";
import vectors from "./text-vectors.json";

it.each(vectors)("applies Unicode vector $name like Rust", (vector) => {
  const text = vector.text.repeat(vector.repeat);
  expect(textWithinLimits(text, vector.title ?? false, vector.maxBytes)).toBe(vector.valid);
});
it("rejects lone surrogates that cannot be Rust Unicode strings", () => {
  expect(textWithinLimits("\ud800")).toBe(false);
});
