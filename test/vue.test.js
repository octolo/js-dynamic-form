import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { browserPath, runBrowser } from "./chrome.js";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { DynamicField, DynamicForm } from "../packages/vue/dist/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const harness = `
import { createApp, h, nextTick, reactive, ref } from "vue";
import { DynamicField, DynamicForm } from "@octolo/js-dynamic-form-vue";

const nameConfig = reactive({ fields: [{ type: "field", inputType: "text", name: "name", label: "Nom", required: true }] });
const emailConfig = { fields: [{ type: "field", inputType: "email", name: "email", label: "E-mail", required: true }] };
const options = { messages: { summary: "Corrigez le formulaire." } };
const nextOptions = { messages: { summary: "Autre message." } };
const config = ref(nameConfig);
const formOptions = ref(options);
let form = null;
const app = createApp({
  setup() {
    return () => h("div", [
      h(DynamicForm, {
        config: config.value,
        options: formOptions.value,
        onChange: (values) => { window.changed = values; },
        onSubmit: (values, event) => { window.submitted = { values, type: event.type }; },
        ref: (instance) => { form = instance?.$el?.querySelector?.("form") ?? instance?.$el ?? null; }
      }),
      h(DynamicField, {
        field: { type: "field", inputType: "text", name: "query", label: "Base" },
        type: "search",
        name: "query",
        label: "Recherche",
        options: [{ value: "ada", label: "Ada" }],
        placeholder: "Rechercher",
        onChange: (value) => { window.fieldChanged = value; }
      })
    ]);
  }
});
async function main() {
app.mount("#app");
await nextTick();
const host = document.querySelector("#app");
const mounted = Boolean(host.querySelector('[name="name"]'));
const fieldMounted = Boolean(host.querySelector('[name="query"]'));
const query = host.querySelector('[name="query"]');
const fieldType = query.type;
query.value = "Ada";
query.dispatchEvent(new Event("input", { bubbles: true }));
const fieldChanged = window.fieldChanged;
const firstForm = host.querySelector("form");
nameConfig.fields[0].label = "Muté";
await nextTick();
const deepStable = host.querySelector("form") === firstForm;
host.querySelector('[name="name"]').value = "Ada";
host.querySelector('[name="name"]').dispatchEvent(new Event("input", { bubbles: true }));
const changed = window.changed;
host.querySelector("form").requestSubmit();
const submitted = window.submitted;
config.value = emailConfig;
await nextTick();
const afterConfig = host.querySelector("form");
const updated = Boolean(host.querySelector('[name="email"]')) && afterConfig !== firstForm;
formOptions.value = nextOptions;
await nextTick();
const optionsUpdated = host.querySelector("form") !== afterConfig;
app.unmount();
document.querySelector("#out").textContent = JSON.stringify({
  mounted, fieldMounted, fieldType, fieldChanged, deepStable, changed, submitted, updated, optionsUpdated, removed: document.querySelectorAll("form").length === 0, unused: Boolean(form)
});
}
main().catch((error) => {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
});
`;

test("vue package imports and renders without a DOM", async () => {
  assert.equal("document" in globalThis, false);
  const app = createSSRApp({
    setup() {
      return () => h(DynamicForm, {
        config: { fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }] }
      });
    }
  });
  const html = await renderToString(app);
  assert.match(html, /<div/);
  assert.doesNotMatch(html, /<form/);
  const fieldApp = createSSRApp({
    setup() {
      return () => h(DynamicField, { type: "search", name: "query", label: "Recherche" });
    }
  });
  const fieldHtml = await renderToString(fieldApp);
  assert.match(fieldHtml, /<div/);
  assert.doesNotMatch(fieldHtml, /<form/);
  const source = await readFile(resolve(root, "packages/vue/dist/index.js"), "utf8");
  assert.match(source, /from\s*"vue"/);
  assert.match(source, /from\s*"@octolo\/js-dynamic-form"/);
  assert.doesNotMatch(source, /vue\.runtime/);
  assert.ok(source.length < 20000);
});

test("vue component mounts, updates and unmounts", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-vue-"));
  const script = resolve(directory, "app.js");
  const file = resolve(directory, "index.html");
  await esbuild.build({
    absWorkingDir: root,
    stdin: { contents: harness, loader: "js", resolveDir: root },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    outfile: script,
    logLevel: "silent"
  });
  await writeFile(file, `<!doctype html><div id="app"></div><pre id="out"></pre><script src="${pathToFileURL(script).href}"></script>`);
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.mounted, true);
    assert.equal(result.fieldMounted, true);
    assert.equal(result.fieldType, "search");
    assert.equal(result.fieldChanged, "Ada");
    assert.equal(result.deepStable, true);
    assert.deepEqual(result.changed, { name: "Ada" });
    assert.equal(result.submitted.type, "submit");
    assert.deepEqual(result.submitted.values, { name: "Ada" });
    assert.equal(result.updated, true);
    assert.equal(result.optionsUpdated, true);
    assert.equal(result.removed, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
