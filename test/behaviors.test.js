import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm, validateForm, writeForm } from "${sourceUrl}";

function setValue(form, name, value) {
  const input = form.querySelector(\`[name="\${name}"]\`);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function click(form, selector) {
  form.querySelector(selector).click();
}

try {
  const app = document.querySelector("#app");
  const form = renderForm(app, {
    fields: [
      { type: "field", inputType: "checkbox", name: "other", label: "Autre" },
      { type: "field", inputType: "text", name: "detail", label: "Précisez", required: true, visibleWhen: { field: "other", equals: true } },
      { type: "field", inputType: "text", name: "givenName", label: "Prénom", autocomplete: "given-name" },
      { type: "field", inputType: "email", name: "email", label: "E-mail", autocomplete: "email" },
      { type: "field", inputType: "password", name: "password", label: "Mot de passe" },
      { type: "field", inputType: "password", name: "confirm", label: "Confirmation", sameAs: "password" },
      { type: "field", inputType: "text", name: "billing", label: "Facturation" },
      { type: "field", inputType: "checkbox", name: "sameAddress", label: "Identique", copy: { from: "billing", to: "shipping" } },
      { type: "field", inputType: "text", name: "shipping", label: "Livraison" },
      { type: "field", inputType: "tel", name: "phone", label: "Téléphone", format: "phone" },
      {
        type: "repeater",
        name: "lines",
        label: "Lignes",
        minItems: 0,
        form: { fields: [{ type: "field", inputType: "text", name: "label", label: "Libellé" }] }
      },
      {
        type: "field",
        inputType: "text",
        name: "steps",
        label: "Étapes",
        repeatable: true,
        minItems: 1,
        value: "Un"
      }
    ]
  });

  const detail = form.querySelector('[data-field="detail"]');
  const startedHidden = detail.hidden;
  const hiddenValid = validateForm(form, { focus: false });
  const hiddenValues = readForm(form);
  form.querySelector('[name="other"]').click();
  const shown = detail.hidden === false;
  const shownInvalid = validateForm(form, { focus: false }) === false;
  setValue(form, "detail", "Point relais");
  const shownValid = validateForm(form, { focus: false });

  setValue(form, "password", "secret12");
  setValue(form, "confirm", "autre");
  const mismatch = validateForm(form, { focus: false }) === false;
  const mismatchText = form.querySelector(".jdf-error, [data-jdf-error], .jdf-banner")?.textContent || form.textContent;
  setValue(form, "confirm", "secret12");
  const matched = validateForm(form, { focus: false });

  setValue(form, "billing", "Bellecour");
  form.querySelector('[name="sameAddress"]').click();
  const copied = readForm(form).shipping;
  setValue(form, "billing", "Lilas");
  const followed = readForm(form).shipping;
  form.querySelector('[name="sameAddress"]').click();
  setValue(form, "billing", "Autre");
  const kept = readForm(form).shipping;

  writeForm(form, {
    givenName: "Camille",
    email: "camille@exemple.fr",
    phone: "+33612345678",
    lines: [{ label: "Deux" }, { label: "Un" }],
    steps: ["Deux", "Un"]
  });
  const written = readForm(form);
  const upDisabled = form.querySelector("[data-repeater-up]").disabled;
  click(form, "[data-repeater-down]");
  const moved = readForm(form).lines.map(line => line.label);
  const stepUp = form.querySelectorAll("[data-repeatable-field-up]");
  stepUp[1].click();
  const steps = readForm(form).steps;
  const autocomplete = form.querySelector('[name="email"]').autocomplete;

  document.querySelector("#out").textContent = JSON.stringify({
    hiddenValid,
    startedHidden,
    detailHidden: detail.hidden,
    hiddenHasDetail: Object.hasOwn(hiddenValues, "detail"),
    shown,
    shownInvalid,
    shownValid,
    mismatch,
    mentionsIdentical: mismatchText.includes("identique"),
    matched,
    copied,
    followed,
    kept,
    writtenName: written.givenName,
    writtenEmail: written.email,
    writtenPhone: written.phone,
    upDisabled,
    moved,
    steps,
    autocomplete
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({
    error: String(error),
    stack: error.stack
  });
}
</script>`;
}

test("conditional fields, fill, comparison, copy and reordering", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-behaviors-"));
  const file = resolve(directory, "behaviors.html");
  try {
    await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
    const stdout = await runBrowser(executable, pathToFileURL(file).href, { budget: 8000 });
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.hiddenValid, true);
    assert.equal(result.startedHidden, true);
    assert.equal(result.detailHidden, false);
    assert.equal(result.hiddenHasDetail, false);
    assert.equal(result.shown, true);
    assert.equal(result.shownInvalid, true);
    assert.equal(result.shownValid, true);
    assert.equal(result.mismatch, true);
    assert.equal(result.mentionsIdentical, true);
    assert.equal(result.matched, true);
    assert.equal(result.copied, "Bellecour");
    assert.equal(result.followed, "Lilas");
    assert.equal(result.kept, "Lilas");
    assert.equal(result.writtenName, "Camille");
    assert.equal(result.writtenEmail, "camille@exemple.fr");
    assert.equal(result.writtenPhone.startsWith("+336"), true);
    assert.equal(result.upDisabled, true);
    assert.deepEqual(result.moved, ["Un", "Deux"]);
    assert.deepEqual(result.steps, ["Un", "Deux"]);
    assert.equal(result.autocomplete, "email");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("columns layout keeps form values readable and writable", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-columns-"));
  const file = resolve(directory, "columns.html");
  const sourceUrl = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  try {
    await writeFile(file, `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { readForm, renderForm, writeForm } from "${sourceUrl}";
try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "checkbox", name: "enabled", label: "Enabled" },
      {
        type: "columns",
        columns: 2,
        visibleWhen: { field: "enabled", equals: true },
        fields: [
          { type: "field", inputType: "text", name: "first", label: "First" },
          { type: "field", inputType: "email", name: "second", label: "Second" }
        ]
      }
    ]
  });
  const columns = form.querySelector("[data-columns]");
  const startsHidden = columns.hidden;
  const startsWithoutValues = !Object.hasOwn(readForm(form), "first");
  form.querySelector('[name="enabled"]').click();
  writeForm(form, { first: "Ada", second: "ada@example.test" });
  document.querySelector("#out").textContent = JSON.stringify({
    error: null,
    columns: columns.dataset.columns,
    startsHidden,
    startsWithoutValues,
    shown: !columns.hidden,
    values: readForm(form)
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error) });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, null);
    assert.equal(result.columns, "2");
    assert.equal(result.startsHidden, true);
    assert.equal(result.startsWithoutValues, true);
    assert.equal(result.shown, true);
    assert.equal(result.values.first, "Ada");
    assert.equal(result.values.second, "ada@example.test");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
