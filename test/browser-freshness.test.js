import assert from "node:assert/strict";
import * as esbuild from "esbuild";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const bundles = [
  ["packages/core", "src/index.ts", "browser/js-dynamic-form.js", "JSDynamicForm", false],
  ["packages/builder", "src/index.ts", "browser/js-dynamic-form-builder.js", "JSDynamicFormBuilder", true],
  ["packages/web-component", "src/index.ts", "browser/js-dynamic-form-element.js", "JSDynamicFormElement", true]
];

function coreGlobal(shim) {
  return {
    name: "js-dynamic-form-global",
    setup(build) {
      build.onResolve({ filter: /^@octolo\/js-dynamic-form$/ }, (args) => ({
        path: args.path,
        namespace: "js-dynamic-form-global"
      }));
      build.onLoad({ filter: /.*/, namespace: "js-dynamic-form-global" }, () => ({
        contents: shim,
        loader: "js"
      }));
    }
  };
}

test("committed browser bundles match a fresh build", async () => {
  const script = await readFile(resolve(root, "scripts/build-browser.js"), "utf8");
  const shim = script.match(/contents: `([\s\S]*?)`,\n\s*loader: "js"/);
  assert.ok(shim, "missing browser shim");
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-browser-"));
  try {
    for (const [directoryName, entry, committed, globalName, external] of bundles) {
      const workingDirectory = resolve(root, directoryName);
      const outfile = resolve(directory, `${globalName}.js`);
      await esbuild.build({
        absWorkingDir: workingDirectory,
        entryPoints: [resolve(workingDirectory, entry)],
        outfile,
        bundle: true,
        minify: true,
        format: "iife",
        globalName,
        platform: "browser",
        target: "es2022",
        logLevel: "silent",
        ...(external ? { plugins: [coreGlobal(shim[1])] } : {})
      });
      const fresh = await readFile(outfile);
      const current = await readFile(resolve(workingDirectory, committed));
      assert.equal(fresh.equals(current), true, committed);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
