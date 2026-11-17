import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("workspace packages share one version", async () => {
  const paths = [
    "packages/core/package.json",
    "packages/builder/package.json",
    "packages/web-component/package.json",
    "packages/react/package.json",
    "packages/vue/package.json"
  ];
  const manifests = await Promise.all(paths.map(async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"))));
  const version = manifests[0].version;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  for (const manifest of manifests) assert.equal(manifest.version, version);
  for (const manifest of manifests.slice(1)) {
    assert.equal(manifest.dependencies["js-dynamic-form"], `^${version}`);
  }
});
