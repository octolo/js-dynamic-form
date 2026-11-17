import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, runBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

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
    share: readForm(form).share,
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
    assert.equal(result.share, "12.5");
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
  const list = form.querySelector(".jdf-autocomplete-options");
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
