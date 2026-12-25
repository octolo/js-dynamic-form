import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { destroyForm, readForm, renderForm } from "${sourceUrl}";

const calls = [];
window.fetch = async () => {
  calls.push("fetch");
  return new Response(JSON.stringify({ data: { results: [{ id: "ada", name: "Ada" }] } }), {
    status: 200,
    headers: { "content-type": "application/json" }
  });
};

try {
  const app = document.querySelector("#app");
  const form = renderForm(app, {
    fields: [
      { type: "field", inputType: "text", name: "name", label: "Nom", value: "Ada" },
      {
        type: "repeater",
        name: "contacts",
        label: "Contacts",
        form: { fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }] }
      },
      {
        type: "field",
        inputType: "selectapi",
        name: "person",
        label: "Personne",
        url: "https://exemple.fr/people",
        search: true,
        searchParam: "q",
        listPath: "data.results",
        valuePath: "id",
        displayPath: "name"
      }
    ]
  });

  await new Promise((resolve) => setTimeout(resolve, 50));
  const search = document.querySelector("[data-select-api-search]");
  search.value = "ada";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  const before = calls.length;
  destroyForm(form);
  let repeated = true;
  try {
    destroyForm(form);
  } catch (error) {
    repeated = false;
  }
  const add = form.querySelector("[data-repeater-add]");
  const itemsBefore = form.querySelectorAll("[data-repeater-item]").length;
  add.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  form.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 700));
  document.querySelector("#out").textContent = JSON.stringify({
    removed: app.querySelector("form") === null && form.isConnected === false,
    repeated,
    before,
    after: calls.length,
    itemsBefore,
    itemsAfter: form.querySelectorAll("[data-repeater-item]").length,
    inDocument: document.body.contains(form)
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("destroyForm removes the form, cancels a delayed search and can be repeated", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }

  const directory = await mkdtemp(resolve(tmpdir(), "jdf-lifecycle-"));
  const file = resolve(directory, "lifecycle.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.removed, true);
    assert.equal(result.inDocument, false);
    assert.equal(result.repeated, true);
    assert.equal(result.before, result.after);
    assert.ok(result.before >= 1);
    assert.equal(result.itemsAfter, result.itemsBefore);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function fieldInstancePage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<table><thead><tr><th id="target"></th></tr></thead></table>
<pre id="out"></pre>
<script type="module">
import { createField, readForm } from "${sourceUrl}";
try {
  let fetches = 0;
  window.fetch = async () => {
    fetches += 1;
    return new Response(JSON.stringify({ data: { results: [{ id: "ada", name: "Ada" }] } }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };
  const instance = createField({
    type: "field",
    inputType: "search",
    name: "query",
    label: "Recherche",
    placeholder: "Rechercher"
  });
  const detached = !instance.element.isConnected;
  const target = document.querySelector("#target");
  instance.mount(target);
  instance.control.value = "Ada";
  instance.control.dispatchEvent(new Event("input", { bubbles: true }));
  const value = readForm(instance.element).query;
  const mounted = instance.element.parentElement === target && instance.control.form === instance.element;
  instance.destroy();
  const destroyed = instance.element.isConnected === false;
  instance.destroy();

  const advanced = createField({
    type: "field",
    inputType: "selectapi",
    name: "person",
    label: "Personne",
    url: "https://example.test/people",
    listPath: "data.results",
    valuePath: "id",
    displayPath: "name"
  });
  advanced.mount(target);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const advancedMounted = advanced.element.querySelector("[data-select-api-state='ready']") !== null;
  advanced.destroy();
  document.querySelector("#out").textContent = JSON.stringify({ detached, mounted, value, destroyed, advancedMounted, fetches });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("createField creates a mountable single-field instance", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-field-instance-"));
  const file = resolve(directory, "field-instance.html");
  try {
    await writeFile(file, fieldInstancePage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.detached, true);
    assert.equal(result.mounted, true);
    assert.equal(result.value, "Ada");
    assert.equal(result.destroyed, true);
    assert.equal(result.advancedMounted, true);
    assert.equal(result.fetches, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function abortPage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { destroyForm, renderForm } from "${sourceUrl}";

let signal = null;
let resolveFetch = () => {};
window.fetch = (_url, init) => new Promise((resolve) => {
  signal = init.signal;
  resolveFetch = () => resolve(new Response(JSON.stringify({
    data: { results: [{ id: "ada", name: "Ada" }] }
  }), {
    status: 200,
    headers: { "content-type": "application/json" }
  }));
});

try {
  const app = document.querySelector("#app");
  const form = renderForm(app, {
    fields: [{
      type: "field",
      inputType: "selectapi",
      name: "person",
      label: "Personne",
      url: "https://exemple.fr/people",
      listPath: "data.results",
      valuePath: "id",
      displayPath: "name"
    }]
  });
  const select = form.querySelector("select");
  const optionsBefore = select.options.length;
  destroyForm(form);
  resolveFetch();
  await new Promise((resolve) => setTimeout(resolve, 0));
  document.querySelector("#out").textContent = JSON.stringify({
    hadSignal: signal instanceof AbortSignal,
    aborted: Boolean(signal && signal.aborted),
    connected: form.isConnected,
    inDocument: document.body.contains(form),
    optionsBefore,
    optionsAfter: select.options.length,
    hasAda: select.textContent.includes("Ada"),
    ready: form.querySelector("[data-select-api]")?.dataset.selectApiState === "ready"
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("destroyForm aborts an in-flight selectapi request", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-abort-"));
  const file = resolve(directory, "abort.html");
  try {
    await writeFile(file, abortPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.hadSignal, true);
    assert.equal(result.aborted, true);
    assert.equal(result.connected, false);
    assert.equal(result.inDocument, false);
    assert.equal(result.optionsAfter, result.optionsBefore);
    assert.equal(result.hasAda, false);
    assert.equal(result.ready, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function readPage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm } from "${sourceUrl}";
try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      {
        type: "field",
        inputType: "radio",
        name: "size",
        label: "Taille",
        options: [
          { value: "s", label: "S" },
          { value: "m", label: "M" }
        ]
      },
      { type: "field", inputType: "file", name: "document", label: "Document" }
    ]
  });
  document.querySelector("#out").textContent = JSON.stringify(readForm(form));
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

function prototypePage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm } from "${sourceUrl}";
try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      {
        type: "field",
        inputType: "address",
        name: "__proto__",
        label: "Adresse",
        url: "https://exemple.fr/address",
        value: { text: "owned", polluted: "yes" }
      },
      { type: "field", inputType: "text", name: "constructor", label: "Constructeur", value: "kept" },
      {
        type: "repeater",
        name: "prototype",
        label: "Éléments",
        minItems: 1,
        form: {
          fields: [{ type: "field", inputType: "text", name: "__proto__", label: "Imbriqué", value: "nested" }]
        }
      }
    ]
  });
  const values = readForm(form);
  const nested = values.prototype[0];
  document.querySelector("#out").textContent = JSON.stringify({
    prototypeNull: Object.getPrototypeOf(values) === null,
    ownProto: Object.prototype.hasOwnProperty.call(values, "__proto__"),
    protoText: values["__proto__"].text,
    ownConstructor: Object.prototype.hasOwnProperty.call(values, "constructor"),
    constructorValue: values.constructor,
    nestedPrototypeNull: Object.getPrototypeOf(nested) === null,
    nestedOwnProto: Object.prototype.hasOwnProperty.call(nested, "__proto__"),
    nestedValue: nested["__proto__"],
    polluted: Object.prototype.polluted
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("readForm keeps dangerous field names as own properties", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-proto-"));
  const file = resolve(directory, "prototype.html");
  try {
    await writeFile(file, prototypePage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.prototypeNull, true);
    assert.equal(result.ownProto, true);
    assert.equal(result.protoText, "owned");
    assert.equal(result.ownConstructor, true);
    assert.equal(result.constructorValue, "kept");
    assert.equal(result.nestedPrototypeNull, true);
    assert.equal(result.nestedOwnProto, true);
    assert.equal(result.nestedValue, "nested");
    assert.equal(result.polluted, undefined);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("readForm returns null for an empty radio group and an empty file", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-read-"));
  const file = resolve(directory, "read.html");
  try {
    await writeFile(file, readPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.size, null);
    assert.equal(result.document, null);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function rerenderPage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { renderForm } from "${sourceUrl}";
let signal;
window.fetch = (_url, init) => {
  signal = init?.signal;
  return new Promise(() => {});
};
try {
  const app = document.querySelector("#app");
  const form = renderForm(app, {
    fields: [{
      type: "field",
      inputType: "address",
      name: "address",
      label: "Adresse",
      url: "https://photon.komoot.io/api",
      debounce: 0
    }]
  });
  const search = form.querySelector("[data-address-search]");
  search.value = "paris";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 20));
  renderForm(app, {
    fields: [{ type: "field", inputType: "text", name: "city", label: "Ville" }]
  });
  document.querySelector("#out").textContent = JSON.stringify({
    aborted: Boolean(signal?.aborted),
    forms: app.querySelectorAll("form").length,
    replaced: app.querySelector('[name="city"]') instanceof HTMLInputElement,
    previousConnected: form.isConnected
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("renderForm releases the previous form before drawing another", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-rerender-"));
  const file = resolve(directory, "rerender.html");
  try {
    await writeFile(file, rerenderPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.aborted, true);
    assert.equal(result.forms, 1);
    assert.equal(result.replaced, true);
    assert.equal(result.previousConnected, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
