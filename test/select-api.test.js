import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function displayPage(sourceUrl, baseCss, themeCss) {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${themeCss}">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "node_modules/@octolo/js-overlay/src/style.css")).href}">
<style>.jdf-form { width: 240px; }</style>
<div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm, setFormErrors, clearFormErrors } from "${sourceUrl}";
const items = [
  { id: "ada", name: "Ada", detail: "Ada explique ce choix avec un texte assez long pour dépasser la largeur du champ." },
  { id: "grace", name: "Grace", detail: "Deuxième description" },
  { id: "none", name: "Sans détail", detail: "" },
  ...Array.from({ length: 12 }, (_, index) => ({
    id: "extra-" + index,
    name: "Extra " + index,
    detail: "Description supplémentaire " + index + " assez longue pour rester sur une ligne."
  }))
];
window.fetch = async (url) => {
  const query = new URL(url, location.href).searchParams.get("q") || "";
  return new Response(JSON.stringify({ items: query ? [] : items }), { status: 200 });
};
const common = {
  type: "field", inputType: "selectapi", url: "people.json", listPath: "items",
  valuePath: "id", displayPath: "name", hintPath: "detail", optionDisplay: "stacked"
};
const form = renderForm(document.querySelector("#app"), { fields: [
  { ...common, name: "stack", label: "Stack", selectedDisplay: "stacked", value: "ada" },
  { ...common, name: "below", label: "Below", selectedDisplay: "below" },
  { ...common, name: "tagsStack", label: "Tags Stack", appearance: "tags", selectedDisplay: "stacked", value: ["ada"] },
  { ...common, name: "tags", label: "Tags", appearance: "tags", selectedDisplay: "below", search: true, searchParam: "q" },
  { ...common, name: "choice", label: "Choice", selectedDisplay: "stacked", truncate: "choice", value: "ada" },
  { ...common, name: "list", label: "List", selectedDisplay: "stacked", truncate: "list", value: "ada" }
] });
const get = (name) => form.querySelector('[data-field="' + name + '"] [data-select-api]');
const stack = get("stack"), below = get("below"), tags = get("tags"), tagsStack = get("tagsStack");
const fromHost = (root, selector) => {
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
};
const fromHostAll = (root, selector) => {
  const owned = [...root.querySelectorAll(selector)];
  if (owned.length) return owned;
  const first = fromHost(root, selector);
  if (!first) return [];
  return [...(first.closest(".jso-popover") || first).querySelectorAll(selector)];
};
const wait = async (widget) => {
  const start = Date.now();
  while (widget.dataset.selectApiState === "loading" && Date.now() - start < 2000) await new Promise(resolve => setTimeout(resolve, 20));
};
const choice = get("choice"), list = get("list");
await Promise.all([wait(stack), wait(below), wait(tags), wait(tagsStack), wait(choice), wait(list)]);
stack.querySelector("[data-select-api-toggle]").click();
const stackPanel = fromHost(stack, "[data-select-api-panel]");
const stackPopover = stackPanel.closest(".jso-popover");
const stackPanelWidth = stackPopover.getBoundingClientRect().width;
const stackWidgetWidth = stack.getBoundingClientRect().width;
const option = fromHost(stack, '[data-select-api-option="ada"]');
const listTitle = option.querySelector(".jdf-select-api-title");
const listHint = option.querySelector(".jdf-select-api-hint");
const stackValue = stack.querySelector("[data-select-api-value]");
const stackedTitle = stackValue.querySelector(".jdf-select-api-title");
const stackedHint = stackValue.querySelector(".jdf-select-api-hint");
const listLines = listHint.getBoundingClientRect().top >= listTitle.getBoundingClientRect().bottom;
const selectedLines = stackedHint.getBoundingClientRect().top >= stackedTitle.getBoundingClientRect().bottom;
const hintFits = stackedHint.scrollWidth <= stackedHint.clientWidth;
const stackedName = stack.querySelector("[data-select-api-toggle]").getAttribute("aria-label");
const tagTitle = tagsStack.querySelector(".jdf-tag .jdf-select-api-title");
const tagHint = tagsStack.querySelector(".jdf-tag .jdf-select-api-hint");
const tagLines = tagHint.getBoundingClientRect().top >= tagTitle.getBoundingClientRect().bottom;
fromHost(below, '[data-select-api-option="ada"]').click();
const belowValue = below.querySelector("[data-select-api-value]").textContent;
const details = below.querySelector("[data-select-api-details]");
const belowHint = details.textContent;
const belowPosition = details.getBoundingClientRect().top >= below.querySelector("[data-select-api-toggle]").getBoundingClientRect().bottom;
const surface = below.querySelector("[data-select-api-toggle]");
const belowName = surface.getAttribute("aria-label");
surface.click();
const panelGap = fromHost(below, "[data-select-api-panel]").getBoundingClientRect().top - surface.getBoundingClientRect().bottom;
surface.click();
const describedInitially = surface.getAttribute("aria-describedby");
setFormErrors(form, { fields: { below: "Erreur" } });
const describedWithError = surface.getAttribute("aria-describedby");
clearFormErrors(form);
const describedAfterClear = surface.getAttribute("aria-describedby");
fromHost(below, '[data-select-api-option="none"]').click();
const noHint = details.hidden;
fromHost(tags, '[data-select-api-option="ada"]').click();
await wait(tags);
fromHost(tags, '[data-select-api-option="grace"]').click();
await wait(tags);
const tagsBefore = [...tags.querySelectorAll("[data-select-api-details] > span")].map(node => node.textContent);
const search = tags.querySelector("[data-select-api-search]");
search.value = "absent";
search.dispatchEvent(new Event("input", { bubbles: true }));
await new Promise(resolve => setTimeout(resolve, 650));
await wait(tags);
const tagsAfter = [...tags.querySelectorAll("[data-select-api-details] > span")].map(node => node.textContent);
tags.querySelector('[data-select-api-remove="ada"]').click();
const tagsRemoved = tags.querySelector("[data-select-api-details]").textContent;
const measureClip = (widget) => {
  const toggle = widget.querySelector("[data-select-api-toggle]");
  toggle.click();
  const value = widget.querySelector("[data-select-api-value]");
  const valueHint = value.querySelector(".jdf-select-api-hint");
  const option = fromHost(widget, '[data-select-api-option="ada"]');
  const optionHint = option.querySelector(".jdf-select-api-hint");
  const state = {
    value: valueHint.scrollWidth > valueHint.clientWidth && value.title.startsWith("Ada —"),
    list: optionHint.scrollWidth > optionHint.clientWidth && option.title.startsWith("Ada —"),
    listHeight: option.getBoundingClientRect().height
  };
  toggle.click();
  return state;
};
const choiceClip = measureClip(choice);
const listClip = measureClip(list);
document.querySelector("#out").textContent = JSON.stringify({
  listLines, selectedLines, tagLines, hintFits, choiceClip, listClip, stackedName, belowName, belowValue, belowHint, belowPosition, panelGap, stackPanelWidth, stackWidgetWidth, noHint, tagsBefore, tagsAfter, tagsRemoved,
  describedInitially, describedWithError, describedAfterClear,
  values: readForm(form)
});
</script>`;
}

test("selectapi displays structured hints and preserves them across remote searches", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-display-"));
  const file = resolve(directory, "display.html");
  try {
    await writeFile(file, displayPage(
      pathToFileURL(resolve(root, "packages/core/dist/index.js")).href,
      pathToFileURL(resolve(root, "packages/core/src/base.css")).href,
      pathToFileURL(resolve(root, "packages/core/src/themes/default.css")).href
    ));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match?.[1], stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.listLines, true);
    assert.equal(result.selectedLines, true);
    assert.equal(result.tagLines, true);
    assert.equal(result.hintFits, true);
    assert.equal(result.choiceClip.value, true);
    assert.equal(result.choiceClip.list, false);
    assert.equal(result.listClip.value, false);
    assert.equal(result.listClip.list, true);
    assert.ok(result.choiceClip.listHeight > 30, result.choiceClip.listHeight);
    assert.ok(result.listClip.listHeight > 30, result.listClip.listHeight);
    assert.match(result.stackedName, /^Stack : Ada : Ada explique/);
    assert.equal(result.belowName, "Below : Ada");
    assert.equal(result.belowValue, "Ada");
    assert.match(result.belowHint, /^Ada explique ce choix/);
    assert.equal(result.belowPosition, true);
    assert.ok(result.panelGap >= 0 && result.panelGap < 10, result.panelGap);
    assert.ok(Math.abs(result.stackPanelWidth - result.stackWidgetWidth) < 2, `${result.stackPanelWidth} vs ${result.stackWidgetWidth}`);
    assert.match(result.describedInitially, /^jdf-select-api-details-\d+$/);
    assert.match(result.describedWithError, new RegExp(`^${result.describedInitially} .+-error-below$`));
    assert.equal(result.describedAfterClear, result.describedInitially);
    assert.equal(result.noHint, true);
    assert.deepEqual(result.tagsBefore, [
      "Ada : Ada explique ce choix avec un texte assez long pour dépasser la largeur du champ.",
      "Grace : Deuxième description"
    ]);
    assert.deepEqual(result.tagsAfter, result.tagsBefore);
    assert.equal(result.tagsRemoved, "Grace : Deuxième description");
    assert.deepEqual(result.values, { stack: "ada", below: "none", tagsStack: ["ada"], tags: ["grace"], choice: "ada", list: "ada" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function repeatableDetailsPage(sourceUrl, baseCss, themeCss) {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${themeCss}">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "node_modules/@octolo/js-overlay/src/style.css")).href}">
<style>.jdf-form { width: 260px; }</style>
<div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${sourceUrl}";
window.fetch = async () => new Response(JSON.stringify({ items: [
  { id: "a", name: "Alpha", detail: "Une description assez longue pour occuper plusieurs lignes sous le champ." },
  { id: "b", name: "Bêta", detail: "Deuxième description" }
] }), { status: 200 });
const common = {
  type: "field", inputType: "selectapi", url: "people.json", listPath: "items",
  valuePath: "id", displayPath: "name", hintPath: "detail",
  selectedDisplay: "below", repeatable: true, minItems: 1
};
const form = renderForm(document.querySelector("#app"), { fields: [
  { ...common, name: "reference", label: "Unique", repeatable: false, value: "a" },
  { ...common, name: "tagsReference", label: "Étiquettes uniques", repeatable: false, appearance: "tags", value: ["a"] },
  { ...common, name: "single", label: "Simple", value: "a" },
  { ...common, name: "tags", label: "Étiquettes", appearance: "tags", value: ["a"] },
  { ...common, name: "services", label: "Services", value: "a", services: [
    { type: "checkbox", name: "verified", title: "Vérifié" }
  ] },
  { type: "row", fields: [
    { ...common, name: "rowReference", label: "Unique", repeatable: false, value: "a" },
    { ...common, name: "rowRepeat", label: "Plusieurs", value: "a" }
  ] }
] });
const field = (name) => form.querySelector('[data-repeatable-field="' + name + '"]');
const wait = async (container) => {
  const start = Date.now();
  while (container.querySelector('[data-select-api-state="loading"]') && Date.now() - start < 2000) {
    await new Promise(resolve => setTimeout(resolve, 20));
  }
};
await wait(form);
const fromHost = (root, selector) => {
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
};
const spacing = (container) => {
  const details = container.querySelector("[data-select-api-details]");
  const surface = container.querySelector("[data-select-api-toggle], .jdf-tags-control");
  return details.getBoundingClientRect().top - surface.getBoundingClientRect().bottom;
};
const measure = (item) => {
  const frame = item.querySelector(".jdf-select-api-control, .jdf-repeatable-control-frame");
  const details = item.querySelector(":scope > [data-select-api-details]");
  const widget = item.querySelector("[data-select-api]");
  const surface = widget.querySelector("[data-select-api-toggle], [data-select-api-search]");
  return {
    outside: Boolean(details) && !frame.contains(details),
    below: Boolean(details) && details.getBoundingClientRect().top >= frame.getBoundingClientRect().bottom,
    text: details?.textContent,
    id: details?.id,
    described: surface.getAttribute("aria-describedby"),
    removeAligned: item.querySelector("[data-repeatable-field-remove]").getBoundingClientRect().bottom <= frame.getBoundingClientRect().bottom + 1
  };
};
const initial = ["single", "tags", "services"].map(name => measure(field(name).querySelector("[data-repeatable-field-item]")));
field("single").querySelector("[data-repeatable-field-add]").click();
await wait(field("single"));
const items = [...field("single").querySelectorAll("[data-repeatable-field-item]")];
fromHost(items[1], '[data-select-api-option="b"]').click();
const added = measure(items[1]);
const valuesBefore = readForm(form).single;
items[1].querySelector("[data-repeatable-field-remove]").click();
const rowField = field("rowRepeat");
const rowAdd = rowField.querySelector("[data-repeatable-field-add]");
const addGap = () => {
  const last = rowField.querySelector("[data-repeatable-field-item]:last-child");
  return rowAdd.getBoundingClientRect().top - last.getBoundingClientRect().bottom;
};
const rowSelectedGap = addGap();
rowAdd.click();
await wait(rowField);
const emptyGap = addGap();
const lastRowItem = rowField.querySelector("[data-repeatable-field-item]:last-child");
fromHost(lastRowItem, '[data-select-api-option="b"]').click();
const secondSelectedGap = addGap();
document.querySelector("#out").textContent = JSON.stringify({
  initial, added, valuesBefore, valuesAfter: readForm(form).single,
  remaining: field("single").querySelectorAll("[data-select-api-details]").length,
  gaps: {
    single: spacing(form.querySelector('[data-field="reference"]')),
    repeat: spacing(field("single")),
    tagsSingle: spacing(form.querySelector('[data-field="tagsReference"]')),
    tagsRepeat: spacing(field("tags")),
    rowSingle: spacing(form.querySelector('[data-field="rowReference"]')),
    rowRepeat: spacing(field("rowRepeat")),
    add: rowSelectedGap,
    emptyAdd: emptyGap,
    secondAdd: secondSelectedGap
  }
});
</script>`;
}

