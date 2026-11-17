import assert from "node:assert/strict";
import test from "node:test";
import { pathValue } from "../packages/core/dist/text.js";

test("pathValue reads own properties and array indexes", () => {
  const source = { items: [{ city: "Paris" }], text: "owned" };
  assert.equal(pathValue(source, "items.0.city"), "Paris");
  assert.equal(pathValue(source, "text"), "owned");
  assert.equal(pathValue(source, ""), source);
  assert.equal(pathValue(source, undefined), source);
  assert.equal(pathValue(source, "missing"), undefined);
  assert.equal(pathValue(source, "items.0.toString"), undefined);
  const inherited = Object.create({ polluted: "yes" });
  inherited.safe = "ok";
  assert.equal(pathValue(inherited, "safe"), "ok");
  assert.equal(pathValue(inherited, "polluted"), undefined);
});
