import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, runBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl, baseCss, themeCss) {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${themeCss}">
<style>
  .jdf-trigger { max-width: 10rem; }
</style>
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm, validateForm } from "${sourceUrl}";

const errors = [];
window.addEventListener("error", (event) => {
  errors.push(event.message);
});

try {
  const value = "<p>Bonjour <strong>tout le monde</strong>, ceci est un aperçu assez long pour dépasser une ligne dans un cadre étroit.</p><p>Une seconde phrase continue encore un peu afin de remplir l’aperçu.</p>";
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      {
        type: "field",
        inputType: "trigger",
        name: "body",
        label: "Corps",
        help: "Aide courte",
        previewLines: 1,
        value
      },
      { type: "field", inputType: "trigger", name: "brief", label: "Bref", required: true, emptyLabel: "Vide" }
    ]
  });
  const opened = [];
  form.addEventListener("jdf-trigger", (event) => {
    opened.push({ name: event.detail.name, value: event.detail.value });
  });
  const preview = form.querySelector('[data-field="body"] [data-trigger-preview]');
  const more = form.querySelector('[data-field="body"] [data-trigger-more]');
  const initial = readForm(form).body;
  const initialPreview = preview.textContent;
  const moreHiddenBefore = more.hidden;
  const collapsed = preview.getBoundingClientRect().height;
  more.click();
  const expanded = preview.getBoundingClientRect().height;
  const expandedState = more.getAttribute("aria-expanded");
  more.click();
  const recollapsed = preview.getBoundingClientRect().height;
  form.querySelector('[data-field="body"] .jdf-field-label').click();
  form.querySelector('[data-field="body"] [data-trigger-open]').click();
  const input = form.querySelector('[name="body"]');
  input.value = "<p>Court</p>";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  const brief = form.querySelector('[name="brief"]');
  const briefPreview = form.querySelector('[data-field="brief"] [data-trigger-preview]').textContent;
  const invalid = validateForm(form) === false;
  brief.value = "ok";
  brief.dispatchEvent(new Event("input", { bubbles: true }));
  document.querySelector("#out").textContent = JSON.stringify({
    errors,
    raw: value,
    initial,
    preview: initialPreview,
    moreHiddenBefore,
    moreHiddenAfter: more.hidden,
    collapsed,
    expanded,
    expandedState,
    recollapsed,
    opened,
    after: readForm(form).body,
    shortPreview: preview.textContent,
    briefPreview,
    invalid,
    valid: validateForm(form)
  }).replaceAll("&", String.fromCharCode(92) + "u0026").replaceAll("<", String.fromCharCode(92) + "u003c").replaceAll(">", String.fromCharCode(92) + "u003e");
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("trigger field previews, truncates and emits jdf-trigger", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-trigger-"));
  const file = resolve(directory, "event.html");
  try {
    await writeFile(file, page(
      pathToFileURL(resolve(root, "packages/core/dist/index.js")).href,
      pathToFileURL(resolve(root, "packages/core/src/base.css")).href,
      pathToFileURL(resolve(root, "packages/core/src/themes/default.css")).href
    ));
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.deepEqual(result.errors, []);
    assert.equal(result.initial, result.raw);
    assert.match(result.preview, /Bonjour tout le monde/);
    assert.equal(result.preview.includes("<"), false);
    assert.equal(result.moreHiddenBefore, false);
    assert.equal(result.moreHiddenAfter, true);
    assert.equal(result.expandedState, "true");
    assert.ok(result.expanded > result.collapsed);
    assert.ok(result.recollapsed <= result.collapsed + 1);
    assert.equal(result.opened.length, 2);
    assert.equal(result.opened[0].name, "body");
    assert.equal(result.opened[0].value, result.raw);
    assert.equal(result.after, "<p>Court</p>");
    assert.equal(result.shortPreview, "Court");
    assert.equal(result.briefPreview, "Vide");
    assert.equal(result.invalid, true);
    assert.equal(result.valid, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
