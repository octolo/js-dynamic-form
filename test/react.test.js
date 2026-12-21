import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { DynamicField, DynamicForm } from "../packages/react/dist/index.js";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const harness = `
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { DynamicField, DynamicForm } from "@octolo/js-dynamic-form-react";

const nameConfig = { fields: [{ type: "field", inputType: "text", name: "name", label: "Nom", required: true }] };
const emailConfig = { fields: [{ type: "field", inputType: "email", name: "email", label: "E-mail", required: true }] };
const options = { messages: { summary: "Corrigez le formulaire." } };
const nextOptions = { messages: { summary: "Autre message." } };

function Harness({ onReady }) {
  const [state, setState] = useState({
    config: nameConfig,
    options,
    className: "host",
    formRef: (form) => { window.firstRef = form; }
  });
  const [callbacks, setCallbacks] = useState({
    onChange: (values) => { window.changed = values; },
    onSubmit: (values, event) => { window.submitted = { values, type: event.type }; }
  });
  onReady({
    setConfig: (config) => setState((current) => ({ ...current, config })),
    setOptions: (options) => setState((current) => ({ ...current, options })),
    setClassName: (className) => setState((current) => ({ ...current, className })),
    setFormRef: (formRef) => setState((current) => ({ ...current, formRef })),
    setCallbacks
  });
  return <>
    <DynamicForm
      config={state.config}
      options={state.options}
      className={state.className}
      onChange={callbacks.onChange}
      onSubmit={callbacks.onSubmit}
      formRef={state.formRef}
    />
    <DynamicField
      field={{ type: "field", inputType: "text", name: "query", label: "Base" }}
      type="search"
      name="query"
      label="Recherche"
      placeholder="Rechercher"
      onChange={(value) => { window.fieldChanged = value; }}
    />
  </>;
}

async function main() {
const app = document.querySelector("#app");
const root = createRoot(app);
let api;
await act(async () => {
  root.render(<Harness onReady={(value) => { api = value; }} />);
});
const mountedForm = app.querySelector("form");
const query = app.querySelector('[name="query"]');
const fieldForm = query.form;
const mounted = {
  className: app.querySelector(".host")?.className ?? "",
  name: Boolean(app.querySelector('[name="name"]')),
  form: mountedForm?.tagName ?? "",
  fieldType: query.type
};
query.value = "Ada";
query.dispatchEvent(new Event("input", { bubbles: true }));
const fieldChanged = window.fieldChanged;
app.querySelector('[name="name"]').value = "Ada";
app.querySelector('[name="name"]').dispatchEvent(new Event("input", { bubbles: true }));
const changed = window.changed;
app.querySelector("form").requestSubmit();
const submitted = window.submitted;
await act(async () => { api.setClassName("renamed"); });
const classNameStable = app.querySelector("form") === mountedForm && Boolean(app.querySelector(".renamed"));
const fieldStable = app.querySelector('[name="query"]').form === fieldForm;
await act(async () => {
  api.setCallbacks({
    onChange: (values) => { window.changed = { ...values, source: "next" }; },
    onSubmit: (values, event) => { window.submitted = { values, type: event.type }; }
  });
});
app.querySelector('[name="name"]').dispatchEvent(new Event("input", { bubbles: true }));
const callbackStable = app.querySelector("form") === mountedForm && window.changed.source === "next";
const objectRef = { current: null };
await act(async () => {
  api.setFormRef((form) => { window.secondRef = form; });
});
const refSwapped = window.firstRef === null && window.secondRef === mountedForm && app.querySelector("form") === mountedForm;
await act(async () => { api.setFormRef(objectRef); });
const objectSwapped = window.secondRef === null && objectRef.current === mountedForm && app.querySelector("form") === mountedForm;
await act(async () => { api.setConfig(emailConfig); });
const afterConfig = app.querySelector("form");
const updated = Boolean(app.querySelector('[name="email"]')) && afterConfig !== mountedForm;
await act(async () => { api.setOptions(nextOptions); });
const optionsUpdated = app.querySelector("form") !== afterConfig;
await act(async () => { root.unmount(); });
document.querySelector("#out").textContent = JSON.stringify({
  mounted, fieldChanged, changed, submitted, classNameStable, fieldStable, callbackStable, refSwapped, objectSwapped, updated, optionsUpdated, removed: document.querySelector("form") === null
});
}
main().catch((error) => {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
});
`;

test("react package imports and renders without a DOM", async () => {
  assert.equal("document" in globalThis, false);
  const html = renderToString(createElement(DynamicForm, {
    config: { fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }] },
    className: "host"
  }));
  assert.match(html, /<div/);
  assert.match(html, /class="host"/);
  assert.doesNotMatch(html, /<form/);
  const fieldHtml = renderToString(createElement(DynamicField, {
    type: "search",
    name: "query",
    label: "Recherche"
  }));
  assert.match(fieldHtml, /<div/);
  assert.doesNotMatch(fieldHtml, /<form/);
  assert.throws(() => renderToString(createElement(DynamicField, {})), /DynamicField requires a valid input type and name/);
  const source = await readFile(resolve(root, "packages/react/dist/index.js"), "utf8");
  assert.match(source, /from\s*"react"/);
  assert.match(source, /from\s*"@octolo\/js-dynamic-form"/);
  assert.doesNotMatch(source, /react\.production/);
  assert.ok(source.length < 20000);
});

test("react component mounts, updates and unmounts", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-react-"));
  const script = resolve(directory, "app.js");
  const file = resolve(directory, "index.html");
  await esbuild.build({
    absWorkingDir: root,
    stdin: { contents: harness, loader: "tsx", resolveDir: root },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    outfile: script,
    logLevel: "silent"
  });
  await writeFile(file, `<!doctype html><div id="app"></div><pre id="out"></pre><script src="${pathToFileURL(script).href}"></script>`);
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined);
    assert.equal(result.mounted.className, "host");
    assert.equal(result.mounted.name, true);
    assert.equal(result.mounted.form, "FORM");
    assert.equal(result.mounted.fieldType, "search");
    assert.equal(result.fieldChanged, "Ada");
    assert.equal(result.fieldStable, true);
    assert.deepEqual(result.changed, { name: "Ada" });
    assert.equal(result.submitted.type, "submit");
    assert.deepEqual(result.submitted.values, { name: "Ada" });
    assert.equal(result.classNameStable, true);
    assert.equal(result.callbackStable, true);
    assert.equal(result.refSwapped, true);
    assert.equal(result.objectSwapped, true);
    assert.equal(result.updated, true);
    assert.equal(result.optionsUpdated, true);
    assert.equal(result.removed, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
