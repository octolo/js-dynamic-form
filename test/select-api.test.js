import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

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

const person = form.querySelector('[data-field="person"] [data-select-api]');
const remote = form.querySelector('[data-field="remote"] [data-select-api]');
const city = form.querySelector('[data-field="city"] [data-select-api]');
const missing = form.querySelector('[data-field="missing"] [data-select-api]');
await Promise.all([wait(person), wait(remote), wait(city), wait(missing)]);
const select = person.querySelector("select");
const search = person.querySelector("[data-select-api-search]");
search.value = "grace";
search.dispatchEvent(new Event("input", { bubbles: true }));
await new Promise(resolve => setTimeout(resolve, 550));
const hidden = [...select.options].map(option => option.hidden);
const afterLocal = calls.length;
const toggle = person.querySelector("[data-select-api-toggle]");
toggle.click();
const localOpen = !person.querySelector("[data-select-api-panel]").hidden;
const localChoices = [...person.querySelectorAll("[data-select-api-option]")].map(option => option.textContent);
person.querySelector('[data-select-api-option="grace"]').click();
const remoteSearch = remote.querySelector("[data-select-api-search]");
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
  localClosed: person.querySelector("[data-select-api-panel]").hidden,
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

function choices(widget) {
  return [...widget.querySelectorAll("[data-select-api-option]")].map(option => option.textContent);
}

const skills = form.querySelector('[data-field="skills"] [data-select-api]');
const peopleWidget = form.querySelector('[data-field="people"] [data-select-api]');
const remote = form.querySelector('[data-field="remote"] [data-select-api]');
await Promise.all([wait(peopleWidget), wait(remote)]);
const callsAfterLoad = calls.length;
const initialSkills = chips(skills);
skills.querySelector('[data-select-api-option="api"]').click();
const addedSkills = readForm(form).skills;
const addedChoices = choices(skills);
skills.querySelector("[data-select-api-remove]").click();
const removedSkills = readForm(form).skills;
const search = skills.querySelector("[data-select-api-search]");
search.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
const clearedSkills = readForm(form).skills;
const callsAfterLocal = calls.length;
peopleWidget.querySelector('[data-select-api-option="grace"]').click();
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
