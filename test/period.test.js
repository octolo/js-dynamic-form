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
<div id="field"></div>
<pre id="out"></pre>
<script type="module">
import { createField, readForm, renderForm, validateForm, writeForm } from "${sourceUrl}";

const errors = [];
window.addEventListener("error", (event) => {
  errors.push(event.message);
});

try {
  const detached = createField({
    type: "field",
    inputType: "text",
    name: "role",
    label: "Fonction",
    period: true
  });
  detached.mount(document.querySelector("#field"));
  const detachedControl = detached.control?.type === "text" && !detached.control.hasAttribute("data-period-value");

  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "text", name: "role", label: "Fonction", value: "Directrice", period: { start: "2024-01-01", max: "2030-01-01" } },
      { type: "field", inputType: "email", name: "email", label: "Email", required: true, value: "ada@exemple.fr", period: true },
      { type: "field", inputType: "text", name: "note", label: "Note", required: true, value: "ok", period: { required: false } },
      {
        type: "field",
        inputType: "email",
        name: "emails",
        label: "Emails",
        repeatable: true,
        minItems: 1,
        valueKey: "email",
        value: "ada@exemple.fr",
        period: { start: "2024-01-01", end: "2024-06-01" },
        services: [{ type: "checkbox", name: "preferred", title: "Préféré", checked: true }]
      },
      { type: "field", inputType: "text", name: "plain", label: "Libre", value: "seul" }
    ]
  });

  const initial = readForm(form);
  const role = form.querySelector('[data-field="role"]');
  const roleEnd = role.querySelector("[data-range-end]");
  const roleStart = role.querySelector("[data-range-start]");
  roleEnd.value = "2023-12-01";
  roleEnd.dispatchEvent(new Event("input", { bubbles: true }));
  const orderMessage = form.querySelector('[name="role.period"]').validationMessage;
  const invalidOrder = !validateForm(form);
  roleEnd.value = "2024-12-01";
  roleEnd.dispatchEvent(new Event("input", { bubbles: true }));
  const bounded = { startMax: roleStart.max, endMin: roleEnd.min, role: readForm(form).role };
  roleEnd.value = "";
  roleEnd.dispatchEvent(new Event("input", { bubbles: true }));
  const openEnded = readForm(form).role;

  const email = form.querySelector('[data-field="email"]');
  const emailStart = email.querySelector("[data-range-start]");
  const emailEnd = email.querySelector("[data-range-end]");
  const missingStart = !validateForm(form);
  const missingMessage = form.querySelector('[name="email.period"]').validationMessage;
  emailEnd.value = "2024-03-01";
  emailEnd.dispatchEvent(new Event("input", { bubbles: true }));
  const endWithoutStart = form.querySelector('[name="email.period"]').validationMessage;
  emailStart.value = "2024-02-01";
  emailStart.dispatchEvent(new Event("input", { bubbles: true }));
  const validEmail = validateForm(form);
  const emailValue = readForm(form).email;

  writeForm(form, {
    role: { value: "Présidente", start: "2025-01-01", end: null }
  });
  const written = readForm(form).role;
  form.querySelector('[data-repeatable-field="emails"] [data-repeatable-field-add]').click();
  const added = readForm(form).emails;
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 20));
  const resetRole = readForm(form).role;
  detached.destroy();

  document.querySelector("#out").textContent = JSON.stringify({
    errors,
    detachedControl,
    initial,
    orderMessage,
    invalidOrder,
    bounded,
    openEnded,
    missingStart,
    missingMessage,
    endWithoutStart,
    validEmail,
    emailValue,
    written,
    added,
    resetRole
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("period returns a dictionary and keeps the end optional", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-period-"));
  const file = resolve(directory, "period.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.errors, []);
    assert.equal(result.detachedControl, true);
    assert.deepEqual(result.initial.role, { value: "Directrice", start: "2024-01-01", end: null });
    assert.deepEqual(result.initial.email, { value: "ada@exemple.fr", start: null, end: null });
    assert.deepEqual(result.initial.note, { value: "ok", start: null, end: null });
    assert.deepEqual(result.initial.emails, [{
      email: "ada@exemple.fr",
      preferred: true,
      start: "2024-01-01",
      end: "2024-06-01"
    }]);
    assert.equal(result.initial.plain, "seul");
    assert.match(result.orderMessage, /fin/);
    assert.equal(result.invalidOrder, true);
    assert.equal(result.bounded.startMax, "2024-12-01");
    assert.equal(result.bounded.endMin, "2024-01-01");
    assert.deepEqual(result.bounded.role, { value: "Directrice", start: "2024-01-01", end: "2024-12-01" });
    assert.deepEqual(result.openEnded, { value: "Directrice", start: "2024-01-01", end: null });
    assert.equal(result.missingStart, true);
    assert.match(result.missingMessage, /début/);
    assert.match(result.endWithoutStart, /début/);
    assert.equal(result.validEmail, true);
    assert.deepEqual(result.emailValue, { value: "ada@exemple.fr", start: "2024-02-01", end: "2024-03-01" });
    assert.deepEqual(result.written, { value: "Présidente", start: "2025-01-01", end: null });
    assert.equal(result.added.length, 2);
    assert.deepEqual(result.added[1], { email: "", preferred: false, start: null, end: null });
    assert.deepEqual(result.resetRole, { value: "Directrice", start: "2024-01-01", end: null });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("services and repeatable actions stay on their configured sides with periods and widgets", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-layout-"));
  const file = resolve(directory, "layout.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  const base = pathToFileURL(resolve(root, "packages/core/src/base.css")).href;
  const theme = pathToFileURL(resolve(root, "packages/core/src/themes/default.css")).href;
  const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${base}"><link rel="stylesheet" href="${theme}">
<style>.jdf-form { width: 800px }</style><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${source}";
try {
  const services = [
    { type: "checkbox", name: "left", title: "Left", position: "left" },
    { type: "checkbox", name: "right", title: "Right", position: "right" }
  ];
  const common = { type: "field", label: "Field", services, period: true };
  const form = renderForm(document.querySelector("#app"), { fields: [
    { ...common, name: "text", inputType: "text", repeatable: true, minItems: 1, orderPosition: "left", removePosition: "right" },
    { ...common, name: "textarea", inputType: "textarea", repeatable: true, minItems: 2, orderPosition: "right", removePosition: "left" },
    { ...common, name: "multiple", inputType: "select", multiple: true, options: [{ value: "a", label: "A" }] },
    { ...common, name: "dual", inputType: "select", multiple: true, appearance: "dual-list", options: [{ value: "a", label: "A" }] },
    { ...common, name: "drop", inputType: "file", appearance: "dropzone" },
    { ...common, name: "check", inputType: "checkbox" },
    { ...common, name: "radio", inputType: "radio", options: [{ value: "a", label: "A" }] },
    { ...common, name: "custom", inputType: "text", widget: "custom" },
    { ...common, name: "phone", inputType: "text", format: "phone" },
    { ...common, name: "otp", inputType: "text", appearance: "otp", length: 4 },
    { ...common, name: "address", inputType: "address", url: "https://example.invalid/address" },
    { ...common, name: "selectapi", inputType: "selectapi", options: [{ value: "a", label: "A" }] },
    { ...common, name: "password", inputType: "password", revealable: true },
    { ...common, name: "trigger", inputType: "trigger", repeatable: true, minItems: 1, removePosition: "left", orderPosition: "right", value: "Note" },
    { type: "field", name: "amount", inputType: "text", format: "currency", currency: "USD", unitPosition: "left", value: "12" },
    { type: "field", name: "percent", inputType: "text", format: "percent", unitPosition: "right", value: "20" },
    { type: "field", name: "locked", inputType: "text", repeatable: true, minItems: 2, disabled: true, services },
    { type: "repeater", name: "rows", minItems: 2, orderPosition: "right", removePosition: "left", form: { fields: [
      { type: "field", inputType: "text", name: "item", period: true }
    ] } }
  ] }, { widgets: { custom: { render: ({ attributes }) => '<textarea' + attributes + '></textarea>', mount() {} } } });
  const box = (el) => el.getBoundingClientRect();
  const sideChecks = (host) => {
    const row = host.querySelector(".jdf-combined-row, .jdf-list-surface, .jdf-address-search, .jdf-phone, .jdf-password-control, .jdf-otp, .jdf-select-api-control, .jdf-dropzone, .jdf-autocomplete");
    const content = [...row.children].filter(element =>
      !element.classList.contains("jdf-combined-services")
      && !element.matches(".jdf-phone-menu, .jdf-otp-native, .jdf-autocomplete-options, .jdf-dropzone-input, input[type=hidden], .jdf-dual-native, [data-dual-status]")
    );
    const main = row.querySelector(":scope > .jdf-dual-available") || content[0];
    const mainRight = row.querySelector(":scope > .jdf-dual-selected") || content.at(-1) || main;
    const left = row.querySelector(":scope > .jdf-combined-services-left");
    const right = row.querySelector(":scope > .jdf-combined-services-right");
    const period = host.querySelector(".jdf-period");
    return {
      left: box(left).right <= box(main).left + 1,
      right: box(right).left >= box(mainRight).right - 1,
      period: box(period).top >= box(row).bottom - 1,
      leftService: Boolean(left.querySelector('[data-field-service="left"]')),
      rightService: Boolean(right.querySelector('[data-field-service="right"]'))
    };
  };
  const names = ["text", "textarea", "multiple", "dual", "drop", "check", "radio", "custom", "phone", "otp", "address", "selectapi", "password"];
  const checks = Object.fromEntries(names.map(name => {
    const host = form.querySelector('[data-repeatable-field="' + name + '"] [data-repeatable-field-item]') || form.querySelector('[data-field="' + name + '"]');
    return [name, sideChecks(host)];
  }));
  const textarea = form.querySelector('[data-repeatable-field="textarea"] [data-repeatable-field-item]');
  const left = textarea.querySelector(".jdf-combined-services-left");
  const right = textarea.querySelector(".jdf-combined-services-right");
  const actionSides = {
    removeLeft: Boolean(left.querySelector("[data-repeatable-field-remove]")),
    orderRight: Boolean(right.querySelector("[data-repeatable-field-up]")),
    vertical: box(right.querySelector(".jdf-move [data-repeatable-field-up]")).bottom <= box(right.querySelector(".jdf-move [data-repeatable-field-down]")).top + 1
  };
  const checkHost = form.querySelector('[data-field="check"]');
  checkHost.querySelector(".jdf-combined-services-left label").click();
  const checkboxValue = readForm(form).check;
  const trigger = form.querySelector('[data-repeatable-field="trigger"] [data-repeatable-field-item]');
  let triggerEvents = 0;
  form.addEventListener("jdf-trigger", () => { triggerEvents += 1; });
  trigger.querySelector(".jdf-combined-services-left label").click();
  const triggerRow = trigger.querySelector(".jdf-combined-row");
  const triggerChecks = {
    period: box(trigger.querySelector(".jdf-period")).top >= box(triggerRow).bottom - 1,
    removeLeft: Boolean(triggerRow.querySelector(":scope > .jdf-combined-services-left [data-repeatable-field-remove]")),
    orderRight: Boolean(triggerRow.querySelector(":scope > .jdf-combined-services-right [data-repeatable-field-up]")),
    serviceClicked: readForm(form).trigger[0].left,
    triggerEvents
  };
  form.querySelector('[data-repeatable-field="text"] [data-repeatable-field-add]').click();
  const textItems = form.querySelectorAll('[data-repeatable-field="text"] [data-repeatable-field-item]');
  textItems[0].querySelector('input[type="text"]:not([data-period-value])').value = "first";
  textItems[1].querySelector('input[type="text"]:not([data-period-value])').value = "second";
  textItems[1].querySelector("[data-repeatable-field-up]").click();
  const reordered = readForm(form).text.map(item => item.value);
  form.querySelector('[data-repeatable-field="text"] [data-repeatable-field-remove]').click();
  const removed = readForm(form).text.map(item => item.value);
  const repeater = form.querySelector('[data-repeater="rows"] [data-repeater-item]');
  const repeaterSides = {
    removeLeft: Boolean(repeater.querySelector(":scope > .jdf-combined-services-left [data-repeater-remove]")),
    orderRight: Boolean(repeater.querySelector(":scope > .jdf-combined-services-right [data-repeater-up]"))
  };
  const unitLeft = form.querySelector('[data-field="amount"] .jdf-unit');
  const unitRight = form.querySelector('[data-field="percent"] .jdf-unit');
  document.querySelector("#out").textContent = JSON.stringify({
    checks, actionSides, checkboxValue, triggerChecks, reordered, removed, repeaterSides,
    units: [box(unitLeft.querySelector(".jdf-unit-mark")).right <= box(unitLeft.querySelector("input")).left + 1,
      box(unitRight.querySelector(".jdf-unit-mark")).left >= box(unitRight.querySelector("input")).right - 1],
    values: [readForm(form).amount, readForm(form).percent],
    locked: [...form.querySelectorAll('[data-repeatable-field="locked"] [data-repeatable-field-item] button, [data-repeatable-field="locked"] [data-field-service]')].every(control => control.disabled)
  });

} catch (error) { document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack }); }
</script>`;
  try {
    await writeFile(file, html);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    for (const [name, check] of Object.entries(result.checks)) {
      assert.deepEqual(check, { left: true, right: true, period: true, leftService: true, rightService: true }, name);
    }
    assert.deepEqual(result.actionSides, { removeLeft: true, orderRight: true, vertical: true });
    assert.deepEqual(result.checkboxValue, { value: false, left: true, right: false, start: null, end: null });
    assert.deepEqual(result.triggerChecks, { period: true, removeLeft: true, orderRight: true, serviceClicked: true, triggerEvents: 0 });
    assert.deepEqual(result.reordered, ["second", "first"]);
    assert.deepEqual(result.removed, ["first"]);
    assert.deepEqual(result.repeaterSides, { removeLeft: true, orderRight: true });
    assert.deepEqual(result.units, [true, true]);
    assert.deepEqual(result.values, ["12", "20"]);
    assert.equal(result.locked, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("vertical service and action positions align to the control without covering the period", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-vertical-"));
  const file = resolve(directory, "vertical.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  const base = pathToFileURL(resolve(root, "packages/core/src/base.css")).href;
  const theme = pathToFileURL(resolve(root, "packages/core/src/themes/default.css")).href;
  const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${base}"><link rel="stylesheet" href="${theme}">
<style>.jdf-form { width: 800px }</style><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${source}";
try {
  const services = [
    { type: "checkbox", name: "bottom", title: "Bottom", position: "right", verticalPosition: "bottom" },
    { type: "checkbox", name: "top", title: "Top", position: "right", verticalPosition: "top" },
    { type: "checkbox", name: "bottom2", title: "Bottom 2", position: "right", verticalPosition: "bottom" }
  ];
  const common = { type: "field", label: "Test", services, period: true };
  const form = renderForm(document.querySelector("#app"), { fields: [
    { ...common, name: "note", inputType: "textarea", rows: 14, repeatable: true, minItems: 1,
      orderPosition: "left", orderVerticalPosition: "top", removePosition: "left", removeVerticalPosition: "bottom" },
    { type: "field", name: "defaultNote", inputType: "textarea", label: "Default", rows: 12, repeatable: true, period: true },
    { type: "field", name: "opposite", inputType: "textarea", label: "Opposite", rows: 12, repeatable: true,
      orderPosition: "left", removePosition: "right" },
    { type: "field", name: "override", inputType: "textarea", label: "Override", rows: 12, repeatable: true,
      orderVerticalPosition: "bottom", removeVerticalPosition: "top" },
    { type: "field", name: "singleLine", inputType: "text", label: "Short", repeatable: true },
    { ...common, name: "multiple", inputType: "select", multiple: true, size: 12, options: [{ value: "a", label: "A" }] },
    { ...common, name: "dual", inputType: "select", multiple: true, appearance: "dual-list", options: [{ value: "a", label: "A" }] },
    { ...common, name: "custom", inputType: "text", widget: "tall" },
    { ...common, name: "trigger", inputType: "trigger", repeatable: true, minItems: 1, previewLines: 10,
      value: "A long preview with enough content to wrap over multiple lines in a narrow field." },
    { type: "repeater", name: "rows", minItems: 1, orderPosition: "left", orderVerticalPosition: "top",
      removePosition: "left", form: { fields: [
        { type: "field", inputType: "textarea", rows: 12, name: "body" }
      ] } }
  ] }, { widgets: { tall: { render: ({ attributes }) => '<textarea rows="12"' + attributes + '></textarea>', mount() {} } } });
  const rect = element => element.getBoundingClientRect();
  const close = (a, b) => Math.abs(a - b) <= 1.5;
  const inspect = host => {
    const row = host.querySelector(".jdf-combined-row, .jdf-list-surface");
    const right = row.querySelector(":scope > .jdf-combined-services-right");
    const top = right.querySelector('[data-field-service="top"]').closest("label");
    const bottoms = [...right.querySelectorAll('[data-vertical-position="bottom"]')];
    return {
      top: close(rect(top).top, rect(right).top),
      bottom: close(rect(bottoms.at(-1)).bottom, rect(right).bottom),
      consecutive: close(rect(bottoms[0]).bottom, rect(bottoms[1]).top),
      ordered: [...right.querySelectorAll("[data-field-service]")].map(input => input.dataset.fieldService),
      period: rect(host.querySelector(".jdf-period")).top >= rect(row).bottom - 1
    };
  };
  for (const name of ["note", "defaultNote", "opposite", "override", "singleLine"]) {
    form.querySelector('[data-repeatable-field="' + name + '"] [data-repeatable-field-add]').click();
  }
  form.querySelector('[data-repeater="rows"] [data-repeater-add]').click();
  const note = form.querySelector('[data-repeatable-field="note"] [data-repeatable-field-item]');
  const left = note.querySelector(".jdf-combined-services-left");
  const row = note.querySelector(".jdf-combined-row");
  const actions = {
    top: close(rect(left.querySelector(".jdf-move")).top, rect(row).top),
    bottom: close(rect(left.querySelector("[data-repeatable-field-remove]")).bottom, rect(row).bottom)
  };
  const actionPosition = name => {
    const host = form.querySelector('[data-repeatable-field="' + name + '"] [data-repeatable-field-item]');
    const frame = host.querySelector(".jdf-combined-row");
    const order = host.querySelector(".jdf-move");
    const remove = host.querySelector("[data-repeatable-field-remove]");
    return {
      orderTop: close(rect(order).top, rect(frame).top),
      orderBottom: close(rect(order).bottom, rect(frame).bottom),
      removeTop: close(rect(remove).top, rect(frame).top),
      removeBottom: close(rect(remove).bottom, rect(frame).bottom),
      horizontal: close(rect(order).top, rect(remove).top) && rect(order).right <= rect(remove).left + 1
    };
  };
  const defaults = actionPosition("defaultNote");
  const opposite = actionPosition("opposite");
  const override = actionPosition("override");
  const singleLine = actionPosition("singleLine");
  const repeater = form.querySelector("[data-repeater-item]");
  const repeaterSide = repeater.querySelector(":scope > .jdf-combined-services-left");
  const repeaterActions = {
    top: close(rect(repeaterSide.querySelector(".jdf-move")).top, rect(repeaterSide).top),
    bottom: close(rect(repeaterSide.querySelector("[data-repeater-remove]")).bottom, rect(repeaterSide).bottom)
  };
  const trigger = form.querySelector('[data-repeatable-field="trigger"] [data-repeatable-field-item]');
  const triggerGroup = trigger.querySelector(".jdf-combined-services-right");
  const triggerSharing = Boolean(triggerGroup.querySelector('[data-field-service="top"]') && triggerGroup.querySelector("[data-repeatable-field-remove]"));
  const checks = {
    note: inspect(note),
    multiple: inspect(form.querySelector('[data-field="multiple"]')),
    dual: inspect(form.querySelector('[data-field="dual"]')),
    custom: inspect(form.querySelector('[data-field="custom"]'))
  };
  note.querySelector('[data-field-service="bottom"]').click();
  const items = form.querySelectorAll('[data-repeatable-field="note"] [data-repeatable-field-item]');
  items[1].querySelector("[data-repeatable-field-up]").click();
  const moved = readForm(form).note.map(value => value.bottom);
  form.querySelector('[data-repeatable-field="note"] [data-repeatable-field-remove]').click();
  const remaining = readForm(form).note.length;
  document.querySelector("#out").textContent = JSON.stringify({ actions, defaults, opposite, override, singleLine, repeaterActions, triggerSharing, checks, moved, remaining });
} catch (error) { document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack }); }
</script>`;
  try {
    await writeFile(file, html);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.actions, { top: true, bottom: true });
    assert.deepEqual(result.defaults, { orderTop: true, orderBottom: false, removeTop: false, removeBottom: true, horizontal: false });
    assert.deepEqual(result.opposite, { orderTop: true, orderBottom: false, removeTop: false, removeBottom: true, horizontal: false });
    assert.deepEqual(result.override, { orderTop: false, orderBottom: true, removeTop: true, removeBottom: false, horizontal: false });
    assert.equal(result.singleLine.horizontal, true);
    assert.deepEqual(result.repeaterActions, { top: true, bottom: true });
    assert.equal(result.triggerSharing, true);
    for (const [name, check] of Object.entries(result.checks)) {
      assert.deepEqual(check, { top: true, bottom: true, consecutive: true, ordered: ["top", "bottom", "bottom2"], period: true }, name);
    }
    assert.deepEqual(result.moved, [false, true]);
    assert.equal(result.remaining, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
