import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { browserPath, runBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { clearFormErrors, renderForm, setFormErrors, validateForm } from "${sourceUrl}";

const text = (name) => document.querySelector('[data-field="' + name + '"] [data-field-error]')?.textContent.replace(/\\s+/g, " ").trim() ?? "";
const hidden = (name) => document.querySelector('[data-field="' + name + '"] [data-field-error]')?.hidden ?? null;
const banner = () => document.querySelector("[data-form-errors]")?.textContent.replace(/\\s+/g, " ").trim() ?? "";

try {
  const form = renderForm(document.querySelector("#app"), {
    messages: { summary: "Corrigez le formulaire." },
    fields: [
      { type: "field", inputType: "email", name: "email", label: "E-mail", required: true },
      {
        type: "field",
        inputType: "text",
        name: "code",
        label: "Code",
        required: true,
        pattern: "[A-Z]+",
        messages: { patternMismatch: "Lettres uniquement." }
      },
      { type: "field", inputType: "text", name: "note", label: "Note", minLength: 3 },
      { type: "field", inputType: "number", name: "age", label: "Age", min: 10, max: 100 },
      { type: "field", inputType: "checkbox", name: "ok", label: "Accord", required: true },
      {
        type: "field",
        inputType: "radio",
        name: "rating",
        label: "Avis",
        required: true,
        options: [{ value: "no", label: "Non" }, { value: "yes", label: "Oui" }]
      },
      {
        type: "field",
        inputType: "email",
        name: "emails",
        label: "E-mails",
        required: true,
        repeatable: true,
        minItems: 1
      },
      { type: "field", inputType: "submit", name: "send", label: "Envoyer", value: "Envoyer" }
    ]
  });

  const result = {
    noValidate: form.noValidate === true,
    bannerFirst: form.firstElementChild?.hasAttribute("data-form-errors") === true,
    emptyValid: validateForm(form, { focus: false })
  };
  result.emailRequired = text("email");
  result.codeRequired = text("code");
  result.okRequired = text("ok");
  result.ratingRequired = text("rating");
  result.emailsRequired = text("emails");
  result.noteEmpty = text("note");
  result.bannerEmpty = banner();
  result.emailInvalid = form.querySelector('[name="email"]').getAttribute("aria-invalid");

  form.querySelector('[name="email"]').value = "   ";
  validateForm(form, { focus: false });
  result.blankRequired = text("email");

  form.querySelector('[name="email"]').value = "pas-un-email";
  form.querySelector('[name="code"]').value = "ab";
  form.querySelector('[name="note"]').value = "xy";
  form.querySelector('[name="age"]').value = "2";
  validateForm(form, { focus: false });
  result.emailType = text("email");
  result.codePattern = text("code");
  result.noteLength = text("note");
  result.ageRange = text("age");

  form.querySelector('[name="email"]').value = "a@b.fr";
  form.querySelector('[name="code"]').value = "ABC";
  form.querySelector('[name="note"]').value = "bonjour";
  form.querySelector('[name="age"]').value = "20";
  form.querySelector('[name="ok"]').checked = true;
  form.querySelector('[name="rating"][value="yes"]').checked = true;
  form.querySelector('[data-repeatable-field="emails"] input').value = "c@d.fr";
  result.fixedValid = validateForm(form, { focus: false });
  result.codeHidden = hidden("code");

  setFormErrors(form, {
    form: "Enregistrement impossible.",
    fields: {
      email: "Cette adresse e-mail est déjà utilisée.",
      missing: "Introuvable."
    }
  });
  result.externalEmail = text("email");
  result.externalBanner = banner();
  result.codeStillHidden = hidden("code");

  let submitted = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted = true;
  });
  form.querySelector('[name="email"]').value = "";
  form.requestSubmit();
  result.submitBlocked = submitted === false;
  result.requiredAgain = text("email");

  form.querySelector('[name="email"]').value = "a@b.fr";
  clearFormErrors(form);
  result.clearedHidden = document.querySelector("[data-form-errors]").hidden;
  form.requestSubmit();
  result.submitAllowed = submitted === true;
  result.afterClear = text("email");

  document.querySelector("#out").textContent = JSON.stringify(result);
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({
    error: String(error),
    stack: error.stack
  });
}
</script>`;
}

function builderPage(coreUrl, builderUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<div id="builder"></div>
<pre id="out"></pre>
<script src="${coreUrl}"></script>
<script src="${builderUrl}"></script>
<script>
try {
  globalThis.JSDynamicFormBuilder.createFormBuilder(document.querySelector("#builder"), {
    name: "Essai",
    fields: [
      { type: "field", inputType: "email", name: "email", label: "E-mail", required: true, pattern: ".+@exemple\\.fr", value: "ada@exemple.fr" },
      { type: "field", inputType: "text", name: "username", label: "Nom d’utilisateur", required: true, value: "ada" }
    ]
  });
  const form = document.querySelector("[data-preview] .jdf-form");
  const text = (name) => form.querySelector('[data-field="' + name + '"] [data-field-error]')?.textContent.replace(/\\s+/g, " ").trim() ?? "";
  const errorForm = document.querySelector("[data-error-presets]").shadowRoot;
  const resetReady = !document.querySelector("[data-reset-form]").disabled;
  form.querySelector('[name="email"]').value = "";
  form.querySelector('[name="username"]').value = "";
  document.querySelector("[data-check-form]").click();
  const checked = {
    email: text("email"),
    username: text("username"),
    banner: form.querySelector("[data-form-errors]").textContent.replace(/\\s+/g, " ").trim()
  };
  errorForm.querySelector('[name="email-taken"]').click();
  errorForm.querySelector('[name="server"]').click();
  form.querySelector('[name="email"]').value = "a@exemple.fr";
  form.querySelector('[name="email"]').dispatchEvent(new Event("input", { bubbles: true }));
  form.querySelector('[name="username"]').value = "louise";
  form.querySelector('[name="username"]').dispatchEvent(new Event("input", { bubbles: true }));
  const filled = {
    email: text("email"),
    username: text("username"),
    banner: form.querySelector("[data-form-errors]").textContent.replace(/\\s+/g, " ").trim(),
    presets: errorForm.textContent.replace(/\\s+/g, " ").trim(),
    rows: errorForm.querySelectorAll("[data-row]").length,
    boxes: errorForm.querySelectorAll('input[type="checkbox"]').length
  };
  const keptEmail = form.querySelector('[name="email"]').value;
  document.querySelector("[data-reset-values]").click();
  const restored = document.querySelector("[data-preview] .jdf-form");
  const restoredText = (name) => restored.querySelector('[data-field="' + name + '"] [data-field-error]')?.textContent.replace(/\\s+/g, " ").trim() ?? "";
  const afterValues = {
    emailValue: restored.querySelector('[name="email"]').value,
    usernameValue: restored.querySelector('[name="username"]').value,
    email: restoredText("email"),
    banner: restored.querySelector("[data-form-errors]").hidden
  };
  document.querySelector("[data-check-form]").click();
  document.querySelector("[data-reset-form]").click();
  const preview = document.querySelector("[data-preview] .jdf-form");
  const afterFull = {
    fields: preview.querySelectorAll("[data-field]").length,
    structure: document.querySelectorAll("[data-builder] [data-node-id]").length,
    emailValue: preview.querySelector('[name="email"]').value,
    usernameValue: preview.querySelector('[name="username"]').value,
    banner: preview.querySelector("[data-form-errors]").hidden,
    emailTaken: errorForm.querySelector('[name="email-taken"]').checked,
    server: errorForm.querySelector('[name="server"]').checked,
    resetOff: document.querySelector("[data-reset-form]").disabled
  };
  document.querySelector("#out").textContent = JSON.stringify({
    checked,
    email: filled.email,
    username: filled.username,
    banner: filled.banner,
    presets: filled.presets,
    rows: filled.rows,
    boxes: filled.boxes,
    keptEmail,
    resetReady,
    afterValues,
    afterFull
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("builder previews built-in and external errors", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }

  const directory = await mkdtemp(resolve(tmpdir(), "jdf-builder-errors-"));
  const file = resolve(directory, "builder.html");
  await writeFile(file, builderPage(
    pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href,
    pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href
  ));

  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.match(result.checked.email, /obligatoire/);
    assert.match(result.checked.username, /obligatoire/);
    assert.match(result.checked.banner, /2 erreurs/);
    assert.match(result.checked.banner, /Champs/);
    assert.doesNotMatch(result.checked.banner, /Erreurs générales/);
    assert.match(result.email, /déjà utilisée/);
    assert.doesNotMatch(result.email, /obligatoire/);
    assert.equal(result.username, "");
    assert.match(result.banner, /2 erreurs/);
    assert.match(result.banner, /Erreurs générales/);
    assert.match(result.banner, /Champs/);
    assert.match(result.banner, /déjà utilisée/);
    assert.match(result.banner, /erreur est survenue/i);
    assert.equal(result.rows, 3);
    assert.equal(result.boxes, 9);
    assert.match(result.presets, /E-mail déjà utilisé/);
    assert.match(result.presets, /Erreur générale/);
    assert.equal(result.keptEmail, "a@exemple.fr");
    assert.equal(result.resetReady, true);
    assert.equal(result.afterValues.emailValue, "ada@exemple.fr");
    assert.equal(result.afterValues.usernameValue, "ada");
    assert.match(result.afterValues.email, /déjà utilisée/);
    assert.equal(result.afterValues.banner, false);
    assert.equal(result.afterFull.fields, 2);
    assert.equal(result.afterFull.structure, 2);
    assert.equal(result.afterFull.emailValue, "");
    assert.equal(result.afterFull.usernameValue, "");
    assert.equal(result.afterFull.banner, true);
    assert.equal(result.afterFull.emailTaken, false);
    assert.equal(result.afterFull.server, false);
    assert.equal(result.afterFull.resetOff, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("form errors render in a browser", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }

  const directory = await mkdtemp(resolve(tmpdir(), "jdf-errors-"));
  const file = resolve(directory, "errors.html");
  const sourceUrl = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  await writeFile(file, page(sourceUrl));

  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.noValidate, true);
    assert.equal(result.bannerFirst, true);
    assert.equal(result.emptyValid, false);
    assert.match(result.emailRequired, /obligatoire/);
    assert.match(result.codeRequired, /obligatoire/);
    assert.match(result.okRequired, /obligatoire/);
    assert.match(result.ratingRequired, /obligatoire/);
    assert.match(result.emailsRequired, /obligatoire/);
    assert.equal(result.noteEmpty, "");
    assert.match(result.bannerEmpty, /5 erreurs/);
    assert.match(result.bannerEmpty, /Corrigez le formulaire/);
    assert.match(result.bannerEmpty, /Champs/);
    assert.match(result.bannerEmpty, /E-mail :/);
    assert.match(result.bannerEmpty, /E-mails \(1\) :/);
    assert.doesNotMatch(result.bannerEmpty, /Erreurs générales/);
    assert.equal(result.emailInvalid, "true");
    assert.match(result.blankRequired, /obligatoire/);
    assert.match(result.emailType, /e-mail/);
    assert.equal(result.codePattern, "Lettres uniquement.");
    assert.match(result.noteLength, /au moins 3/);
    assert.match(result.ageRange, /minimale est 10/);
    assert.equal(result.fixedValid, true);
    assert.equal(result.codeHidden, true);
    assert.match(result.externalEmail, /déjà utilisée/);
    assert.match(result.externalBanner, /3 erreurs/);
    assert.match(result.externalBanner, /Erreurs générales/);
    assert.match(result.externalBanner, /Champs/);
    assert.match(result.externalBanner, /Enregistrement impossible/);
    assert.match(result.externalBanner, /Introuvable/);
    assert.equal(result.codeStillHidden, true);
    assert.equal(result.submitBlocked, true);
    assert.match(result.requiredAgain, /obligatoire/);
    assert.match(result.requiredAgain, /déjà utilisée/);
    assert.equal(result.clearedHidden, true);
    assert.equal(result.submitAllowed, true);
    assert.equal(result.afterClear, "");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
