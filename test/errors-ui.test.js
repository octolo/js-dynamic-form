import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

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
    assert.equal(result.email, "");
    assert.doesNotMatch(result.email, /obligatoire/);
    assert.equal(result.username, "");
    assert.match(result.banner, /1 erreur/);
    assert.match(result.banner, /Erreurs générales/);
    assert.doesNotMatch(result.banner, /déjà utilisée/);
    assert.match(result.banner, /erreur est survenue/i);
    assert.equal(result.rows, 3);
    assert.equal(result.boxes, 9);
    assert.match(result.presets, /E-mail déjà utilisé/);
    assert.match(result.presets, /Erreur générale/);
    assert.equal(result.keptEmail, "a@exemple.fr");
    assert.equal(result.resetReady, true);
    assert.equal(result.afterValues.emailValue, "ada@exemple.fr");
    assert.equal(result.afterValues.usernameValue, "ada");
    assert.equal(result.afterValues.email, "");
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

test("adapted errors track edited fields and address surfaces without blocking retries", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-adapted-errors-"));
  const file = resolve(directory, "errors.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  try {
    await writeFile(file, `<!doctype html><meta charset="utf-8"><div id="app"></div><pre id="out"></pre>
<script type="module">
import { clearFormErrors, renderForm, setFormErrors, validateForm, writeForm } from "${source}";
try {
  const form = renderForm(document.querySelector("#app"), { fields: [
    { type: "field", inputType: "email", name: "email", label: "E-mail", value: "a@example.test",
      services: [{ type: "checkbox", name: "flag", title: "Flag" }] },
    { type: "field", inputType: "text", name: "other", label: "Autre", value: "ok" },
    { type: "field", inputType: "address", name: "address", label: "Adresse", url: "https://example.test", minLength: 99, required: true },
    { type: "field", inputType: "address", name: "places", label: "Lieux", url: "https://example.test", minLength: 99, repeatable: true, minItems: 2 },
    { type: "field", inputType: "selectapi", name: "tags", label: "Tags", appearance: "tags", options: [{ value: "x", label: "X", selected: true }] },
    { type: "repeater", name: "rows", minItems: 1, form: { fields: [
      { type: "field", inputType: "text", name: "city", label: "Ville", value: "Paris" }
    ] } }
  ] });
  const field = name => form.querySelector('[data-field="' + name + '"]');
  const text = name => field(name).querySelector("[data-field-error]").textContent;
  const banner = () => form.querySelector("[data-form-errors]").textContent;
  const search = field("address").querySelector("[data-address-search]");
  search.setAttribute("aria-describedby", "existing-help");
  const builtInValid = validateForm(form, { focus: false });
  const addressRequired = {
    text: text("address"), invalid: search.getAttribute("aria-invalid"),
    description: search.getAttribute("aria-describedby"),
    link: form.querySelector("[data-form-errors] a")?.getAttribute("href")
  };
  clearFormErrors(form);
  writeForm(form, { address: { text: "Paris" } });
  const response = { message: "Erreur générale", issues: [
    { path: "email.value", messages: ["E-mail refusé"] },
    { path: "email.flag", messages: ["Service refusé"] },
    { path: "other", messages: ["Autre refusé"] },
    { path: "address", messages: ["Adresse refusée"] },
    { path: "places[0]", messages: ["Premier lieu refusé"] },
    { path: "places[1]", messages: ["Second lieu refusé"] },
    { path: "tags", messages: ["Tags refusés"] },
    { path: "rows[0].city", messages: ["Ville refusée"] }
  ] };
  setFormErrors(form, response, data => ({
    form: data.message,
    fields: Object.fromEntries(data.issues.map(issue => [issue.path, issue.messages]))
  }));
  const email = form.querySelector('[name="email.value"]');
  const flag = form.querySelector('[name="email.flag"]');
  const row = form.querySelector('[name="rows[0].city"]');
  const sharedDescription = email.getAttribute("aria-describedby") === flag.getAttribute("aria-describedby")
    && Boolean(document.getElementById(email.getAttribute("aria-describedby")));
  const addressExternal = { text: text("address"), invalid: search.getAttribute("aria-invalid"),
    link: [...form.querySelectorAll("[data-form-errors] a")].find(link => link.textContent.includes("Adresse refusée"))?.getAttribute("href") };
  const edit = (control, value) => {
    control.value = value;
    control.dispatchEvent(new Event("input", { bubbles: true }));
  };
  edit(email, "b@example.test");
  const afterEmail = { email: text("email"), other: text("other"), address: text("address"), banner: banner() };
  const tagSearch = field("tags").querySelector("[data-select-api-search]");
  edit(tagSearch, "recherche");
  const tagSearchError = text("tags");
  field("tags").querySelector("[data-select-api-remove]").click();
  const tagChangeError = text("tags");
  const places = [...form.querySelectorAll('[data-repeatable-field="places"] [data-repeatable-field-item]')];
  edit(places[0].querySelector("[data-address-search]"), "Paris");
  const afterFirstPlace = places.map(place => place.querySelector("[data-field-error]").textContent);
  edit(places[1].querySelector("[data-address-part]"), "Lyon");
  const afterSecondPlace = places.map(place => place.querySelector("[data-field-error]").textContent);
  flag.checked = true;
  flag.dispatchEvent(new Event("change", { bubbles: true }));
  edit(search, "Lyon");
  edit(row, "Lyon");
  const afterEdits = { email: text("email"), other: text("other"), address: text("address"),
    addressInvalid: search.getAttribute("aria-invalid"), addressDescription: search.getAttribute("aria-describedby"), banner: banner() };
  let submitted = 0;
  form.addEventListener("submit", event => { event.preventDefault(); submitted += 1; });
  form.requestSubmit();
  const retry = submitted;
  form.querySelector('[name="other"]').required = true;
  edit(form.querySelector('[name="other"]'), "");
  form.requestSubmit();
  const invalidBlocked = submitted === retry;
  let invalidAdapter = false;
  try { setFormErrors(form, response, () => ({ fields: { other: { message: "invalid" } } })); }
  catch (error) { invalidAdapter = error instanceof TypeError; }
  document.querySelector("#out").textContent = JSON.stringify({
    builtInValid, addressRequired, sharedDescription, addressExternal, searchId: search.id,
    afterEmail, afterEdits, tagSearchError, tagChangeError, afterFirstPlace, afterSecondPlace, retry, invalidBlocked, invalidAdapter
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
    assert.equal(result.builtInValid, false);
    assert.match(result.addressRequired.text, /obligatoire/);
    assert.equal(result.addressRequired.invalid, "true");
    assert.match(result.addressRequired.description, /existing-help/);
    assert.equal(result.addressRequired.link, `#${result.searchId}`);
    assert.equal(result.sharedDescription, true);
    assert.deepEqual(result.addressExternal, { text: "Adresse refusée", invalid: "true", link: `#${result.searchId}` });
    assert.equal(result.afterEmail.email, "Service refusé");
    assert.equal(result.afterEmail.other, "Autre refusé");
    assert.equal(result.afterEmail.address, "Adresse refusée");
    assert.doesNotMatch(result.afterEmail.banner, /E-mail refusé/);
    assert.equal(result.tagSearchError, "Tags refusés");
    assert.equal(result.tagChangeError, "");
    assert.deepEqual(result.afterFirstPlace, ["", "Second lieu refusé"]);
    assert.deepEqual(result.afterSecondPlace, ["", ""]);
    assert.equal(result.afterEdits.email, "");
    assert.equal(result.afterEdits.other, "Autre refusé");
    assert.equal(result.afterEdits.address, "");
    assert.equal(result.afterEdits.addressInvalid, null);
    assert.equal(result.afterEdits.addressDescription, "existing-help");
    assert.match(result.afterEdits.banner, /Erreur générale/);
    assert.doesNotMatch(result.afterEdits.banner, /Ville refusée/);
    assert.equal(result.retry, 1);
    assert.equal(result.invalidBlocked, true);
    assert.equal(result.invalidAdapter, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("required repeatable fields need at least one value", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-repeatable-required-"));
  const file = resolve(directory, "repeatable-required.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  try {
    await writeFile(file, `<!doctype html><meta charset="utf-8"><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, validateForm } from "${source}";
try {
  const form = renderForm(document.querySelector("#app"), { fields: [
    { type: "field", inputType: "email", name: "emails", label: "E-mails", repeatable: true, required: true, minItems: 0 }
  ] });
  const host = form.querySelector('[data-repeatable-field="emails"]');
  const emptyValid = validateForm(form, { focus: false });
  const emptyError = host.querySelector(":scope > [data-field-error]")?.textContent.replace(/\\s+/g, " ").trim() ?? "";
  const emptyBanner = form.querySelector("[data-form-errors]")?.textContent.replace(/\\s+/g, " ").trim() ?? "";
  host.querySelector("[data-repeatable-field-add]").click();
  const blankValid = validateForm(form, { focus: false });
  host.querySelector("input").value = "a@b.fr";
  const filledValid = validateForm(form, { focus: false });
  document.querySelector("#out").textContent = JSON.stringify({
    emptyValid, emptyError, emptyBanner, blankValid, filledValid,
    mark: Boolean(host.querySelector(".jdf-required")),
    minItems: host.dataset.minItems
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
    assert.equal(result.minItems, "0");
    assert.equal(result.mark, true);
    assert.equal(result.emptyValid, false);
    assert.match(result.emptyError, /obligatoire/);
    assert.match(result.emptyBanner, /E-mails/);
    assert.equal(result.blankValid, false);
    assert.equal(result.filledValid, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
