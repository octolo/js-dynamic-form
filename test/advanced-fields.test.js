import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("clear actions reset compatible values without removing repeated items or services", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-clear-"));
  const file = resolve(directory, "clear.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  try {
    await writeFile(file, `<!doctype html><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${source}";
try {
  const options = [{ value: "a", label: "A", selected: true }, { value: "b", label: "B" }];
  const form = renderForm(document.querySelector("#app"), { labels: { clear: "Clear" }, fields: [
    { type: "field", inputType: "text", name: "text", label: "Text", value: "hello", clearable: true, services: [{ type: "checkbox", name: "flag", title: "Flag", checked: true }] },
    { type: "field", inputType: "search", name: "fixed", value: "keep", clearable: false },
    { type: "field", inputType: "text", name: "readonly", value: "keep", readonly: true, clearable: true },
    { type: "field", inputType: "text", name: "disabled", value: "keep", disabled: true, clearable: true },
    { type: "field", inputType: "text", name: "repeat", value: "one", repeatable: true, clearable: true },
    { type: "field", inputType: "address", name: "address", label: "Adresse", url: "https://example.test", value: { text: "Paris", city: "Paris" }, parts: [{ key: "city", label: "Ville" }], clearable: true },
    { type: "field", inputType: "select", name: "dual", multiple: true, appearance: "dual-list", options, clearable: true },
    { type: "field", inputType: "selectapi", name: "tags", appearance: "tags", options, clearable: true },
    { type: "field", inputType: "date-range", name: "range", value: { start: "2026-01-01", end: "2026-01-02" }, clearable: true },
    { type: "field", inputType: "text", name: "otp", appearance: "otp", value: "1234", length: 4, clearable: true },
    { type: "field", inputType: "trigger", name: "trigger", value: "Description", clearable: true },
    { type: "field", inputType: "trigger", name: "repeatTrigger", value: "Description", repeatable: true, clearable: true }
  ] });
  const field = name => form.querySelector('[data-field="' + name + '"]');
  const changes = [];
  form.addEventListener("change", event => changes.push(event.target.name));
  const toggle = field("address").querySelector("[data-address-toggle]");
  const search = field("address").querySelector("[data-address-search]");
  const serviceZone = toggle.closest(".jdf-combined-services");
  field("text").querySelector(".jdf-combined-label").click();
  const labelFocus = document.activeElement === field("text").querySelector('input[type="text"]');
  toggle.click();
  const expanded = toggle.getAttribute("aria-expanded") === "true";
  for (const name of ["text", "repeat", "address", "dual", "tags", "range", "otp", "trigger"]) {
    field(name).querySelector("[data-field-clear]").click();
  }
  form.querySelector('[data-repeatable-field="repeatTrigger"] [data-field-clear]').click();
  const values = readForm(form);
  const output = {
    values, changes, expanded, labelFocus,
    clearLabel: field("text").querySelector("[data-field-clear]").getAttribute("aria-label"),
    clearIcon: field("text").querySelector("[data-field-clear] > [aria-hidden=true]").textContent,
    toggleService: Boolean(serviceZone && serviceZone.contains(field("address").querySelector("[data-field-clear]"))),
    addressSearch: search.value,
    addressPart: field("address").querySelector("[data-address-part]").value,
    fixedAction: Boolean(field("fixed").querySelector("[data-field-clear]")),
    readonlyAction: field("readonly").querySelector("[data-field-clear]").disabled,
    disabledAction: field("disabled").querySelector("[data-field-clear]").disabled,
    otpBoxes: [...field("otp").querySelectorAll("[data-otp-box]")].map(box => box.value)
  };
  document.querySelector("#out").textContent = JSON.stringify(output);
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.values.text.value, "");
    assert.equal(result.values.text.flag, true);
    assert.deepEqual(result.values.repeat, [""]);
    assert.equal(result.values.address, null);
    assert.deepEqual(result.values.dual, []);
    assert.deepEqual(result.values.tags, []);
    assert.deepEqual(result.values.range, { start: null, end: null });
    assert.equal(result.values.otp, "");
    assert.equal(result.values.trigger, "");
    assert.deepEqual(result.values.repeatTrigger, [""]);
    assert.deepEqual(result.otpBoxes, ["", "", "", ""]);
    assert.equal(result.addressSearch, "");
    assert.equal(result.addressPart, "");
    assert.equal(result.expanded, true);
    assert.equal(result.labelFocus, true);
    assert.equal(result.clearLabel, "Clear");
    assert.equal(result.clearIcon, "⌫");
    assert.equal(result.toggleService, true);
    assert.equal(result.fixedAction, false);
    assert.equal(result.readonlyAction, true);
    assert.equal(result.disabledAction, true);
    assert.ok(result.changes.includes("address"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("clearing an address ignores a pending search response", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-clear-pending-"));
  const file = resolve(directory, "pending.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  try {
    await writeFile(file, `<!doctype html><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${source}";
try {
  let finish;
  window.fetch = () => new Promise(resolve => { finish = resolve; });
  const form = renderForm(document.querySelector("#app"), { fields: [{
    type: "field", inputType: "address", name: "address", url: "https://example.test",
    minLength: 1, debounce: 0, value: { text: "Paris", city: "Paris" }, clearable: true
  }] });
  const search = form.querySelector("[data-address-search]");
  search.value = "paris";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise(resolve => setTimeout(resolve, 10));
  if (!finish) throw new Error("Search did not start");
  form.querySelector("[data-field-clear]").click();
  finish({ ok: true, json: async () => [{ label: "Paris" }] });
  await new Promise(resolve => setTimeout(resolve, 10));
  document.querySelector("#out").textContent = JSON.stringify({
    value: readForm(form).address,
    search: search.value,
    hidden: document.querySelector("[data-address-results]").hidden,
    expanded: search.getAttribute("aria-expanded")
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result, { value: null, search: "", hidden: true, expanded: "false" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("clear actions are opt-in and follow field values throughout the form lifecycle", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-clear-visibility-"));
  const file = resolve(directory, "visibility.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  const css = pathToFileURL(resolve(root, "packages/core/src/base.css")).href;
  try {
    await writeFile(file, `<!doctype html><link rel="stylesheet" href="${css}"><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, writeForm } from "${source}";
try {
  let respond;
  window.fetch = () => new Promise(resolve => { respond = resolve; });
  const form = renderForm(document.querySelector("#app"), { fields: [
    { type: "field", inputType: "text", name: "default", value: "present" },
    { type: "field", inputType: "text", name: "text", clearable: true, services: [{ type: "checkbox", name: "flag", title: "Flag", checked: true }] },
    { type: "field", inputType: "number", name: "number", value: 0, clearable: true },
    { type: "field", inputType: "date-range", name: "range", clearable: true },
    { type: "field", inputType: "address", name: "address", url: "https://example.test", minLength: 99, clearable: true },
    { type: "field", inputType: "text", name: "repeat", value: "one", repeatable: true, clearable: true },
    { type: "field", inputType: "selectapi", name: "remote", url: "https://example.test/options", listPath: "items", valuePath: "id", displayPath: "label", value: "x", clearable: true }
  ] });
  const field = name => form.querySelector('[data-field="' + name + '"]');
  const action = name => field(name).querySelector("[data-field-clear]");
  const visible = button => !button.hidden && getComputedStyle(button).display !== "none";
  const edit = (element, value) => {
    element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const initial = {
    defaultAction: Boolean(action("default")), text: visible(action("text")),
    number: visible(action("number")), range: visible(action("range")),
    address: visible(action("address")), repeat: visible(action("repeat")),
    remote: visible(action("remote"))
  };
  edit(field("text").querySelector('input[type="text"]'), "abc");
  const afterTyping = visible(action("text"));
  action("text").click();
  const afterClear = visible(action("text"));
  const search = field("address").querySelector("[data-address-search]");
  edit(search, "Paris");
  const searching = visible(action("address"));
  action("address").click();
  const clearedSearch = !visible(action("address")) && search.value === "";
  form.querySelector('[data-repeatable-field="repeat"] [data-repeatable-field-add]').click();
  const repeatButtons = () => [...form.querySelectorAll('[data-repeatable-field="repeat"] [data-field-clear]')];
  const afterAdd = repeatButtons().map(visible);
  writeForm(form, { text: { value: "written", flag: true }, range: { start: "2026-01-01", end: null }, repeat: ["", "two"] });
  const afterWrite = { text: visible(action("text")), range: visible(action("range")), repeat: repeatButtons().map(visible) };
  respond({ ok: true, json: async () => ({ items: [{ id: "x", label: "X" }] }) });
  await new Promise(resolve => setTimeout(resolve, 20));
  const afterRemote = visible(action("remote"));
  form.reset();
  await new Promise(resolve => setTimeout(resolve, 20));
  const afterReset = { text: visible(action("text")), range: visible(action("range")), address: visible(action("address")), repeat: repeatButtons().map(visible) };
  document.querySelector("#out").textContent = JSON.stringify({ initial, afterTyping, afterClear, searching, clearedSearch, afterAdd, afterWrite, afterRemote, afterReset });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.initial, { defaultAction: false, text: false, number: true, range: false, address: false, repeat: true, remote: false });
    assert.equal(result.afterTyping, true);
    assert.equal(result.afterClear, false);
    assert.equal(result.searching, true);
    assert.equal(result.clearedSearch, true);
    assert.deepEqual(result.afterAdd, [true, false]);
    assert.deepEqual(result.afterWrite, { text: true, range: true, repeat: [false, true] });
    assert.equal(result.afterRemote, true);
    assert.deepEqual(result.afterReset, { text: false, range: false, address: false, repeat: [true, false] });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm, validateForm } from "${sourceUrl}";

const errors = [];
window.addEventListener("error", (event) => {
  errors.push(event.message);
});

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", value: "+33612345678" },
      { type: "field", inputType: "text", name: "amount", label: "Montant", format: "currency", currency: "EUR" },
      { type: "field", inputType: "number", name: "price", label: "Prix", format: "currency", currency: "EUR", value: 42, min: 0, step: "0.01" },
      { type: "field", inputType: "text", name: "share", label: "Part", format: "percent" },
      { type: "field", inputType: "text", name: "iban", label: "IBAN", format: "iban" },
      { type: "field", inputType: "text", name: "city", label: "Ville", appearance: "autocomplete", options: [
        { value: "paris", label: "Paris" },
        { value: "lyon", label: "Lyon" },
        { value: "lille", label: "Lille" }
      ] },
      { type: "field", inputType: "selectapi", name: "skills", label: "Compétences", appearance: "tags", freeValue: true, limit: 2, options: [
        { value: "design", label: "Design", selected: true },
        { value: "api", label: "API" }
      ] },
      { type: "field", inputType: "date-range", name: "stay", label: "Séjour", required: true, min: "2024-01-01", max: "2024-12-31", value: { start: "2024-05-02", end: "2024-05-01" } },
      { type: "field", inputType: "time-range", name: "shift", label: "Horaire", required: true, min: "08:00", max: "18:00", value: { start: "09:00", end: "12:30" } },
      { type: "field", inputType: "datetime-range", name: "slot", label: "Créneau", required: true, min: "2024-01-01T08:00", max: "2024-12-31T18:00", value: { start: "2024-05-02T09:00", end: "2024-05-02T12:00" } },
      { type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 6, mode: "numeric" }
    ]
  });

  const phone = form.querySelector('[name="phone"]');
  const amount = form.querySelector('[name="amount"]');
  amount.value = "1 234,50 €";
  amount.dispatchEvent(new Event("input", { bubbles: true }));
  const price = form.querySelector('[name="price"]');
  price.value = "18.5";
  price.dispatchEvent(new Event("input", { bubbles: true }));
  const share = form.querySelector('[name="share"]');
  share.value = "12,5";
  share.dispatchEvent(new Event("input", { bubbles: true }));
  const iban = form.querySelector('[name="iban"]');
  iban.value = "fr76 3000 6000 0112 3456 7890 189";
  iban.dispatchEvent(new Event("input", { bubbles: true }));

  const city = form.querySelector('[name="city"]');
  city.value = "ly";
  city.dispatchEvent(new Event("input", { bubbles: true }));
  city.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  const cityValue = readForm(form).city;
  city.value = "zzz";
  city.dispatchEvent(new Event("input", { bubbles: true }));
  city.dispatchEvent(new Event("blur"));
  await new Promise(resolve => setTimeout(resolve, 150));
  const cityAfterBlur = readForm(form).city;

  const search = form.querySelector("[data-select-api-search]");
  search.value = "api";
  search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  const tagsAfterKnown = readForm(form).skills;
  search.value = "";
  search.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
  search.value = "extra";
  search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  const tagsAfterFree = readForm(form).skills;
  search.value = "overflow";
  search.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  const tagsAtLimit = readForm(form).skills;
  search.value = "";
  search.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
  const tagsAfterDelete = readForm(form).skills;

  const end = form.querySelector("[data-range-end]");
  const invalidStay = !validateForm(form);
  end.value = "2024-05-03";
  end.dispatchEvent(new Event("input", { bubbles: true }));
  end.dispatchEvent(new Event("change", { bubbles: true }));
  const validStay = validateForm(form);
  const stay = readForm(form).stay;

  const shift = form.querySelector('[name="shift"]').closest("[data-field]");
  const shiftStart = shift.querySelector("[data-range-start]");
  const shiftEnd = shift.querySelector("[data-range-end]");
  shiftEnd.value = "08:30";
  shiftEnd.dispatchEvent(new Event("input", { bubbles: true }));
  shiftEnd.dispatchEvent(new Event("change", { bubbles: true }));
  const invalidShift = form.querySelector('[name="shift"]').validationMessage;
  shiftEnd.value = "17:00";
  shiftEnd.dispatchEvent(new Event("input", { bubbles: true }));
  shiftEnd.dispatchEvent(new Event("change", { bubbles: true }));
  const shiftValue = readForm(form).shift;

  const slot = form.querySelector('[name="slot"]').closest("[data-field]");
  const slotStart = slot.querySelector("[data-range-start]");
  const slotEnd = slot.querySelector("[data-range-end]");
  slotEnd.value = "2024-05-02T08:00";
  slotEnd.dispatchEvent(new Event("input", { bubbles: true }));
  slotEnd.dispatchEvent(new Event("change", { bubbles: true }));
  const invalidSlot = form.querySelector('[name="slot"]').validationMessage;
  slotEnd.value = "2024-05-02T15:00";
  slotEnd.dispatchEvent(new Event("input", { bubbles: true }));
  slotEnd.dispatchEvent(new Event("change", { bubbles: true }));
  const slotValue = readForm(form).slot;

  const box = form.querySelector("[data-otp-box]");
  const data = new DataTransfer();
  data.setData("text/plain", "12ab3456");
  box.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData: data }));
  const code = readForm(form).code;
  await new Promise(resolve => setTimeout(resolve, 0));

  document.querySelector("#out").textContent = JSON.stringify({
    errors,
    phoneDisplay: phone.value,
    phone: readForm(form).phone,
    amount: readForm(form).amount,
    amountValue: amount.value,
    amountUnit: amount.parentElement.querySelector(".jdf-unit-mark")?.textContent ?? "",
    amountSide: amount.parentElement.className,
    priceType: price.type,
    priceValue: price.value,
    price: readForm(form).price,
    priceUnit: price.parentElement.querySelector(".jdf-unit-mark")?.textContent ?? "",
    share: readForm(form).share,
    shareValue: share.value,
    shareUnit: share.parentElement.querySelector(".jdf-unit-mark")?.textContent ?? "",
    ibanDisplay: iban.value,
    iban: readForm(form).iban,
    cityValue,
    cityAfterBlur,
    tagsAfterKnown,
    tagsAfterFree,
    tagsAtLimit,
    tagsAfterDelete,
    invalidStay,
    validStay,
    stay,
    shiftType: shiftStart.type,
    invalidShift,
    shift: shiftValue,
    shiftStartMax: shiftStart.max,
    shiftEndMin: shiftEnd.min,
    slotType: slotStart.type,
    invalidSlot,
    slot: slotValue,
    slotStartMax: slotStart.max,
    slotEndMin: slotEnd.min,
    code
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("advanced fields return canonical values", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-advanced-"));
  const file = resolve(directory, "advanced.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.errors, []);
    assert.equal(result.phone, "+33612345678");
    assert.match(result.phoneDisplay, / /);
    assert.equal(result.amount, "1234.50");
    assert.equal(result.amountValue.includes("€"), false);
    assert.match(result.amountValue, /1[\s\u202f]234,50/);
    assert.equal(result.amountUnit, "€");
    assert.equal(result.amountSide.includes("jdf-unit-end"), true);
    assert.equal(result.priceType, "number");
    assert.equal(result.priceValue, "18.5");
    assert.equal(result.price, "18.5");
    assert.equal(result.priceUnit, "€");
    assert.equal(result.share, "12.5");
    assert.equal(result.shareValue.includes("%"), false);
    assert.equal(result.shareUnit, "%");
    assert.equal(result.iban, "FR7630006000011234567890189");
    assert.equal(result.ibanDisplay.includes(" "), true);
    assert.equal(result.cityValue, "lyon");
    assert.equal(result.cityAfterBlur, null);
    assert.deepEqual(result.tagsAfterKnown, ["design", "api"]);
    assert.deepEqual(result.tagsAfterFree, ["design", "extra"]);
    assert.deepEqual(result.tagsAtLimit, ["design", "extra"]);
    assert.deepEqual(result.tagsAfterDelete, ["design"]);
    assert.equal(result.invalidStay, true);
    assert.equal(result.validStay, true);
    assert.deepEqual(result.stay, { start: "2024-05-02", end: "2024-05-03" });
    assert.equal(result.shiftType, "time");
    assert.match(result.invalidShift, /heure/);
    assert.equal(result.shiftStartMax, "17:00");
    assert.equal(result.shiftEndMin, "09:00");
    assert.deepEqual(result.shift, { start: "09:00", end: "17:00" });
    assert.equal(result.slotType, "datetime-local");
    assert.match(result.invalidSlot, /fin/);
    assert.equal(result.slotStartMax, "2024-05-02T15:00");
    assert.equal(result.slotEndMin, "2024-05-02T09:00");
    assert.deepEqual(result.slot, { start: "2024-05-02T09:00", end: "2024-05-02T15:00" });
    assert.equal(result.code, "123456");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function resetPage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { destroyForm, readForm, renderForm, validateForm } from "${sourceUrl}";

const errors = [];
const changes = [];
window.addEventListener("error", (event) => {
  errors.push(event.message);
});

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "text", name: "amount", label: "Montant", format: "currency", currency: "EUR", value: "12.34" },
      { type: "field", inputType: "date-range", name: "stay", label: "Séjour", required: true, min: "2026-01-01", max: "2026-12-31", value: { start: "2026-01-01", end: "2026-01-02" } },
      { type: "field", inputType: "time-range", name: "shift", label: "Horaire", required: true, min: "08:00", max: "18:00", value: { start: "09:00", end: "12:00" } },
      { type: "field", inputType: "datetime-range", name: "slot", label: "Créneau", required: true, min: "2026-01-01T08:00", max: "2026-12-31T18:00", value: { start: "2026-01-01T09:00", end: "2026-01-01T12:00" } },
      { type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 4, mode: "numeric", value: "1234" },
      { type: "field", inputType: "text", name: "city", label: "Ville", appearance: "autocomplete", value: "paris", options: [
        { value: "paris", label: "Paris" },
        { value: "lyon", label: "Lyon" }
      ] },
      { type: "field", inputType: "text", name: "places", label: "Lieux", appearance: "autocomplete", repeatable: true, minItems: 1, options: [
        { value: "paris", label: "Paris" },
        { value: "lyon", label: "Lyon" }
      ] }
    ]
  });
  form.addEventListener("change", () => changes.push("change"));
  const amount = form.querySelector('[name="amount"]');
  amount.value = "56.78";
  amount.dispatchEvent(new Event("input", { bubbles: true }));
  const end = form.querySelector("[data-range-end]");
  end.value = "2025-01-01";
  end.dispatchEvent(new Event("input", { bubbles: true }));
  const shiftEnd = form.querySelector('[name="shift"]').closest("[data-field]").querySelector("[data-range-end]");
  shiftEnd.value = "07:00";
  shiftEnd.dispatchEvent(new Event("input", { bubbles: true }));
  const slotEnd = form.querySelector('[name="slot"]').closest("[data-field]").querySelector("[data-range-end]");
  slotEnd.value = "2026-01-01T08:00";
  slotEnd.dispatchEvent(new Event("input", { bubbles: true }));
  const box = form.querySelector("[data-otp-box]");
  box.value = "9";
  box.dispatchEvent(new Event("input", { bubbles: true }));
  const city = form.querySelector('[name="city"]');
  city.value = "ly";
  city.dispatchEvent(new Event("input", { bubbles: true }));
  const changesBeforeReset = changes.length;
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 20));
  const start = form.querySelector("[data-range-start]");
  const shiftStart = form.querySelector('[name="shift"]').closest("[data-field]").querySelector("[data-range-start]");
  const slotStart = form.querySelector('[name="slot"]').closest("[data-field]").querySelector("[data-range-start]");
  const list = document.querySelector(".jdf-autocomplete-options");
  const resetChanges = changes.length;
  const cityAfterReset = readForm(form).city;
  let lateChange = 0;
  const places = form.querySelector('[data-repeatable-field="places"]');
  places.querySelector("[data-repeatable-field-add]").click();
  const added = [...places.querySelectorAll("[data-autocomplete] input")].at(-1);
  added.addEventListener("change", () => { lateChange += 1; });
  added.focus();
  added.value = "zzz";
  added.dispatchEvent(new Event("input", { bubbles: true }));
  added.dispatchEvent(new Event("blur"));
  [...places.querySelectorAll("[data-repeatable-field-remove]")].at(-1).click();
  city.focus();
  city.value = "zzz";
  city.dispatchEvent(new Event("input", { bubbles: true }));
  city.dispatchEvent(new Event("blur"));
  destroyForm(form);
  await new Promise((resolve) => setTimeout(resolve, 200));
  document.querySelector("#out").textContent = JSON.stringify({
    errors,
    amountDisplayed: amount.value,
    amountReturned: readForm(form).amount,
    canonical: amount.dataset.canonical,
    stay: readForm(form).stay,
    shift: readForm(form).shift,
    shiftStartMax: shiftStart.max,
    shiftEndMin: shiftEnd.min,
    slot: readForm(form).slot,
    slotStartMax: slotStart.max,
    slotEndMin: slotEnd.min,
    dateRangeValid: validateForm(form),
    startMax: start.max,
    endMin: end.min,
    code: form.querySelector(".jdf-otp-native").value,
    boxes: [...form.querySelectorAll("[data-otp-box]")].map((item) => item.value).join(""),
    listHidden: list.hidden,
    cityAfterReset,
    changesBeforeReset,
    resetChanges,
    lateChange
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("advanced fields resync after reset and ignore detached timers", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-reset-"));
  const file = resolve(directory, "reset.html");
  try {
    await writeFile(file, resetPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href, { budget: 5000 });
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.errors, []);
    assert.equal(result.amountReturned, "12.34");
    assert.equal(result.canonical, "12.34");
    assert.match(result.amountDisplayed, /12,34/);
    assert.equal(result.amountDisplayed.includes("56"), false);
    assert.deepEqual(result.stay, { start: "2026-01-01", end: "2026-01-02" });
    assert.equal(result.dateRangeValid, true);
    assert.equal(result.startMax, "2026-01-02");
    assert.equal(result.endMin, "2026-01-01");
    assert.deepEqual(result.shift, { start: "09:00", end: "12:00" });
    assert.equal(result.shiftStartMax, "12:00");
    assert.equal(result.shiftEndMin, "09:00");
    assert.deepEqual(result.slot, { start: "2026-01-01T09:00", end: "2026-01-01T12:00" });
    assert.equal(result.slotStartMax, "2026-01-01T12:00");
    assert.equal(result.slotEndMin, "2026-01-01T09:00");
    assert.equal(result.code, "1234");
    assert.equal(result.boxes, "1234");
    assert.equal(result.listHidden, true);
    assert.equal(result.cityAfterReset, "paris");
    assert.equal(result.resetChanges, result.changesBeforeReset);
    assert.equal(result.lateChange, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
