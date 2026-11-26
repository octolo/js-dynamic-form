import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("workspace packages have stable versions and core dependencies", async () => {
  const paths = [
    "packages/core/package.json",
    "packages/builder/package.json",
    "packages/web-component/package.json",
    "packages/react/package.json",
    "packages/vue/package.json"
  ];
  const manifests = await Promise.all(paths.map(async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"))));
  for (const manifest of manifests) assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  for (const manifest of manifests.slice(1)) {
    assert.match(manifest.dependencies["@octolo/js-dynamic-form"], /^\^\d+\.\d+\.\d+$/);
  }
});
