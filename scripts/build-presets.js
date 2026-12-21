import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const presetDirectory = resolve(root, "packages/builder/presets");

async function evaluatePresets(relativePath, globalName) {
  const source = await readFile(resolve(presetDirectory, relativePath), "utf8");
  const context = { globalThis: {} };
  runInNewContext(source, context);
  const presets = context.globalThis[globalName];
  if (!presets || typeof presets !== "object") {
    throw new TypeError(`Missing ${globalName} in ${relativePath}`);
  }
  return presets;
}

function serialize(value) {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

const formPresets = await evaluatePresets("data/form.js", "JSDynamicFormPresets");
const inputPresets = await evaluatePresets("data/inputs.js", "JSDynamicFormPresets");

await writeFile(
  resolve(presetDirectory, "presets-data.js"),
  [
    `globalThis.JSDynamicFormFormPresets = ${serialize(formPresets)};`,
    `globalThis.JSDynamicFormInputPresets = ${serialize(inputPresets)};`,
    ""
  ].join("\n")
);
