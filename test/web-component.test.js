import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(coreUrl, elementUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<js-dynamic-form id="form"></js-dynamic-form>
<pre id="out"></pre>
<script src="${coreUrl}"></script>
<script src="${elementUrl}"></script>
<script>
try {
  const host = document.querySelector("#form");
  const seen = { change: [], submit: [] };
  host.addEventListener("formchange", (event) => seen.change.push(event.detail));
  host.addEventListener("formsubmit", (event) => seen.submit.push(event.detail));
  const unset = host.config === undefined;
  const empty = host.querySelector("form");
  const initial = {
    fields: [{ type: "field", inputType: "text", name: "name", label: "Nom", required: true }]
  };
  host.config = initial;
  const stable = host.config === initial;
  const first = host.querySelector("form");
  host.config = host.config;
  const same = host.querySelector("form") === first;
  const emailConfig = {
    fields: [{ type: "field", inputType: "email", name: "email", label: "E-mail", required: true }]
  };
  host.config = emailConfig;
  const email = host.querySelector('[name="email"]');
  email.value = "ada@exemple.fr";
  email.dispatchEvent(new Event("input", { bubbles: true }));
  host.querySelector("form").requestSubmit();
  const valid = host.validate();
  host.setErrors({ fields: { email: "Déjà utilisée" } });
  const fieldError = host.querySelector("[data-field-error]").textContent.trim();
  host.setErrors({ message: "Erreur adaptée" }, response => ({ fields: { email: response.message } }));
  const adaptedError = host.querySelector("[data-field-error]").textContent.trim();
  host.clearErrors();
  const cleared = host.querySelector("[data-field-error]").hidden;
  host.remove();
  document.body.append(host);
  const reconnected = host.config === emailConfig && host.querySelector("form") instanceof HTMLFormElement;
  const options = {
    templates: {
      field: (context) => "<div data-custom-field>" + (context.control || "") + "</div>"
    }
  };
  host.options = options;
  const custom = Boolean(host.querySelector("[data-custom-field]"));
  const customForm = host.querySelector("form");
  host.options = options;
  const optionsStable = host.querySelector("form") === customForm;
  host.remove();
  document.querySelector("#out").textContent = JSON.stringify({
    unset,
    stable,
    empty,
    same,
    values: seen.change.at(-1),
    submit: seen.submit[0],
    valid,
    fieldError,
    adaptedError,
    cleared,
    reconnected,
    custom,
    optionsStable,
    removed: document.querySelector("form") === null
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("web component mounts, updates, emits and cleans up", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-element-"));
  const file = resolve(directory, "element.html");
  await writeFile(file, page(
    pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href,
    pathToFileURL(resolve(root, "packages/web-component/browser/js-dynamic-form-element.js")).href
  ));
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.unset, true);
    assert.equal(result.stable, true);
    assert.equal(result.empty, null);
    assert.equal(result.same, true);
    assert.deepEqual(result.values, { email: "ada@exemple.fr" });
    assert.deepEqual(result.submit, { email: "ada@exemple.fr" });
    assert.equal(result.valid, true);
    assert.match(result.fieldError, /Déjà utilisée/);
    assert.equal(result.adaptedError, "Erreur adaptée");
    assert.equal(result.cleared, true);
    assert.equal(result.reconnected, true);
    assert.equal(result.custom, true);
    assert.equal(result.optionsStable, true);
    assert.equal(result.removed, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function esmPage(coreUrl, elementUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<pre id="out"></pre>
<script type="importmap">
${JSON.stringify({ imports: { "@octolo/js-dynamic-form": coreUrl } })}
</script>
<script type="module">
import { JSDynamicFieldElement, JSDynamicFormElement } from "${elementUrl}";
try {
  const host = document.createElement("js-dynamic-form");
  document.body.append(host);
  const unset = host.config === undefined;
  const emptyConfig = { fields: [] };
  host.config = emptyConfig;
  const emptyForm = host.querySelector("form") instanceof HTMLFormElement;
  const stable = host.config === emptyConfig;
  host.remove();
  document.body.append(host);
  const reconnected = host.config === emptyConfig && host.querySelector("form") instanceof HTMLFormElement;
  const field = document.createElement("js-dynamic-field");
  document.body.append(field);
  field.field = { type: "field", inputType: "search", name: "query", label: "Recherche" };
  const fieldReady = customElements.get("js-dynamic-field") === JSDynamicFieldElement
    && field.querySelector('[name="query"]') instanceof HTMLInputElement;
  field.remove();
  document.querySelector("#out").textContent = JSON.stringify({
    defined: customElements.get("js-dynamic-form") === JSDynamicFormElement,
    fieldReady,
    unset,
    emptyForm,
    stable,
    reconnected
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

function fieldPage(coreUrl, elementUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<pre id="out"></pre>
<script src="${coreUrl}"></script>
<script src="${elementUrl}"></script>
<script>
try {
  const field = document.createElement("js-dynamic-field");
  document.body.append(field);
  const seen = [];
  field.addEventListener("fieldchange", (event) => seen.push(event.detail));
  const unset = field.field === undefined;
  const empty = field.querySelector("form");
  let invalidKept = false;
  try {
    field.field = { type: "field" };
  } catch (error) {
    invalidKept = error instanceof TypeError && field.field === undefined && field.querySelector("form") === null;
  }
  const initial = { type: "field", inputType: "search", name: "query", label: "Recherche", placeholder: "Rechercher" };
  field.field = initial;
  const stable = field.field === initial;
  const control = field.querySelector('[name="query"]');
  const first = control.form;
  control.value = "Ada";
  control.dispatchEvent(new Event("input", { bubbles: true }));
  field.field = field.field;
  const same = field.querySelector("form") === first && field.value === "Ada";
  const options = { messages: { summary: "Corrigez le champ." } };
  field.formOptions = options;
  const optionsForm = field.querySelector("form");
  const optionsUpdated = optionsForm !== first;
  field.formOptions = options;
  const optionsStable = field.querySelector("form") === optionsForm && field.formOptions === options;
  const next = { type: "field", inputType: "text", name: "name", label: "Nom" };
  field.field = next;
  const updated = field.querySelector('[name="name"]') instanceof HTMLInputElement && field.querySelector("form") !== optionsForm;
  field.remove();
  const removed = document.querySelector("form") === null;
  document.body.append(field);
  const reconnected = field.field === next && field.querySelector('[name="name"]') instanceof HTMLInputElement;
  field.remove();
  document.querySelector("#out").textContent = JSON.stringify({
    defined: customElements.get("js-dynamic-field") !== undefined,
    unset,
    empty,
    invalidKept,
    stable,
    type: control.type,
    value: seen.at(-1),
    same,
    optionsUpdated,
    optionsStable,
    updated,
    removed,
    reconnected
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("web component field mounts, updates, emits and cleans up", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-field-element-"));
  const file = resolve(directory, "field.html");
  await writeFile(file, fieldPage(
    pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href,
    pathToFileURL(resolve(root, "packages/web-component/browser/js-dynamic-form-element.js")).href
  ));
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.defined, true);
    assert.equal(result.unset, true);
    assert.equal(result.empty, null);
    assert.equal(result.invalidKept, true);
    assert.equal(result.stable, true);
    assert.equal(result.type, "search");
    assert.equal(result.value, "Ada");
    assert.equal(result.same, true);
    assert.equal(result.optionsUpdated, true);
    assert.equal(result.optionsStable, true);
    assert.equal(result.updated, true);
    assert.equal(result.removed, true);
    assert.equal(result.reconnected, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("web component ESM mounts in a DOM", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-element-esm-"));
  const file = resolve(directory, "element.html");
  await writeFile(file, esmPage(
    pathToFileURL(resolve(root, "packages/core/dist/index.js")).href,
    pathToFileURL(resolve(root, "packages/web-component/dist/index.js")).href
  ));
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.defined, true);
    assert.equal(result.fieldReady, true);
    assert.equal(result.unset, true);
    assert.equal(result.emptyForm, true);
    assert.equal(result.stable, true);
    assert.equal(result.reconnected, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
