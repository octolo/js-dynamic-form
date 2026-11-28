import assert from "node:assert/strict";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { browserPath, runBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function editorPage(coreUrl, builderUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="builder"></div>
<div id="advanced"></div>
<div id="select-display"></div>
<pre id="out"></pre>
<script src="${coreUrl}"></script>
<script src="${builderUrl}"></script>
<script>
try {
  window.confirm = () => true;
  const api = globalThis.JSDynamicFormBuilder.createFormBuilder(document.querySelector("#builder"), {
    name: "Essai",
    fields: [
      { type: "field", inputType: "text", name: "first", label: "Premier" },
      { type: "field", inputType: "text", name: "second", label: "Second" }
    ]
  });
  const names = () => api.getConfig().fields.map(field => field.name);
  const before = names();
  document.querySelector("[data-add-field]").click();
  const dialog = document.querySelector("[data-dialog]");
  dialog.querySelector('[name="label"]').value = "Ville";
  dialog.querySelector('[name="name"]').value = "city";
  dialog.querySelector('[value="save"]').click();
  const added = names();
  const edits = [...document.querySelectorAll("[data-builder] .jdfb-item")];
  edits.find(item => item.textContent.includes("Ville")).querySelector("[data-edit]").click();
  dialog.querySelector('[name="label"]').value = "Commune";
  dialog.querySelector('[value="save"]').click();
  const edited = document.querySelector("[data-preview]").textContent.includes("Commune");
  const current = [...document.querySelectorAll("[data-builder] .jdfb-item")].find(item => item.textContent.includes("Commune"));
  current.querySelector("[data-delete]").click();
  const deleted = names();
  const handle = document.querySelector("[data-builder] .jdfb-item .jdfb-handle");
  const list = document.querySelector("[data-builder] [data-list]");
  const transfer = new DataTransfer();
  handle.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  list.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: 4000, clientY: 4000 }));
  list.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer, clientX: 4000, clientY: 4000 }));
  document.querySelector("[data-builder]").dispatchEvent(new DragEvent("dragend", { bubbles: true }));
  const moved = names();
  const previewForm = document.querySelector("[data-preview] form");
  const themeForm = document.querySelector("[data-theme-select]").shadowRoot.querySelector("form");
  const errorForm = document.querySelector("[data-error-presets]").shadowRoot.querySelector("form");
  const forms = [previewForm, themeForm, errorForm];
  const present = forms.every((form) => form instanceof HTMLFormElement && form.isConnected);
  const advancedApi = globalThis.JSDynamicFormBuilder.createFormBuilder(document.querySelector("#advanced"), {
    name: "Contacts",
    fields: [{
      type: "field",
      inputType: "email",
      name: "emails",
      label: "Emails",
      repeatable: true,
      valueKey: "email",
      services: [{
        type: "checkbox",
        name: "preferred",
        title: "Préféré",
        position: "left",
        exclusive: true,
        required: true,
        stateIcons: { true: { class: "fa-solid fa-star" }, false: { text: "☆" } }
      }]
    }]
  });
  const advanced = advancedApi.getConfig().fields[0];
  const advancedPreview = document.querySelector("#advanced [data-preview] form");
  const displayApi = globalThis.JSDynamicFormBuilder.createFormBuilder(document.querySelector("#select-display"), {
    fields: [{ type: "field", inputType: "selectapi", name: "person", label: "Personne", appearance: "tags" }]
  });
  document.querySelector("#select-display [data-builder] .jdfb-item [data-edit]").click();
  const displayDialog = document.querySelector("#select-display [data-dialog]");
  displayDialog.querySelector('[name="optionDisplay"]').value = "stacked";
  displayDialog.querySelector('[name="selectedDisplay"]').value = "below";
  displayDialog.querySelector('[value="save"]').click();
  const displayConfig = displayApi.getConfig().fields[0];
  api.destroy();
  let repeated = true;
  try {
    api.destroy();
  } catch (error) {
    repeated = false;
  }
  for (const form of forms) {
    form.dispatchEvent(new Event("input", { bubbles: true }));
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
  document.querySelector("#out").textContent = JSON.stringify({
    before,
    added,
    edited,
    deleted,
    moved,
    valueKey: advanced.valueKey,
    services: advanced.services,
    advancedPreview: advancedPreview instanceof HTMLFormElement,
    optionDisplay: displayConfig.optionDisplay,
    selectedDisplay: displayConfig.selectedDisplay,
    empty: document.querySelector("#builder").innerHTML === "",
    preview: Boolean(document.querySelector("#builder [data-preview] form")),
    present,
    repeated,
    detached: forms.every((form) => form.isConnected === false)
  });
  advancedApi.destroy();
  displayApi.destroy();
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("builder adds, edits, deletes, moves and destroys", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-builder-edit-"));
  const file = resolve(directory, "edit.html");
  await writeFile(file, editorPage(
    pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href,
    pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href
  ));
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.before, ["first", "second"]);
    assert.deepEqual(result.added, ["first", "second", "city"]);
    assert.equal(result.edited, true);
    assert.deepEqual(result.deleted, ["first", "second"]);
    assert.deepEqual(result.moved, ["second", "first"]);
    assert.equal(result.valueKey, "email");
    assert.equal(result.services[0].exclusive, true);
    assert.equal(result.services[0].position, "left");
    assert.equal(result.services[0].stateIcons.true.class, "fa-solid fa-star");
    assert.equal(result.advancedPreview, true);
    assert.equal(result.optionDisplay, "stacked");
    assert.equal(result.selectedDisplay, "below");
    assert.equal(result.empty, true);
    assert.equal(result.preview, false);
    assert.equal(result.present, true);
    assert.equal(result.repeated, true);
    assert.equal(result.detached, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("builder presets open", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const pages = [];
  async function collect(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) await collect(path);
      else if (entry.name.endsWith(".html")) pages.push(path);
    }
  }
  await collect(resolve(root, "packages/builder/presets"));
  assert.ok(pages.length >= 30);
  for (const page of pages) {
    const stdout = await runBrowser(executable, pathToFileURL(page).href);
    if (page.endsWith("/index.html") || page.endsWith("\\index.html")) {
      assert.match(stdout, /Préréglages/);
      assert.match(stdout, /all-inputs\.html/);
      continue;
    }
    assert.match(stdout, /data-builder/, page);
    assert.match(stdout, /Aperçu/, page);
    assert.doesNotMatch(stdout, /Unknown form preset/, page);
  }
});
