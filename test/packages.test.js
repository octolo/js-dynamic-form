import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

const exec = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packages = [
  "@octolo/js-dynamic-form",
  "@octolo/js-dynamic-form-builder",
  "@octolo/js-dynamic-form-web-component",
  "@octolo/js-dynamic-form-react",
  "@octolo/js-dynamic-form-vue"
];

test("workspace ESM entries export the public API", async () => {
  const core = await import("../packages/core/dist/index.js");
  assert.deepEqual(Object.keys(core).sort(), [
    "clearFormErrors",
    "configureForm",
    "contrastColor",
    "createField",
    "createSemanticPalette",
    "destroyForm",
    "escapeHtml",
    "formHTML",
    "isValidRadius",
    "readForm",
    "renderForm",
    "resetFormConfiguration",
    "setFormErrors",
    "validateForm",
    "writeForm"
  ]);
  const builder = await import("../packages/builder/dist/index.js");
  assert.equal(typeof builder.createFormBuilder, "function");
  const react = await import("../packages/react/dist/index.js");
  assert.equal(typeof react.DynamicForm, "function");
  const vue = await import("../packages/vue/dist/index.js");
  assert.equal(typeof vue.DynamicForm, "object");
  assert.equal(typeof vue.DynamicField, "object");
  const reactSource = await readFile(resolve(root, "packages/react/dist/index.js"), "utf8");
  const vueSource = await readFile(resolve(root, "packages/vue/dist/index.js"), "utf8");
  assert.doesNotMatch(reactSource, /react\.production/);
  assert.doesNotMatch(vueSource, /vue\.runtime/);
  assert.match(reactSource, /from\s*"react"/);
  assert.match(vueSource, /from\s*"vue"/);
});

