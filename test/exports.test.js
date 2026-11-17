import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("the browser shim lists the same runtime exports as core", async () => {
  const source = await readFile(resolve(root, "scripts/build-browser.js"), "utf8");
  const shim = [...source.matchAll(/export const (\w+) = api\.\1;/g)].map(match => match[1]).sort();
  const core = await import("../packages/core/dist/index.js");
  const browser = await readFile(resolve(root, "packages/core/browser/js-dynamic-form.js"), "utf8");
  assert.deepEqual(shim, Object.keys(core).sort());
  for (const name of shim) assert.match(browser, new RegExp(`\\b${name}\\b`));
});
