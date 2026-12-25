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
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm, validateForm } from "${sourceUrl}";

const errors = [];
window.addEventListener("error", (event) => {
  errors.push(event.message);
});

function field(form, name) {
  return form.querySelector('[name="' + name + '"]');
}

function rootOf(input) {
  return input.closest("[data-phone]");
}

function typePhone(input, value) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function fromHost(root, selector) {
  const owned = root.querySelector(selector);
  if (owned) return owned;
  const ids = [...root.querySelectorAll("[aria-controls]")].flatMap(node => (node.getAttribute("aria-controls") || "").split(/\\s+/)).filter(Boolean);
  for (const id of ids) {
    const host = document.getElementById(id);
    if (!host) continue;
    if (host.matches(selector)) return host;
    const found = host.querySelector(selector);
    if (found) return found;
  }
  return null;
}

function pickCountry(input, query, iso) {
  const widget = rootOf(input);
  widget.querySelector("[data-phone-toggle]").click();
  const search = fromHost(widget, "[data-phone-search]");
  search.value = query;
  search.dispatchEvent(new Event("input", { bubbles: true }));
  const option = fromHost(widget, '[data-iso="' + iso + '"]');
  if (!option) return false;
  option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  return true;
}

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone", value: "+33612345678" },
      { type: "field", inputType: "tel", name: "uk", label: "UK", format: "phone", country: "UK" },
      { type: "field", inputType: "tel", name: "hu", label: "Hongrie", format: "phone", country: "HU" },
      { type: "field", inputType: "tel", name: "us", label: "États-Unis", format: "phone", country: "US" },
      { type: "field", inputType: "tel", name: "plain", label: "Brut", value: "0612" }
    ]
  });

  const phone = field(form, "phone");
  const phoneRoot = rootOf(phone);
  const initial = {
    flag: phoneRoot.querySelector("[data-phone-flag]").textContent,
    iso: phoneRoot.querySelector("[data-phone-iso]").textContent,
    dial: phoneRoot.querySelector("[data-phone-dial]").textContent,
    display: phone.value,
    value: readForm(form).phone
  };

  typePhone(phone, "06 11 22 33 44");
  const national = { display: phone.value, value: readForm(form).phone };

  typePhone(phone, "0033612345678");
  const internationalPrefix = readForm(form).phone;

  const pickedItaly = pickCountry(phone, "italie", "IT");
  typePhone(phone, "06 1234 5678");
  const italy = {
    iso: rootOf(phone).querySelector("[data-phone-iso]").textContent,
    flag: rootOf(phone).querySelector("[data-phone-flag]").textContent,
    display: phone.value,
    value: readForm(form).phone
  };

  const pickedGermany = pickCountry(phone, "allem", "DE");
  typePhone(phone, "015112345678");
  const germany = { display: phone.value, value: readForm(form).phone };

  typePhone(phone, "+44 7911 123456");
  const britain = {
    iso: rootOf(phone).querySelector("[data-phone-iso]").textContent,
    flag: rootOf(phone).querySelector("[data-phone-flag]").textContent,
    value: readForm(form).phone
  };

  phoneRoot.querySelector("[data-phone-toggle]").click();
  const search = fromHost(phoneRoot, "[data-phone-search]");
  search.value = "cote";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  const ivoryCoast = Boolean(fromHost(phoneRoot, '[data-iso="CI"]'));
  search.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

  const uk = field(form, "uk");
  const ukRoot = rootOf(uk);
  const unitedKingdom = {
    iso: ukRoot.querySelector("[data-phone-iso]").textContent,
    flag: ukRoot.querySelector("[data-phone-flag]").textContent
  };

  const hu = field(form, "hu");
  typePhone(hu, "06 20 123 4567");
  const hungary = readForm(form).hu;

  const us = field(form, "us");
  typePhone(us, "+1 202 555 0143");
  const states = {
    iso: rootOf(us).querySelector("[data-phone-iso]").textContent,
    flag: rootOf(us).querySelector("[data-phone-flag]").textContent,
    display: us.value,
    value: readForm(form).us
  };

  typePhone(phone, "12");
  const shortMessage = phone.validationMessage;
  const invalid = !validateForm(form);
  typePhone(phone, "0612345678");
  pickCountry(phone, "fr", "FR");
  typePhone(phone, "0612345678");
  const restored = readForm(form).phone;
  const valid = validateForm(form);

  const plain = field(form, "plain");

  document.querySelector("#out").textContent = JSON.stringify({
    errors,
    initial,
    national,
    internationalPrefix,
    pickedItaly,
    italy,
    pickedGermany,
    germany,
    britain,
    ivoryCoast,
    menuClosed: fromHost(phoneRoot, "[data-phone-menu]").hidden,
    unitedKingdom,
    hungary,
    states,
    shortMessage,
    invalid,
    restored,
    valid,
    plainWidget: Boolean(plain.closest("[data-phone]")),
    plainValue: plain.value
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("phone widget normalizes E.164 numbers", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-phone-"));
  const file = resolve(directory, "phone.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.errors, []);
    assert.equal(result.initial.flag, "🇫🇷");
    assert.equal(result.initial.iso, "FR");
    assert.equal(result.initial.dial, "+33");
    assert.equal(result.initial.display, "6 12 34 56 78");
    assert.equal(result.initial.value, "+33612345678");
    assert.equal(result.national.display, "6 11 22 33 44");
    assert.equal(result.national.value, "+33611223344");
    assert.equal(result.internationalPrefix, "+33612345678");
    assert.equal(result.pickedItaly, true);
    assert.equal(result.italy.iso, "IT");
    assert.equal(result.italy.flag, "🇮🇹");
    assert.equal(result.italy.display.startsWith("0"), true);
    assert.equal(result.italy.value, "+390612345678");
    assert.equal(result.pickedGermany, true);
    assert.equal(result.germany.display.startsWith("0"), false);
    assert.equal(result.germany.value, "+4915112345678");
    assert.equal(result.britain.iso, "GB");
    assert.equal(result.britain.flag, "🇬🇧");
    assert.equal(result.britain.value, "+447911123456");
    assert.equal(result.ivoryCoast, true);
    assert.equal(result.menuClosed, true);
    assert.equal(result.unitedKingdom.iso, "GB");
    assert.equal(result.unitedKingdom.flag, "🇬🇧");
    assert.equal(result.hungary, "+36201234567");
    assert.equal(result.states.iso, "US");
    assert.equal(result.states.flag, "🇺🇸");
    assert.equal(result.states.display, "202 555 0143");
    assert.equal(result.states.value, "+12025550143");
    assert.match(result.shortMessage, /E\.164/);
    assert.equal(result.invalid, true);
    assert.equal(result.restored, "+33612345678");
    assert.equal(result.valid, true);
    assert.equal(result.plainWidget, false);
    assert.equal(result.plainValue, "0612");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