test("repeatable selectapi details stay below the framed control", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-repeatable-"));
  const file = resolve(directory, "repeatable.html");
  try {
    for (const theme of ["default"]) {
      await writeFile(file, repeatableDetailsPage(
        pathToFileURL(resolve(root, "packages/core/dist/index.js")).href,
        pathToFileURL(resolve(root, "packages/core/src/base.css")).href,
        pathToFileURL(resolve(root, `packages/core/src/themes/${theme}.css`)).href
      ));
      const stdout = await runBrowser(executable, pathToFileURL(file).href);
      const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
      assert.ok(match?.[1], stdout);
      const result = JSON.parse(match[1]);
      for (const item of [...result.initial, result.added]) {
        assert.equal(item.outside, true, theme);
        assert.equal(item.below, true, theme);
        assert.equal(item.removeAligned, true, theme);
        assert.equal(item.described, item.id, theme);
        assert.match(item.text, /description/i);
      }
      assert.notEqual(result.initial[0].id, result.added.id);
      assert.deepEqual(result.valuesBefore, ["a", "b"]);
      assert.deepEqual(result.valuesAfter, ["a"]);
      assert.equal(result.remaining, 1);
      assert.ok(Math.abs(result.gaps.single - result.gaps.repeat) <= 1, JSON.stringify({ theme, gaps: result.gaps }));
      assert.ok(Math.abs(result.gaps.tagsSingle - result.gaps.tagsRepeat) <= 1, JSON.stringify({ theme, gaps: result.gaps }));
      assert.ok(Math.abs(result.gaps.rowSingle - result.gaps.rowRepeat) <= 1, JSON.stringify({ theme, gaps: result.gaps }));
      assert.ok(result.gaps.add >= 8, JSON.stringify({ theme, gaps: result.gaps }));
      assert.ok(result.gaps.secondAdd >= 8, JSON.stringify({ theme, gaps: result.gaps }));
      assert.ok(result.gaps.emptyAdd < 1, JSON.stringify({ theme, gaps: result.gaps }));
    }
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
import { renderForm, readForm } from "${sourceUrl}";

const people = { data: { results: [
  { data: { id: "ada", fullname: "Ada Lovelace", email: "ada@exemple.fr" } },
  { data: { id: "ada-l", fullname: "Ada Lovelace", email: "ada.lovelace@exemple.fr" } },
  { data: { id: "grace", fullname: "Grace Hopper", email: "grace@exemple.fr" } }
] } };
const calls = [];
window.fetch = async (url) => {
  const href = String(url);
  calls.push(href);
  if (href.includes("missing")) return new Response("", { status: 404 });
  const query = new URL(href, location.href).searchParams.get("q")?.toLocaleLowerCase() ?? "";
  const results = query
    ? people.data.results.filter(item => (item.data.fullname + " " + item.data.email).toLocaleLowerCase().includes(query))
    : people.data.results;
  return new Response(JSON.stringify({ data: { results } }), { status: 200, headers: { "content-type": "application/json" } });
};

const field = {
  type: "field",
  inputType: "selectapi",
  listPath: "response.data.results",
  valuePath: "data.id",
  displayPath: "data.fullname",
  hintPath: "data.email"
};
const form = renderForm(document.querySelector("#app"), {
  fields: [
    { ...field, name: "person", label: "Personne", url: "people.json", search: true, placeholder: "Choisir", value: "ada-l", required: true },
    { ...field, name: "remote", label: "Distant", url: "https://exemple.fr/search", search: true, searchParam: "q", placeholder: "Choisir" },
    { ...field, name: "city", label: "Ville", url: "people.json" },
    { ...field, name: "missing", label: "Absente", url: "missing.json" }
  ]
});

async function wait(widget) {
  const started = Date.now();
  while (widget.dataset.selectApiState === "loading" && Date.now() - started < 2000) {
    await new Promise(resolve => setTimeout(resolve, 20));
  }
}

const fromHost = (root, selector) => {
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
};
const fromHostAll = (root, selector) => {
  const owned = [...root.querySelectorAll(selector)];
  if (owned.length) return owned;
  const first = fromHost(root, selector);
  if (!first) return [];
  return [...(first.closest(".jso-popover") || first).querySelectorAll(selector)];
};

const person = form.querySelector('[data-field="person"] [data-select-api]');
const remote = form.querySelector('[data-field="remote"] [data-select-api]');
const city = form.querySelector('[data-field="city"] [data-select-api]');
const missing = form.querySelector('[data-field="missing"] [data-select-api]');
await Promise.all([wait(person), wait(remote), wait(city), wait(missing)]);
const select = person.querySelector("select");
const search = fromHost(person, "[data-select-api-search]");
search.value = "grace";
search.dispatchEvent(new Event("input", { bubbles: true }));
await new Promise(resolve => setTimeout(resolve, 550));
const hidden = [...select.options].map(option => option.hidden);
const afterLocal = calls.length;
const toggle = person.querySelector("[data-select-api-toggle]");
toggle.click();
const localOpen = !fromHost(person, "[data-select-api-panel]").hidden;
const localChoices = fromHostAll(person, "[data-select-api-option]").map(option => option.textContent);
fromHost(person, '[data-select-api-option="grace"]').click();
const remoteSearch = fromHost(remote, "[data-select-api-search]");
remote.querySelector("[data-select-api-toggle]").click();
remoteSearch.value = "grace";
remoteSearch.dispatchEvent(new Event("input", { bubbles: true }));
await new Promise(resolve => setTimeout(resolve, 300));
const remoteEarly = calls.some(url => url.includes("q=grace"));
const started = Date.now();
while (!calls.some(url => url.includes("q=grace")) && Date.now() - started < 2000) {
  await new Promise(resolve => setTimeout(resolve, 20));
}
await wait(remote);
const remoteReady = Date.now();
while (remote.querySelectorAll("option").length !== 2 && Date.now() - remoteReady < 2000) {
  await new Promise(resolve => setTimeout(resolve, 20));
}
const remoteSelect = remote.querySelector("select");
document.querySelector("#out").textContent = JSON.stringify({
  searchName: search.name,
  selectName: select.name,
  labels: [...select.options].map(option => option.textContent),
  hidden,
  afterLocal,
  localOpen,
  localChoices,
  value: readForm(form).person,
  buttonValue: person.querySelector("[data-select-api-value]").textContent,
  localClosed: fromHost(person, "[data-select-api-panel]").hidden,
  remoteEarly,
  remoteUrl: calls.find(url => url.includes("q=grace")) ?? "",
  remoteLabels: [...remoteSelect.options].map(option => option.textContent),
  remoteHidden: [...remoteSelect.options].map(option => option.hidden),
  citySearch: Boolean(city.querySelector("[data-select-api-search]")),
  cityCount: city.querySelector("select").options.length,
  missing: missing.querySelector("select").textContent
});
</script>`;
}

test("selectapi loads, filters and reads a value", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }

  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-api-"));
  const file = resolve(directory, "select-api.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    const result = JSON.parse(match[1]);
    assert.equal(result.searchName, "");
    assert.equal(result.selectName, "person");
    assert.deepEqual(result.labels, [
      "Choisir",
      "Ada Lovelace — ada@exemple.fr",
      "Ada Lovelace — ada.lovelace@exemple.fr",
      "Grace Hopper — grace@exemple.fr"
    ]);
    assert.deepEqual(result.hidden, [false, true, false, false]);
    assert.equal(result.afterLocal, 4);
    assert.equal(result.localOpen, true);
    assert.deepEqual(result.localChoices, ["Choisir", "Ada Lovelace — ada.lovelace@exemple.fr", "Grace Hopper — grace@exemple.fr"]);
    assert.equal(result.value, "grace");
    assert.equal(result.buttonValue, "Grace Hopper — grace@exemple.fr");
    assert.equal(result.localClosed, true);
    assert.equal(result.remoteEarly, false);
    assert.equal(result.remoteUrl, "https://exemple.fr/search?q=grace");
    assert.deepEqual(result.remoteLabels, ["Choisir", "Grace Hopper — grace@exemple.fr"]);
    assert.deepEqual(result.remoteHidden, [false, false]);
    assert.equal(result.citySearch, false);
    assert.equal(result.cityCount, 4);
    assert.equal(result.missing, "Liste indisponible");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function tagsPage(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${sourceUrl}";

const people = { data: { results: [
  { data: { id: "ada", fullname: "Ada Lovelace", email: "ada@exemple.fr" } },
  { data: { id: "ada-l", fullname: "Ada Lovelace", email: "ada.lovelace@exemple.fr" } },
  { data: { id: "grace", fullname: "Grace Hopper", email: "grace@exemple.fr" } }
] } };
const calls = [];
window.fetch = async (url) => {
  const href = String(url);
  calls.push(href);
  const query = new URL(href, location.href).searchParams.get("q")?.toLocaleLowerCase() ?? "";
  const results = query
    ? people.data.results.filter(item => (item.data.fullname + " " + item.data.email).toLocaleLowerCase().includes(query))
    : people.data.results;
  return new Response(JSON.stringify({ data: { results } }), { status: 200, headers: { "content-type": "application/json" } });
};

const listed = {
  type: "field",
  inputType: "selectapi",
  appearance: "tags",
  listPath: "response.data.results",
  valuePath: "data.id",
  displayPath: "data.fullname",
  hintPath: "data.email",
  search: true
};
const form = renderForm(document.querySelector("#app"), {
  fields: [
    {
      type: "field",
      inputType: "selectapi",
      name: "skills",
      label: "Compétences",
      appearance: "tags",
      placeholder: "Ajouter",
      options: [
        { value: "design", label: "Design", selected: true },
        { value: "api", label: "API" },
        { value: "css", label: "CSS" }
      ]
    },
    { ...listed, name: "people", label: "Personnes", url: "people.json", value: ["ada-l"] },
    { ...listed, name: "remote", label: "Distant", url: "https://exemple.fr/search", searchParam: "q", value: ["grace"] }
  ]
});

async function wait(widget) {
  const started = Date.now();
  while (widget.dataset.selectApiState === "loading" && Date.now() - started < 2000) {
    await new Promise(resolve => setTimeout(resolve, 20));
  }
}

function chips(widget) {
  return [...widget.querySelectorAll(".jdf-tag")].map(tag => tag.querySelector("span")?.textContent ?? "");
}

const fromHost = (root, selector) => {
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
};
const fromHostAll = (root, selector) => {
  const owned = [...root.querySelectorAll(selector)];
  if (owned.length) return owned;
  const first = fromHost(root, selector);
  if (!first) return [];
  return [...(first.closest(".jso-popover") || first).querySelectorAll(selector)];
};

function choices(widget) {
  return fromHostAll(widget, "[data-select-api-option]").map(option => option.textContent);
}

const skills = form.querySelector('[data-field="skills"] [data-select-api]');
const peopleWidget = form.querySelector('[data-field="people"] [data-select-api]');
const remote = form.querySelector('[data-field="remote"] [data-select-api]');
await Promise.all([wait(peopleWidget), wait(remote)]);
const callsAfterLoad = calls.length;
const initialSkills = chips(skills);
fromHost(skills, '[data-select-api-option="api"]').click();
const addedSkills = readForm(form).skills;
const addedChoices = choices(skills);
skills.querySelector("[data-select-api-remove]").click();
const removedSkills = readForm(form).skills;
const search = skills.querySelector("[data-select-api-search]");
search.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
const clearedSkills = readForm(form).skills;
const callsAfterLocal = calls.length;
fromHost(peopleWidget, '[data-select-api-option="grace"]').click();
const remoteSearch = remote.querySelector("[data-select-api-search]");
remoteSearch.value = "zzzz";
remoteSearch.dispatchEvent(new Event("input", { bubbles: true }));
const started = Date.now();
while (!calls.some(url => url.includes("q=zzzz")) && Date.now() - started < 2000) {
  await new Promise(resolve => setTimeout(resolve, 20));
}
await wait(remote);
const ready = Date.now();
while (remote.querySelector("select").options.length !== 1 && Date.now() - ready < 2000) {
  await new Promise(resolve => setTimeout(resolve, 20));
}
document.querySelector("#out").textContent = JSON.stringify({
  callsAfterLoad,
  callsAfterLocal,
  initialSkills,
  addedSkills,
  addedChoices,
  removedSkills,
  clearedSkills,
  restoredChoices: choices(skills),
  peopleChip: chips(peopleWidget)[0] ?? "",
  peopleValues: readForm(form).people,
  remoteChip: chips(remote)[0] ?? "",
  remoteValues: readForm(form).remote,
  remoteChoices: choices(remote)
});
</script>`;
}

test("selectapi tags add and remove local and API values", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }

  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-api-tags-"));
  const file = resolve(directory, "select-api-tags.html");
  try {
    await writeFile(file, tagsPage(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    const result = JSON.parse(match[1]);
    assert.equal(result.callsAfterLoad, 2);
    assert.equal(result.callsAfterLocal, 2);
    assert.deepEqual(result.initialSkills, ["Design"]);
    assert.deepEqual(result.addedSkills, ["design", "api"]);
    assert.deepEqual(result.addedChoices, ["CSS"]);
    assert.deepEqual(result.removedSkills, ["api"]);
    assert.deepEqual(result.clearedSkills, []);
    assert.deepEqual(result.restoredChoices, ["Design", "API", "CSS"]);
    assert.equal(result.peopleChip, "Ada Lovelace — ada.lovelace@exemple.fr");
    assert.deepEqual(result.peopleValues, ["ada-l", "grace"]);
    assert.equal(result.remoteChip, "Grace Hopper — grace@exemple.fr");
    assert.deepEqual(result.remoteValues, ["grace"]);
    assert.deepEqual(result.remoteChoices, []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("selectapi popover follows the form theme, scheme, size and radius", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-api-theme-"));
  const file = resolve(directory, "select-api-theme.html");
  try {
    await writeFile(file, `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "packages/core/src/base.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "packages/core/src/themes/glass.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "node_modules/@octolo/js-overlay/src/style.css")).href}">
<div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm } from "${pathToFileURL(resolve(root, "packages/core/dist/index.js")).href}";
window.fetch = async () => new Response(JSON.stringify({ items: [{ id: "ada", name: "Ada" }] }), { status: 200 });
const form = renderForm(document.querySelector("#app"), {
  fields: [{ type: "field", inputType: "selectapi", name: "person", label: "Person", url: "people.json", listPath: "items", valuePath: "id", displayPath: "name" }]
}, { theme: "glass", colorScheme: "dark", size: "large", radius: "12px", themeColor: "#201d1a", themeTextColor: "#f6f3ee" });
const widget = form.querySelector("[data-select-api]");
const start = Date.now();
while (widget.dataset.selectApiState === "loading" && Date.now() - start < 2000) await new Promise(resolve => setTimeout(resolve, 20));
widget.querySelector("[data-select-api-toggle]").click();
const popover = document.querySelector("[data-select-api-panel]").closest(".jso-popover");
document.querySelector("#out").textContent = JSON.stringify({
  theme: popover.dataset.jsoTheme,
  scheme: popover.dataset.jsoColorScheme,
  large: popover.classList.contains("large"),
  radius: popover.style.borderRadius,
  background: popover.style.getPropertyValue("--jso-custom-bg"),
  color: popover.style.getPropertyValue("--jso-item-color")
});
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match?.[1], stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.theme, "glass");
    assert.equal(result.scheme, "dark");
    assert.equal(result.large, true);
    assert.equal(result.radius, "12px");
    assert.equal(result.background, "#201d1a");
    assert.equal(result.color, "#f6f3ee");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
