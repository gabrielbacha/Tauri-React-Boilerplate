import assert from "node:assert/strict";
import { test } from "node:test";

import { freeItemError } from "./ui-add.mjs";

const registry = (items) => async (url) => {
  const item = items[url.split("/").pop().replace(".json", "")];
  if (item === "html") return { ok: true, json: async () => JSON.parse("<!DOCTYPE html>") };
  return item ? { ok: true, json: async () => item } : { ok: false, status: 404 };
};

test("adds only free Arc items", async () => {
  const fetchItem = registry({ button: { meta: { tier: "free" } }, sidebar: { meta: { tier: "pro" } }, kit: "html" });
  assert.equal(await freeItemError("button", fetchItem), null);
  assert.match(await freeItemError("sidebar", fetchItem), /not a free Arc item/);
  assert.match(await freeItemError("kit", fetchItem), /not a free Arc item/);
  assert.match(await freeItemError("missing", fetchItem), /HTTP 404/);
  assert.match(await freeItemError("../button", fetchItem), /not an Arc item name/);
});
