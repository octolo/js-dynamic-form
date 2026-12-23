import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<div id="local"></div>
<pre id="out"></pre>
<script type="module">
import { configureForm, destroyForm, readForm, renderForm, resetFormConfiguration, validateForm } from "${sourceUrl}";

const calls = { global: 0, local: 0, cleanups: 0, changes: 0 };
configureForm({
  widgets: {
    marker: {
      render: ({ attributes }) => \`<button type="button" data-marker>Mark</button><input type="text"\${attributes}>\`,
      mount(context) {
        calls.global += 1;
        const button = context.host.querySelector("[data-marker]");
        const onClick = () => context.notifyChange();
        button.addEventListener("click", onClick);
        return () => {
          calls.cleanups += 1;
          button.removeEventListener("click", onClick);
        };
      }
    }
  }
});

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "text", name: "note", label: "Note", widget: "marker" },
      { type: "repeater", name: "items", label: "Items", minItems: 1, form: { fields: [
        { type: "field", inputType: "text", name: "item", label: "Item", widget: "marker" }
      ] } },
      { type: "field", inputType: "checkbox", name: "binary", label: "Binary", checkboxLabel: "Yes" },
      { type: "field", inputType: "checkbox", name: "mixed", label: "Mixed", tristate: true, checked: null, required: true },
      { type: "field", inputType: "checkbox", name: "enabled", label: "Enabled", appearance: "switch" },
      { type: "field", inputType: "checkbox", name: "level", label: "Level", appearance: "switch", tristate: true, checked: null },
      { type: "field", inputType: "checkbox", name: "status", label: "Status", appearance: "button", tristate: true, checked: null, stateLabels: { true: "Actif", false: "Inactif", null: "Neutre" } },
      { type: "field", inputType: "email", name: "emails", label: "Emails", repeatable: true, valueKey: "email", minItems: 1, services: [
        { type: "checkbox", name: "preferred", title: "Preferred", position: "left", exclusive: true, required: true, stateIcons: { true: { class: "material-symbols-outlined", text: "star" }, false: { text: "star_border" } } },
        { type: "checkbox", name: "verified", title: "Verified", position: "right", stateIcons: { true: { text: "✓" }, false: { text: "○" } } }
      ] },
      { type: "field", inputType: "file", name: "single", label: "Single", appearance: "dropzone", accept: ".pdf,image/png" },
      { type: "field", inputType: "file", name: "many", label: "Many", appearance: "dropzone", multiple: true, accept: "image/*" },
      { type: "field", inputType: "select", name: "cities", label: "Cities", multiple: true, appearance: "dual-list", searchable: true, required: true, options: [
        { value: "paris", label: "Paris", selected: true },
        { value: "lyon", label: "Lyon" },
        { value: "lille", label: "Lille" }
      ] },
      { type: "field", inputType: "select", name: "places", label: "Places", multiple: true, appearance: "dual-list", options: [
        { value: "paris", label: "Paris" }
      ], services: [{ type: "checkbox", name: "preferred", title: "Preferred" }], period: true },
      { type: "field", inputType: "file", name: "served", label: "Served", appearance: "dropzone", services: [
        { type: "checkbox", name: "preferred", title: "Preferred" }
      ], period: { start: "2024-01-01" } },
      { type: "field", inputType: "checkbox", name: "servedSwitch", label: "Switch", appearance: "switch", checkboxLabel: "On", services: [
        { type: "checkbox", name: "preferred", title: "Preferred", position: "left" }
      ] }
    ]
  });
  form.addEventListener("change", () => { calls.changes += 1; });
  const beforeAdd = calls.global;
  form.querySelector("[data-repeater-add]").click();
  const afterAdd = calls.global;
  form.querySelector("[data-repeater-item] [data-marker]").click();
  const changesAfterMarker = calls.changes;
  form.querySelector("[data-repeater-remove]").click();
  const cleanupsAfterRemove = calls.cleanups;

  const mixed = form.querySelector('[name="mixed"]');
  const initialMixed = mixed.indeterminate;
  const clickAndSettle = async (element) => {
    element.click();
    await Promise.resolve();
  };
  mixed.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
  await Promise.resolve();
  const afterSpace = readForm(form).mixed;
  await clickAndSettle(mixed);
  const ignoredClick = readForm(form).mixed;
  await clickAndSettle(mixed);
  const afterClick = readForm(form).mixed;
  await clickAndSettle(mixed);
  const afterSecondClick = readForm(form).mixed;
  const invalidMixed = validateForm(form) === false;
  await clickAndSettle(mixed);
  const validMixed = validateForm(form);
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 20));
  const resetMixed = readForm(form).mixed;

  const enabled = form.querySelector('[name="enabled"]');
  enabled.checked = true;
  enabled.dispatchEvent(new Event("change", { bubbles: true }));
  const switchRole = enabled.getAttribute("role");
  const switchAria = enabled.getAttribute("aria-checked");
  const switchChecked = enabled.checked;

  const level = form.querySelector('[name="level"]');
  const levelRole = level.getAttribute("role");
  const levelAria = level.getAttribute("aria-checked");
  const levelBefore = readForm(form).level;
  level.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  await Promise.resolve();
  const levelAfter = readForm(form).level;
  const levelAriaAfter = level.getAttribute("aria-checked");
  level.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  await Promise.resolve();
  const levelBack = readForm(form).level;
  const statusLabel = () => form.querySelector('[data-field="status"] [data-checkbox-label]').textContent;
  const status = form.querySelector('[name="status"]');
  const statusInitial = statusLabel();
  await clickAndSettle(status);
  const statusActive = statusLabel();
  await clickAndSettle(status);
  const statusInactive = statusLabel();

  const emailRepeater = form.querySelector('[data-repeatable-field="emails"]');
  const preferences = () => [...emailRepeater.querySelectorAll('[data-field-service="preferred"]')];
  emailRepeater.querySelector("[data-repeatable-field-add]").click();
  const emailInputs = [...emailRepeater.querySelectorAll('input[type="email"]')];
  emailInputs[0].value = "first@example.com";
  emailInputs[1].value = "second@example.com";
  const initialPreferences = readForm(form).emails.map(item => item.preferred);
  preferences()[1].click();
  const secondPreferred = readForm(form).emails.map(item => item.preferred);
  preferences()[1].click();
  const requiredPreference = readForm(form).emails.map(item => item.preferred);
  const combinedValue = readForm(form).emails[1];
  emailRepeater.querySelectorAll("[data-repeatable-field-remove]")[1].click();
  const afterPreferredRemoval = readForm(form).emails.map(item => item.preferred);
  emailRepeater.querySelector("[data-repeatable-field-add]").click();
  const afterEmailAdd = readForm(form).emails.map(item => item.preferred);
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 20));
  const resetPreferences = readForm(form).emails.map(item => item.preferred);
  const preferredIcon = emailRepeater.querySelector(".jdf-service-icon-true");
  const preferredService = emailRepeater.querySelector(".jdf-field-service");

  const pdf = new File(["pdf"], "notes.pdf", { type: "application/pdf" });
  const png = new File(["png"], "picture.png", { type: "image/png" });
  const text = new File(["text"], "notes.txt", { type: "text/plain" });
  const singleTransfer = new DataTransfer();
  singleTransfer.items.add(text);
  singleTransfer.items.add(pdf);
  const singleZone = form.querySelector('[data-field="single"] [data-dropzone]');
  const changesBeforeDrop = calls.changes;
  singleZone.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: singleTransfer }));
  const singleFile = readForm(form).single;
  const singleChanges = calls.changes - changesBeforeDrop;
  const manyTransfer = new DataTransfer();
  manyTransfer.items.add(png);
  manyTransfer.items.add(pdf);
  const manyZone = form.querySelector('[data-field="many"] [data-dropzone]');
  manyZone.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: manyTransfer }));
  const manyNames = readForm(form).many.map((file) => file.name);
  manyZone.querySelector("button").click();
  const manyAfterRemove = readForm(form).many;

  const available = form.querySelector("[data-available-list]");
  const changesBeforeAdd = calls.changes;
  available.querySelector('[value="lyon"]').dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  const afterOne = readForm(form).cities;
  const addChanges = calls.changes - changesBeforeAdd;
  form.querySelector("[data-list-search]").value = "lil";
  form.querySelector("[data-list-search]").dispatchEvent(new Event("input", { bubbles: true }));
  form.querySelector("[data-dual-add-all]").click();
  const afterFiltered = readForm(form).cities;
  form.querySelector("[data-selected-list]").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  const entered = readForm(form).cities;
  form.querySelector("[data-dual-remove-all] .jdf-dual-caret").click();
  const invalidCities = validateForm(form) === false;
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 20));
  const resetCities = readForm(form).cities;

  const servedFileType = form.querySelector('[data-field="served"] [data-dropzone-input]').type;
  const servedSwitch = form.querySelector('[data-field="servedSwitch"] input[type="checkbox"]:not([data-field-service])');
  const servedSwitchRole = servedSwitch.getAttribute("role");
  const servedServiceRole = form.querySelector('[data-field="servedSwitch"] [data-field-service]').getAttribute("role");
  const placesMultiple = form.querySelector('[data-field="places"] select.jdf-dual-native').multiple;

  const localForm = renderForm(document.querySelector("#local"), {
    fields: [{ type: "field", inputType: "text", name: "note", label: "Note", widget: "marker" }]
  }, {
    widgets: {
      marker: {
        mount(context) {
          calls.local += 1;
          context.host.dataset.local = "true";
          return () => { calls.cleanups += 1; };
        }
      }
    }
  });

  const cleanupsBeforeDestroy = calls.cleanups;
  destroyForm(form);
  let repeated = true;
  try { destroyForm(form); } catch { repeated = false; }
  document.querySelector("#out").textContent = JSON.stringify({
    beforeAdd,
    afterAdd,
    changesAfterMarker,
    cleanupsAfterRemove,
    initialMixed,
    afterSpace,
    ignoredClick,
    afterClick,
    afterSecondClick,
    invalidMixed,
    validMixed,
    resetMixed,
    switchRole,
    switchAria,
    switchChecked,
    levelRole,
    levelAria,
    levelBefore,
    levelAfter,
    levelAriaAfter,
    levelBack,
    statusInitial,
    statusActive,
    statusInactive,
    initialPreferences,
    secondPreferred,
    requiredPreference,
    afterPreferredRemoval,
    afterEmailAdd,
    resetPreferences,
    combinedValue,
    preferredIconClass: preferredIcon.className,
    preferredIconText: preferredIcon.textContent,
    preferredTitle: preferredService.title,
    singleName: singleFile && singleFile.name,
    singleChanges,
    manyNames,
    manyAfterRemove,
    afterOne,
    addChanges,
    afterFiltered,
    entered,
    resetCities,
    invalidCities,
    servedFileType,
    servedSwitchRole,
    servedServiceRole,
    placesMultiple,
    local: calls.local,
    localMarker: localForm.querySelector("[data-widget]").dataset.local,
    cleanupsBeforeDestroy,
    cleanups: calls.cleanups,
    repeated,
    binary: readForm(localForm).note
  });
  resetFormConfiguration();
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("widgets mount, update values and clean up", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-widgets-"));
  const file = resolve(directory, "widgets.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href, { budget: 8000 });
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.beforeAdd, 2);
    assert.equal(result.afterAdd, 3);
    assert.equal(result.changesAfterMarker, 1);
    assert.equal(result.cleanupsAfterRemove, 1);
    assert.equal(result.initialMixed, true);
    assert.equal(result.afterSpace, true);
    assert.equal(result.ignoredClick, true);
    assert.equal(result.afterClick, false);
    assert.equal(result.afterSecondClick, null);
    assert.equal(result.invalidMixed, true);
    assert.equal(result.validMixed, true);
    assert.equal(result.resetMixed, null);
    assert.equal(result.switchRole, "switch");
    assert.equal(result.switchAria, "true");
    assert.equal(result.switchChecked, true);
    assert.equal(result.levelRole, "switch");
    assert.equal(result.levelAria, "mixed");
    assert.equal(result.levelBefore, null);
    assert.equal(result.levelAfter, true);
    assert.equal(result.levelAriaAfter, "true");
    assert.equal(result.levelBack, null);
    assert.equal(result.statusInitial, "Neutre");
    assert.equal(result.statusActive, "Actif");
    assert.equal(result.statusInactive, "Inactif");
    assert.deepEqual(result.initialPreferences, [true, false]);
    assert.deepEqual(result.secondPreferred, [false, true]);
    assert.deepEqual(result.requiredPreference, [false, true]);
    assert.deepEqual(result.afterPreferredRemoval, [true]);
    assert.deepEqual(result.afterEmailAdd, [true, false]);
    assert.deepEqual(result.resetPreferences, [true, false]);
    assert.deepEqual(result.combinedValue, { email: "second@example.com", preferred: true, verified: false });
    assert.match(result.preferredIconClass, /material-symbols-outlined/);
    assert.equal(result.preferredIconText, "star");
    assert.equal(result.preferredTitle, "Preferred");
    assert.equal(result.singleName, "notes.pdf");
    assert.equal(result.singleChanges, 1);
    assert.deepEqual(result.manyNames, ["picture.png"]);
    assert.deepEqual(result.manyAfterRemove, []);
    assert.deepEqual(result.afterOne, ["paris", "lyon"]);
    assert.equal(result.addChanges, 1);
    assert.deepEqual(result.afterFiltered, ["paris", "lyon", "lille"]);
    assert.deepEqual(result.entered, ["paris", "lyon", "lille"]);
    assert.deepEqual(result.resetCities, ["paris"]);
    assert.equal(result.invalidCities, true);
    assert.equal(result.servedFileType, "file");
    assert.equal(result.servedSwitchRole, "switch");
    assert.equal(result.servedServiceRole, null);
    assert.equal(result.placesMultiple, true);
    assert.equal(result.local, 1);
    assert.equal(result.localMarker, "true");
    assert.equal(result.repeated, true);
    assert.ok(result.cleanups > result.cleanupsBeforeDestroy);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function fieldPage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { renderForm } from "${sourceUrl}";

const errors = [];
window.addEventListener("error", (event) => errors.push(event.message));
const records = [];
const ids = new WeakMap();
let nextId = 1;
let cleanups = 0;
const idOf = (field) => {
  if (!ids.has(field)) ids.set(field, nextId++);
  return ids.get(field);
};

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "select", name: "city", label: "Ville", widget: "probe", options: [
        { value: "paris", label: "Paris" }
      ] },
      { type: "field", inputType: "text", name: "note", label: "Note", widget: "probe", placeholder: "Écrire" },
      { type: "field", inputType: "text", name: "tag", label: "Tag", widget: "probe", repeatable: true, minItems: 1, value: "alpha" }
    ]
  }, {
    widgets: {
      probe: {
        mount(context) {
          const field = context.field;
          records.push({
            name: field.name,
            inputType: field.inputType,
            label: field.label,
            value: field.value ?? null,
            option: field.options?.[0]?.value ?? null,
            id: idOf(field)
          });
          return () => { cleanups += 1; };
        }
      }
    }
  });
  const repeatable = form.querySelector('[data-repeatable-field="tag"]');
  repeatable.querySelector("[data-repeatable-field-add]").click();
  repeatable.querySelector("[data-repeatable-field-add]").click();
  const beforeCleanup = cleanups;
  [...repeatable.querySelectorAll("[data-repeatable-field-remove]")].at(-1).click();
  document.querySelector("#out").textContent = JSON.stringify({ errors, records, beforeCleanup, cleanups });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("custom widgets receive the rendered field config", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-widget-field-"));
  const file = resolve(directory, "widget-field.html");
  try {
    await writeFile(file, fieldPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.errors, []);
    assert.equal(result.records[0].name, "city");
    assert.equal(result.records[0].inputType, "select");
    assert.equal(result.records[0].label, "Ville");
    assert.equal(result.records[0].option, "paris");
    assert.equal(result.records[1].name, "note");
    assert.equal(result.records[1].inputType, "text");
    assert.equal(result.records[1].label, "Note");
    assert.notEqual(result.records[0].id, result.records[1].id);
    assert.equal(result.records[2].name, "tag");
    assert.equal(result.records[2].value, "alpha");
    assert.equal(result.records[3].value, "");
    assert.equal(result.records[4].value, "");
    assert.equal(result.records[3].id, result.records[4].id);
    assert.notEqual(result.records[2].id, result.records[3].id);
    assert.equal(result.cleanups, result.beforeCleanup + 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("list widgets and custom templates host service zones and repeatable actions", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-widget-slots-"));
  const file = resolve(directory, "slots.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  const base = pathToFileURL(resolve(root, "packages/core/src/base.css")).href;
  const html = theme => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${base}"><link rel="stylesheet" href="${theme}">
<style>.jdf-form { width: 800px }</style><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${source}";
try {
  const services = [
    { type: "checkbox", name: "left", title: "Left", position: "left" },
    { type: "checkbox", name: "right", title: "Right", position: "right", verticalPosition: "bottom" }
  ];
  const options = [{ value: "a", label: "A", selected: true }, { value: "b", label: "B" }];
  const field = { type: "field", inputType: "select", multiple: true, options, services, period: true };
  const slotControl = ({ attributes, renderServiceSlots }) => {
    const slots = renderServiceSlots?.();
    return '<span data-custom-surface>' + (slots?.left || "") + '<input type="text"' + attributes + '>' + (slots?.right || "") + '</span>';
  };
  const form = renderForm(document.querySelector("#app"), { fields: [
    { ...field, name: "native", label: "Native", repeatable: true, minItems: 1 },
    { ...field, name: "dual", label: "Dual", appearance: "dual-list", repeatable: true, minItems: 1 },
    { ...field, name: "singleDual", label: "Single", appearance: "dual-list" },
    { type: "field", inputType: "select", name: "noServices", label: "No services", multiple: true, appearance: "dual-list", options, repeatable: true,
      availableLabel: "Available options with a long title", selectedLabel: "Selected options with a long title" },
    { type: "field", inputType: "text", name: "widget", label: "Widget", widget: "slots", repeatable: true, services },
    { type: "field", inputType: "number", name: "template", label: "Template", repeatable: true, services }
  ] }, {
    widgets: { slots: { render: slotControl, mount() {} } },
    templates: { number: slotControl }
  });
  const repeat = name => form.querySelector('[data-repeatable-field="' + name + '"]');
  const item = name => repeat(name).querySelector("[data-repeatable-field-item]");
  const inspect = (host, selector) => {
    const surface = host.querySelector(selector);
    const left = surface.querySelector(":scope > .jdf-combined-services-left");
    const right = surface.querySelector(":scope > .jdf-combined-services-right");
    const order = right.querySelector(".jdf-move");
    const remove = right.querySelector("[data-repeatable-field-remove]");
    const box = element => element.getBoundingClientRect();
    return {
      inside: surface.contains(left.querySelector('[data-field-service="left"]'))
        && surface.contains(right.querySelector('[data-field-service="right"]'))
        && surface.contains(order) && surface.contains(remove),
      noOuterFrame: !surface.closest(".jdf-control-frame"),
      periodBelow: box(host.querySelector(".jdf-period")).top >= box(surface).bottom - 1,
      top: Math.abs(box(order).top - box(right).top) <= 1.5,
      bottom: Math.abs(box(remove).bottom - box(right).bottom) <= 1.5
    };
  };
  repeat("native").querySelector("[data-repeatable-field-add]").click();
  repeat("dual").querySelector("[data-repeatable-field-add]").click();
  const native = item("native");
  const dual = item("dual");
  const before = { native: inspect(native, ".jdf-multiselect"), dual: inspect(dual, ".jdf-dual") };
  repeat("dual").querySelectorAll("[data-repeatable-field-remove]")[1].click();
  const single = form.querySelector('[data-field="singleDual"] .jdf-dual');
  const singleInside = Boolean(single.querySelector(':scope > .jdf-combined-services-left [data-field-service="left"]'))
    && Boolean(single.querySelector(':scope > .jdf-combined-services-right [data-field-service="right"]'))
    && !single.closest(".jdf-control-frame");
  const noServices = item("noServices").querySelector(".jdf-dual");
  const actionsOnly = Boolean(noServices.querySelector(":scope > .jdf-combined-services-right [data-repeatable-field-remove]"));
  noServices.style.width = "260px";
  const alignedHeadings = [dual.querySelector(".jdf-dual"), single, noServices].every(surface => {
    const headings = [...surface.querySelectorAll(".jdf-dual-heading")];
    const centers = headings.map(heading => {
      const label = heading.querySelector(":scope > span").getBoundingClientRect();
      const button = heading.querySelector("button").getBoundingClientRect();
      const caret = heading.querySelector(".jdf-dual-caret").getBoundingClientRect();
      return {
        aligned: Math.abs((label.top + label.bottom - caret.top - caret.bottom) / 2) <= 1
          && Math.abs((button.left + button.right - caret.left - caret.right) / 2) <= 1,
        separate: label.right <= button.left || button.right <= label.left,
        y: (label.top + label.bottom) / 2
      };
    });
    return centers.length === 2 && centers.every(center => center.aligned && center.separate)
      && Math.abs(centers[0].y - centers[1].y) <= 1;
  });
  const transparentSelect = getComputedStyle(native.querySelector(".jdf-multiselect > select")).backgroundColor === "rgba(0, 0, 0, 0)";
  const nativeLabel = native.querySelector(".jdf-multiselect > select").getAttribute("aria-label");
  const disabledAtMinimum = dual.querySelector("[data-repeatable-field-remove]").disabled;
  repeat("dual").querySelector("[data-repeatable-field-add]").click();
  const dualItems = repeat("dual").querySelectorAll("[data-repeatable-field-item]");
  dualItems[0].querySelector("[data-dual-add-all] .jdf-dual-caret").click();
  const enabledAfterPaint = !dualItems[0].querySelector("[data-repeatable-field-remove]").disabled
    && dualItems[0].querySelector("[data-repeatable-field-up]").disabled;
  dualItems[0].querySelector('[data-field-service="left"]').click();
  dualItems[1].querySelector("[data-repeatable-field-up]").click();
  const moved = readForm(form).dual.map(value => ({ value: value.value, left: value.left }));
  repeat("dual").querySelector("[data-repeatable-field-remove]").click();
  const remaining = readForm(form).dual.length;
  const slotsInside = ["widget", "template"].every(name => {
    const surface = item(name).querySelector("[data-custom-surface]");
    return surface.querySelectorAll("[data-field-service]").length === 2
      && Boolean(surface.querySelector("[data-repeatable-field-remove]"))
      && Boolean(surface.querySelector("[data-repeatable-field-up]"));
  });
  document.querySelector("#out").textContent = JSON.stringify({ before, singleInside, actionsOnly, transparentSelect,
    disabledAtMinimum, enabledAfterPaint, moved, remaining, slotsInside, nativeLabel, alignedHeadings });
} catch (error) { document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack }); }
</script>`;
  try {
    for (const name of ["default", "glass"]) {
      const theme = pathToFileURL(resolve(root, `packages/core/src/themes/${name}.css`)).href;
      await writeFile(file, html(theme));
      const stdout = await runBrowser(executable, pathToFileURL(file).href);
      const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
      assert.ok(match, stdout);
      const result = JSON.parse(match[1]);
      assert.equal(result.error, undefined, result.stack || result.error);
      for (const [field, check] of Object.entries(result.before)) {
        assert.deepEqual(check, { inside: true, noOuterFrame: true, periodBelow: true, top: true, bottom: true }, `${name}: ${field}`);
      }
      assert.equal(result.singleInside, true);
      assert.equal(result.actionsOnly, true);
      assert.equal(result.transparentSelect, true);
      assert.equal(result.nativeLabel, "Native");
      assert.equal(result.alignedHeadings, true, name);
      assert.equal(result.disabledAtMinimum, true);
      assert.equal(result.enabledAfterPaint, true);
      assert.deepEqual(result.moved, [{ value: [], left: false }, { value: ["a", "b"], left: true }]);
      assert.equal(result.remaining, 1);
      assert.equal(result.slotsInside, true);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