test("packed archives install, typecheck and export the public API", async (t) => {
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-pack-"));
  const packDir = resolve(directory, "packs");
  const app = resolve(directory, "app");
  try {
    await mkdir(packDir, { recursive: true });
    await mkdir(app, { recursive: true });
    for (const name of packages) {
      await exec("npm", ["pack", "--pack-destination", packDir, "-w", name], { cwd: root });
    }
    const archives = (await readdir(packDir)).filter((name) => name.endsWith(".tgz"));
    assert.equal(archives.length, packages.length);
    for (const archive of archives) {
      const { stdout } = await exec("tar", ["-tzf", resolve(packDir, archive)]);
      const entries = stdout.split("\n").filter(Boolean);
      assert.equal(entries.some((entry) => entry.endsWith(".d.ts")), true, archive);
      assert.equal(entries.some((entry) => /(^|\/)test\//.test(entry)), false, archive);
      assert.equal(entries.some((entry) => /(^|\/)examples\//.test(entry)), false, archive);
      assert.equal(entries.some((entry) => entry.endsWith(".tsx") || (entry.endsWith(".ts") && !entry.endsWith(".d.ts"))), false, archive);
    }
    const dependency = (name) => {
      const prefix = `${name.replace("@", "").replace("/", "-")}-`;
      const archive = archives.find((file) => file.startsWith(prefix) && /^\d+\.\d+\.\d+\.tgz$/.test(file.slice(prefix.length)));
      assert.ok(archive, name);
      return `file:${resolve(packDir, archive)}`;
    };
    await writeFile(resolve(app, "package.json"), JSON.stringify({
      name: "jdf-consumer",
      private: true,
      type: "module",
      dependencies: {
        "@octolo/js-dynamic-form": dependency("@octolo/js-dynamic-form"),
        "@octolo/js-dynamic-form-builder": dependency("@octolo/js-dynamic-form-builder"),
        "@octolo/js-dynamic-form-web-component": dependency("@octolo/js-dynamic-form-web-component"),
        "@octolo/js-dynamic-form-react": dependency("@octolo/js-dynamic-form-react"),
        "@octolo/js-dynamic-form-vue": dependency("@octolo/js-dynamic-form-vue"),
        react: `file:${resolve(root, "node_modules/react")}`,
        "react-dom": `file:${resolve(root, "node_modules/react-dom")}`,
        vue: `file:${resolve(root, "node_modules/vue")}`,
        "@octolo/js-overlay": `file:${resolve(root, "node_modules/@octolo/js-overlay")}`,
        "@octolo/js-overlay-vue": `file:${resolve(root, "node_modules/@octolo/js-overlay-vue")}`,
        "@octolo/js-overlay-react": `file:${resolve(root, "node_modules/@octolo/js-overlay-react")}`,
        "@octolo/js-ui": `file:${resolve(root, "node_modules/@octolo/js-ui")}`,
        "@octolo/js-builder": `file:${resolve(root, "node_modules/@octolo/js-builder")}`,
        typescript: `file:${resolve(root, "node_modules/typescript")}`,
        "@types/react": `file:${resolve(root, "node_modules/@types/react")}`,
        "@types/react-dom": `file:${resolve(root, "node_modules/@types/react-dom")}`
      },
      overrides: {
        "@octolo/js-dynamic-form": "$@octolo/js-dynamic-form"
      }
    }, null, 2));
    await exec("npm", ["install", "--ignore-scripts", "--offline"], { cwd: app });
    await writeFile(resolve(app, "tsconfig.json"), JSON.stringify({
      compilerOptions: {
        strict: true,
        module: "NodeNext",
        moduleResolution: "NodeNext",
        target: "ES2022",
        lib: ["ES2022", "DOM"],
        noEmit: true,
        skipLibCheck: true,
        verbatimModuleSyntax: true,
        exactOptionalPropertyTypes: true
      },
      files: ["consumer.ts"]
    }, null, 2));
    await writeFile(resolve(app, "consumer.ts"), `import {
  clearFormErrors,
  configureForm,
  createSemanticPalette,
  createField,
  destroyForm,
  formHTML,
  readForm,
  renderForm,
  resetFormConfiguration,
  setFormErrors,
  validateForm,
  writeForm,
  type FormValue
} from "@octolo/js-dynamic-form";
import { createFormBuilder } from "@octolo/js-dynamic-form-builder";
import { JSDynamicFieldElement, JSDynamicFormElement } from "@octolo/js-dynamic-form-web-component";
import { DynamicField as ReactField, DynamicForm as ReactForm } from "@octolo/js-dynamic-form-react";
import { DynamicField as VueField, DynamicForm as VueForm } from "@octolo/js-dynamic-form-vue";

const empty: FormValue = null;
void empty;
void configureForm;
void createSemanticPalette;
void createField;
void resetFormConfiguration;
void formHTML;
void renderForm;
void readForm;
void setFormErrors;
void clearFormErrors;
void validateForm;
void writeForm;
void destroyForm;
void createFormBuilder;
void JSDynamicFormElement;
void JSDynamicFieldElement;
void ReactForm;
void ReactField;
void VueForm;
void VueField;
`);
    await exec(process.execPath, [resolve(app, "node_modules/typescript/lib/tsc.js"), "-p", "tsconfig.json"], { cwd: app });
    await writeFile(resolve(app, "check.js"), `import * as core from "@octolo/js-dynamic-form";
import * as builder from "@octolo/js-dynamic-form-builder";
import * as react from "@octolo/js-dynamic-form-react";
import * as vue from "@octolo/js-dynamic-form-vue";
console.log(JSON.stringify({
  core: Object.keys(core).sort(),
  builder: typeof builder.createFormBuilder,
  react: typeof react.DynamicForm,
  reactField: typeof react.DynamicField,
  vue: typeof vue.DynamicForm
}));
`);
    const { stdout } = await exec(process.execPath, ["check.js"], { cwd: app });
    const exported = JSON.parse(stdout);
    assert.deepEqual(exported.core, [
      "clearFormErrors",
      "configureForm",
      "contrastColor",
      "createField",
      "createSemanticPalette",
      "destroyForm",
      "escapeHtml",
      "formHTML",
      "isValidRadius",
      "readForm",
      "renderForm",
      "resetFormConfiguration",
      "setFormErrors",
      "validateForm",
      "writeForm"
    ]);
    assert.equal(exported.builder, "function");
    assert.equal(exported.react, "function");
    assert.equal(exported.reactField, "function");
    assert.equal(exported.vue, "object");

    const executable = await browserPath();
    if (!executable) {
      t.skip("no Chrome, Chromium or Edge available");
      return;
    }
    const coreUrl = pathToFileURL(resolve(app, "node_modules/@octolo/js-dynamic-form/dist/index.js")).href;
    const elementUrl = pathToFileURL(resolve(app, "node_modules/@octolo/js-dynamic-form-web-component/dist/index.js")).href;
    const page = resolve(app, "element.html");
    await writeFile(page, `<!doctype html><pre id="out"></pre>
<script type="importmap">${JSON.stringify({ imports: { "@octolo/js-dynamic-form": coreUrl } })}</script>
<script type="module">
import { JSDynamicFieldElement, JSDynamicFormElement } from "${elementUrl}";
const host = document.createElement("js-dynamic-form");
document.body.append(host);
host.config = { fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }] };
const field = document.createElement("js-dynamic-field");
document.body.append(field);
field.field = { type: "field", inputType: "search", name: "query", label: "Recherche" };
document.querySelector("#out").textContent = JSON.stringify({
  defined: customElements.get("js-dynamic-form") === JSDynamicFormElement,
  configured: host.querySelector("form") instanceof HTMLFormElement,
  fieldDefined: customElements.get("js-dynamic-field") === JSDynamicFieldElement,
  fieldReady: field.querySelector('[name="query"]') instanceof HTMLInputElement
});
</script>`);
    const dumped = await runBrowser(executable, pathToFileURL(page).href);
    const match = dumped.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, dumped);
    const element = JSON.parse(match[1]);
    assert.equal(element.defined, true);
    assert.equal(element.configured, true);
    assert.equal(element.fieldDefined, true);
    assert.equal(element.fieldReady, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
