import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, withBrowser } from "./browser.js";
import { withStaticServer } from "./server.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const exercise = `(async () => {
  let form = document.querySelector('form[name="contact"]');
  for (let attempt = 0; !form && attempt < 20; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    form = document.querySelector('form[name="contact"]');
  }
  if (!(form instanceof HTMLFormElement)) {
    return {
      error: "missing form",
      html: document.documentElement.outerHTML,
      resources: performance.getEntriesByType("resource").map(({ name }) => name)
    };
  }
  const name = form.querySelector('[name="name"]');
  const email = form.querySelector('[name="email"]');
  name.value = "";
  email.value = "";
  form.requestSubmit();
  const invalid = Boolean(form.querySelector(".jdf-invalid"));
  name.value = "Ada";
  email.value = "ada@exemple.fr";
  name.dispatchEvent(new Event("input", { bubbles: true }));
  email.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  form.requestSubmit();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const toggle = document.querySelector('[name="tooltips"]');
  const tips = () => document.querySelector('form[name="contact"]').querySelectorAll(".jdf-tooltip-trigger").length;
  const before = tips();
  toggle.click();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const hidden = tips();
  toggle.click();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const restored = tips();
  const contact = document.querySelector('form[name="contact"]');
  return {
    mounted: true,
    invalid,
    name: name.value,
    email: email.value,
    stillInvalid: Boolean(form.querySelector(".jdf-invalid")),
    text: document.body.innerText,
    before,
    hidden,
    restored,
    emailColor: contact.querySelector('[name="email"]').closest("[data-field]")?.querySelector(".jdf-labelled")?.getAttribute("style") || "",
    submitTip: Boolean(contact.querySelector('[name="send"]')?.closest("[data-field]")?.querySelector(".jdf-tooltip-trigger"))
  };
})()`;

test("examples mount, edit and submit", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  await withStaticServer(root, async (origin) => {
    const pages = [
      ["vanilla", pathToFileURL(resolve(root, "examples/vanilla/index.html")).href],
      ["web-component", pathToFileURL(resolve(root, "examples/web-component/index.html")).href],
      ["react", `${origin}/examples/react/dist/index.html`],
      ["vue", `${origin}/examples/vue/dist/index.html`]
    ];
    await withBrowser(executable, async (browser) => {
      for (const [name, page] of pages) {
        const tab = await browser.open(page);
        const result = await tab.evaluate(exercise);
        assert.equal(result.error, undefined, `${name}: ${JSON.stringify(result)}`);
        assert.equal(result.mounted, true, name);
        assert.equal(result.invalid, true, name);
        assert.equal(result.name, "Ada", name);
        assert.equal(result.email, "ada@exemple.fr", name);
        assert.equal(result.stillInvalid, false, name);
        assert.ok(result.before > 2, name);
        assert.equal(result.hidden, 0, name);
        assert.equal(result.restored, result.before, name);
        assert.match(result.emailColor, /#7c3aed/, name);
        assert.equal(result.submitTip, false, name);
        if (name !== "vanilla") assert.match(result.text, /Ada/, name);
      }
    });
  });
});
