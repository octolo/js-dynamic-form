import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function editorPage(coreUrl, builderUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="builder"></div>
<div id="advanced"></div>
<div id="select-display"></div>
<div id="radius-test"></div>
<div id="fieldset-test"></div>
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
  document.querySelector('[data-add="root"]').click();
  document.querySelector("[data-add-field]").click();
  const dialog = document.querySelector(".jso-dialog [data-dialog]") || document.querySelector("[data-dialog]");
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
  const displayDialog = document.querySelector(".jso-dialog.jso-is-active [data-dialog]") || document.querySelector("[data-dialog]");
  displayDialog.querySelector('[name="optionDisplay"]').value = "stacked";
  displayDialog.querySelector('[name="selectedDisplay"]').value = "below";
  displayDialog.querySelector('[value="save"]').click();
  const displayConfig = displayApi.getConfig().fields[0];
  const radiusHost = document.querySelector("#radius-test");
  const radiusEvents = [];
  radiusHost.addEventListener("formbuilder:radiuschange", event => radiusEvents.push(event.detail));
  const radiusApi = globalThis.JSDynamicFormBuilder.createFormBuilder(radiusHost, {
    fields: [{ type: "field", inputType: "text", name: "radiusField" }]
  }, { formOptions: { radius: "3px" } });
  const radiusInput = radiusHost.querySelector("[data-theme-select]").shadowRoot.querySelector('[name="radius"]');
  const radiusPreview = () => radiusHost.querySelector("[data-preview] form").style.getPropertyValue("--jdf-custom-radius");
  const radiusInitial = [radiusApi.getRadius(), radiusInput.value, radiusPreview()];
  radiusInput.value = "7px";
  radiusInput.dispatchEvent(new Event("change", { bubbles: true }));
  const radiusChanged = [radiusApi.getRadius(), radiusPreview()];
  radiusInput.value = "invalid";
  radiusInput.dispatchEvent(new Event("change", { bubbles: true }));
  const radiusInvalid = [radiusInput.validity.valid, radiusApi.getRadius(), radiusPreview()];
  let radiusApiInvalid = false;
  try { radiusApi.setRadius("-1px"); } catch (error) { radiusApiInvalid = error instanceof TypeError; }
  const sizeInput = radiusHost.querySelector("[data-theme-select]").shadowRoot.querySelector('[name="size"]');
  sizeInput.value = "large";
  sizeInput.dispatchEvent(new Event("change", { bubbles: true }));
  const radiusAfterRedraw = radiusPreview();
  radiusApi.setRadius();
  const radiusReset = [radiusApi.getRadius() ?? null, radiusInput.value, radiusPreview()];
  const borderInput = radiusHost.querySelector("[data-theme-select]").shadowRoot.querySelector('[name="borderWidth"]');
  const borderPreview = () => radiusHost.querySelector("[data-preview] form").style.getPropertyValue("--jdf-custom-border-width");
  borderInput.value = "2";
  borderInput.dispatchEvent(new Event("change", { bubbles: true }));
  const borderChanged = [radiusApi.getBorderWidth(), borderPreview()];
  radiusHost.querySelector("[data-builder] .jdfb-item [data-edit]").click();
  const fieldDialog = [...document.querySelectorAll("[data-dialog]")].at(-1);
  const fieldRadius = fieldDialog.querySelector('[name="radius"]');
  const fieldBorder = fieldDialog.querySelector('[name="borderWidth"]');
  const fieldOverrideTypes = [fieldRadius.type, fieldBorder.type];
  fieldDialog.querySelector('[name="label"]').value = "Rayon";
  fieldRadius.value = "8";
  fieldBorder.value = "2";
  fieldDialog.querySelector('[value="save"]').click();
  const fieldOverride = radiusApi.getConfig().fields[0];
  const fieldPreview = radiusHost.querySelector("[data-preview] [data-field]");
  const fieldOverridePreview = [
    fieldOverride.radius,
    fieldOverride.borderWidth,
    fieldPreview.style.getPropertyValue("--jdf-custom-radius"),
    fieldPreview.style.getPropertyValue("--jdf-border-width")
  ];
  sizeInput.value = "small";
  sizeInput.dispatchEvent(new Event("change", { bubbles: true }));
  const radiusResetAfterRedraw = radiusPreview();
  radiusApi.destroy();
  const fieldsetHost = document.querySelector("#fieldset-test");
  const fieldsetApi = globalThis.JSDynamicFormBuilder.createFormBuilder(fieldsetHost, {
    fields: [{
      type: "fieldset", legend: "Adresse", tooltip: "Livraison",
      fields: [{ type: "field", inputType: "text", name: "city", label: "Ville", value: "Paris" }]
    }]
  });
  const fieldsetInitial = fieldsetApi.getConfig().fields[0];
  const fieldsetPreview = fieldsetHost.querySelector("[data-preview] fieldset > legend").textContent;
  const fieldsetNode = () => fieldsetHost.querySelector("[data-builder] .jdfb-root > [data-list] > [data-node-id]");
  fieldsetNode().querySelector(":scope > .jdfb-nested-header [data-edit]").click();
  const fieldsetDialog = [...document.querySelectorAll("[data-dialog]")].at(-1);
  fieldsetDialog.querySelector('[name="legend"]').value = "Livraison";
  fieldsetDialog.querySelector('[name="class"]').value = "address";
  fieldsetDialog.querySelector('[name="style"]').value = "padding: 1rem";
  fieldsetDialog.querySelector('[value="save"]').click();
  const fieldsetEdited = fieldsetApi.getConfig().fields[0];
  const fieldsetStyle = fieldsetHost.querySelector("[data-preview] fieldset.address").style.padding;
  fieldsetNode().querySelector(":scope > .jdfb-nested-header [data-add]").click();
  fieldsetHost.querySelector("[data-add-field]").click();
  fieldsetDialog.querySelector('[name="label"]').value = "Rue";
  fieldsetDialog.querySelector('[name="name"]').value = "street";
  fieldsetDialog.querySelector('[value="save"]').click();
  const fieldsetChildren = fieldsetApi.getConfig().fields[0].fields.map(field => field.name);
  const fieldsetSize = fieldsetHost.querySelector("[data-theme-select]").shadowRoot.querySelector('[name="size"]');
  fieldsetSize.value = "large";
  fieldsetSize.dispatchEvent(new Event("change", { bubbles: true }));
  const fieldsetChildSize = fieldsetApi.getConfig().fields[0].fields[0].class;
  fieldsetHost.querySelector("[data-reset-form]").click();
  const fieldsetCleared = fieldsetApi.getConfig().fields[0].fields[0].value ?? null;
  fieldsetHost.querySelector('[data-add="root"]').click();
  fieldsetHost.querySelector("[data-add-fieldset]").click();
  const fieldsetAdded = fieldsetApi.getConfig().fields.at(-1);
  fieldsetApi.destroy();
  const optionTheme = document.querySelector("#builder [data-theme-select]").shadowRoot;
  const repeatableToggle = optionTheme.querySelector('[name="repeatable"]');
  const periodToggle = optionTheme.querySelector('[name="period"]');
  repeatableToggle.click();
  periodToggle.click();
  const optionOn = api.getConfig().fields.map(field => ({
    repeatable: field.repeatable === true,
    period: field.period === true,
    minItems: field.minItems,
    addLabel: field.addLabel,
    removeLabel: field.removeLabel
  }));
  const optionPreview = {
    repeatable: Boolean(document.querySelector("#builder [data-preview] [data-repeatable-field]")),
    period: Boolean(document.querySelector("#builder [data-preview] [data-period]"))
  };
  repeatableToggle.click();
  periodToggle.click();
  const optionOff = api.getConfig().fields.every(field => field.repeatable == null && field.period == null && field.minItems == null && field.addLabel == null && field.removeLabel == null);
  const unicodeToggle = optionTheme.querySelector('[name="unicode"]');
  unicodeToggle.click();
  const unicodeOn = api.getConfig().fields.map(field => (field.services || []).map(service => service.name));
  const unicodePreview = document.querySelectorAll("#builder [data-preview] [data-field-service='preferred']").length;
  unicodeToggle.click();
  const unicodeOff = api.getConfig().fields.every(field => field.services == null && field.valueKey == null);
  const advancedRepeatable = document.querySelector("#advanced [data-theme-select]").shadowRoot.querySelector('[name="repeatable"]');
  advancedRepeatable.click();
  advancedRepeatable.click();
  const releasedField = advancedApi.getConfig().fields[0];
  const releasedPreview = document.querySelector("#advanced [data-preview] form") instanceof HTMLFormElement;
  advancedRepeatable.click();
  const restoredField = advancedApi.getConfig().fields[0];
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
    radiusInitial, radiusChanged, radiusInvalid, radiusApiInvalid, radiusAfterRedraw, radiusReset, radiusResetAfterRedraw, radiusEvents, borderChanged, fieldOverrideTypes, fieldOverridePreview,
    fieldsetInitial, fieldsetPreview, fieldsetEdited, fieldsetStyle, fieldsetChildren, fieldsetChildSize, fieldsetCleared, fieldsetAdded,
    optionOn, optionPreview, optionOff, unicodeOn, unicodePreview, unicodeOff,
    releasedRepeatable: releasedField.repeatable ?? null,
    releasedExclusive: releasedField.services[0].exclusive ?? null,
    releasedRequired: releasedField.services[0].required ?? null,
    releasedPreview,
    restoredRepeatable: restoredField.repeatable === true,
    restoredExclusive: restoredField.services[0].exclusive === true,
    restoredRequired: restoredField.services[0].required === true,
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
    assert.deepEqual(result.radiusInitial, ["3px", "3px", "3px"]);
    assert.deepEqual(result.radiusChanged, ["7px", "7px"]);
    assert.deepEqual(result.radiusInvalid, [false, "7px", "7px"]);
    assert.equal(result.radiusApiInvalid, true);
    assert.equal(result.radiusAfterRedraw, "7px");
    assert.deepEqual(result.radiusReset, [null, "", ""]);
    assert.equal(result.radiusResetAfterRedraw, "");
    assert.deepEqual(result.radiusEvents, ["7px", null]);
    assert.deepEqual(result.borderChanged, ["2px", "2px"]);
    assert.deepEqual(result.fieldOverrideTypes, ["number", "number"]);
    assert.deepEqual(result.fieldOverridePreview, ["8px", "2px", "8px", "2px"]);
    assert.equal(result.fieldsetInitial.legend, "Adresse");
    assert.equal(result.fieldsetInitial.tooltip, "Livraison");
    assert.equal(result.fieldsetInitial.fields[0].name, "city");
    assert.equal(JSON.stringify(result.fieldsetInitial).includes("_id"), false);
    assert.match(result.fieldsetPreview, /Adresse/);
    assert.equal(result.fieldsetEdited.legend, "Livraison");
    assert.equal(result.fieldsetEdited.class, "address");
    assert.equal(result.fieldsetEdited.style, "padding: 1rem");
    assert.equal(result.fieldsetStyle, "1rem");
    assert.deepEqual(result.fieldsetChildren, ["city", "street"]);
    assert.match(result.fieldsetChildSize, /large/);
    assert.equal(result.fieldsetCleared, null);
    assert.deepEqual(result.fieldsetAdded, { type: "fieldset", fields: [] });
    assert.deepEqual(result.optionOn, [
      { repeatable: true, period: true, minItems: 1, addLabel: "Ajouter", removeLabel: "Supprimer" },
      { repeatable: true, period: true, minItems: 1, addLabel: "Ajouter", removeLabel: "Supprimer" }
    ]);
    assert.deepEqual(result.optionPreview, { repeatable: true, period: true });
    assert.equal(result.optionOff, true);
    assert.deepEqual(result.unicodeOn, [
      ["preferred", "marketing", "verified"],
      ["preferred", "marketing", "verified"]
    ]);
    assert.equal(result.unicodePreview, 2);
    assert.equal(result.unicodeOff, true);
    assert.equal(result.releasedRepeatable, null);
    assert.equal(result.releasedExclusive, null);
    assert.equal(result.releasedRequired, null);
    assert.equal(result.releasedPreview, true);
    assert.equal(result.restoredRepeatable, true);
    assert.equal(result.restoredExclusive, true);
    assert.equal(result.restoredRequired, true);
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

test("builder creates and edits columns layouts", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-builder-columns-"));
  const file = resolve(directory, "columns.html");
  const core = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;
  const builder = pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href;
  try {
    await writeFile(file, `<!doctype html><meta charset="utf-8"><div id="builder"></div><pre id="out"></pre>
<script src="${core}"></script><script src="${builder}"></script><script>
try {
  const host = document.querySelector("#builder");
  const api = JSDynamicFormBuilder.createFormBuilder(host, { fields: [] });
  host.querySelector('[data-add="root"]').click();
  host.querySelector("[data-add-columns]").click();
  const dialog = document.querySelector(".jso-dialog [data-dialog]") || document.querySelector("[data-dialog]");
  const defaultCount = dialog.querySelector('[name="columns"]').value;
  dialog.querySelector('[name="columns"]').value = "3";
  dialog.querySelector('[name="class"]').value = "comparison";
  dialog.querySelector('[value="save"]').click();
  const columnsNode = () => host.querySelector("[data-builder] .jdfb-root > [data-list] > [data-node-id]");
  columnsNode().querySelector(":scope > .jdfb-nested-header [data-add]").click();
  host.querySelector("[data-add-field]").click();
  dialog.querySelector('[name="label"]').value = "Nom";
  dialog.querySelector('[name="name"]').value = "name";
  dialog.querySelector('[value="save"]').click();
  const config = api.getConfig().fields[0];
  const preview = host.querySelector("[data-preview] [data-columns]");
  document.querySelector("#out").textContent = JSON.stringify({
    error: null,
    defaultCount,
    type: config.type,
    columns: config.columns,
    className: config.class,
    fieldName: config.fields[0].name,
    previewColumns: preview.dataset.columns,
    previewClass: preview.className
  });
  api.destroy();
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, null, result.stack || result.error);
    assert.equal(result.defaultCount, "2");
    assert.equal(result.type, "columns");
    assert.equal(result.columns, 3);
    assert.equal(result.className, "comparison");
    assert.equal(result.fieldName, "name");
    assert.equal(result.previewColumns, "3");
    assert.match(result.previewClass, /comparison/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("builder configuration toggles clearing on nested fields", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-builder-clearable-"));
  const file = resolve(directory, "clearable.html");
  const core = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;
  const builder = pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href;
  try {
    await writeFile(file, `<!doctype html><meta charset="utf-8"><div id="builder"></div><pre id="out"></pre>
<script src="${core}"></script><script src="${builder}"></script><script>
try {
  JSDynamicForm.configureForm({ widgets: { custom: {
    render: ({ attributes }) => '<input type="text"' + attributes + ' value="custom">',
    mount: () => {}
  } } });
  const host = document.querySelector("#builder");
  const api = JSDynamicFormBuilder.createFormBuilder(host, { fields: [
    { type: "field", inputType: "text", name: "text", value: "Bonjour" },
    { type: "fieldset", legend: "Adresse", fields: [{ type: "field", inputType: "text", name: "city", value: "Paris" }] },
    { type: "repeater", name: "rows", minItems: 1, form: { fields: [{ type: "field", inputType: "text", name: "nested", value: "Ligne" }] } },
    { type: "field", inputType: "button", name: "button", value: "Action" },
    { type: "field", inputType: "text", name: "custom", widget: "custom" }
  ] });
  const toggle = host.querySelector("[data-theme-select]").shadowRoot.querySelector('[name="clearable"]');
  const initial = { checked: toggle.checked, actions: host.querySelectorAll("[data-preview] [data-field-clear]").length };
  toggle.click();
  const config = api.getConfig();
  const preview = host.querySelector("[data-preview] form");
  const buttons = [...preview.querySelectorAll("[data-field-clear]")];
  const enabled = {
    values: [config.fields[0].clearable, config.fields[1].fields[0].clearable, config.fields[2].form.fields[0].clearable],
    button: config.fields[3].clearable ?? null, custom: config.fields[4].clearable ?? null,
    count: buttons.length, visible: buttons.every(button => !button.hidden)
  };
  buttons[0].click();
  const cleared = { value: preview.querySelector('[name="text"]').value, hidden: buttons[0].hidden };
  toggle.click();
  const disabled = { fields: api.getConfig().fields[0].clearable ?? null, actions: host.querySelectorAll("[data-preview] [data-field-clear]").length };
  document.querySelector("#out").textContent = JSON.stringify({ initial, enabled, cleared, disabled });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.initial, { checked: false, actions: 0 });
    assert.deepEqual(result.enabled, { values: [true, true, true], button: null, custom: null, count: 3, visible: true });
    assert.deepEqual(result.cleared, { value: "", hidden: true });
    assert.deepEqual(result.disabled, { fields: null, actions: 0 });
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
  const demo = resolve(root, "packages/builder/presets/index.html");
  const stdout = await runBrowser(executable, pathToFileURL(demo).href);
  assert.match(stdout, /js-dynamic-form/);
  assert.match(stdout, /data-builder/);
  assert.match(stdout, /Playground/);
  assert.doesNotMatch(stdout, /Demo initialization failed/);
  const fieldset = await runBrowser(
    executable,
    `${pathToFileURL(demo).href}#form/fieldset`
  );
  assert.match(fieldset, /<legend>Adresse<\/legend>/);
  assert.match(fieldset, /<legend>Préférences<\/legend>/);
});
