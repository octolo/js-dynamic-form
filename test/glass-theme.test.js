import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, withBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const baseCss = pathToFileURL(resolve(root, "packages/core/src/base.css")).href;
const defaultCss = pathToFileURL(resolve(root, "packages/core/src/themes/default.css")).href;
const glassCss = pathToFileURL(resolve(root, "packages/core/src/themes/glass.css")).href;
const coreScript = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;
const builderScript = pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href;

test("glass theme frosts controls and keeps a custom radius", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-glass-"));
  const file = resolve(directory, "glass.html");
  try {
    await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${glassCss}">
<div id="glass"></div><div id="square"></div>
<script src="${coreScript}"></script>
<script>
const fields = [
  { type: "field", inputType: "text", name: "name", label: "Nom" },
  { type: "field", inputType: "text", name: "small", class: "small" },
  { type: "field", inputType: "password", name: "secret", revealable: true },
  { type: "fieldset", legend: "Groupe", fields: [
    { type: "field", inputType: "text", name: "note", label: "Note" }
  ]}
];
JSDynamicForm.renderForm(document.querySelector("#glass"), { fields });
JSDynamicForm.renderForm(document.querySelector("#square"), { fields }, { radius: "0" });
</script>`);
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      const styles = await tab.evaluate(`(() => {
        const read = (id) => {
          const form = document.querySelector("#" + id + " form");
          const text = form.querySelector('[name="name"]');
          const frame = form.querySelector(".jdf-password-control").closest(".jdf-combined-row");
          const inner = frame.querySelector("input");
          const fieldset = form.querySelector("fieldset");
          const surface = getComputedStyle(text.closest(".jdf-control-frame"));
          return {
            radius: surface.borderTopLeftRadius,
            small: getComputedStyle(form.querySelector('[name="small"]').closest(".jdf-control-frame")).borderTopLeftRadius,
            border: surface.borderTopWidth,
            blur: surface.backdropFilter || surface.webkitBackdropFilter,
            frameBlur: getComputedStyle(frame).backdropFilter || getComputedStyle(frame).webkitBackdropFilter,
            innerBlur: getComputedStyle(inner).backdropFilter || getComputedStyle(inner).webkitBackdropFilter,
            fieldsetRadius: getComputedStyle(fieldset).borderTopLeftRadius
          };
        };
        return { glass: read("glass"), square: read("square") };
      })()`);
      assert.equal(styles.glass.radius, "12px");
      assert.equal(styles.glass.small, "8px");
      assert.equal(styles.glass.border, "1px");
      assert.equal(styles.glass.fieldsetRadius, "12px");
      assert.match(styles.glass.blur, /blur\(18px\)/);
      assert.match(styles.glass.frameBlur, /blur\(18px\)/);
      assert.equal(styles.glass.innerBlur, "none");
      assert.equal(styles.square.radius, "0px");
      assert.equal(styles.square.fieldsetRadius, "0px");
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("builder theme list switches the preview stylesheet", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-theme-switch-"));
  const file = resolve(directory, "switch.html");
  try {
    await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link id="form-theme" rel="stylesheet" href="${defaultCss}">
<div id="builder"></div>
<script src="${coreScript}"></script>
<script src="${builderScript}"></script>
<script>
JSDynamicFormBuilder.createFormBuilder(document.querySelector("#builder"), {
  fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }]
});
</script>`);
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      const switched = await tab.evaluate(`(async () => {
        const themeForm = document.querySelector("[data-theme-select]").shadowRoot.querySelector("form");
        const select = themeForm.querySelector('[name="theme"]');
        const labels = [...select.options].map(option => option.text);
        const before = getComputedStyle(document.querySelector('[name="name"]').closest(".jdf-control-frame")).borderTopWidth;
        const link = document.querySelector("#form-theme");
        const loaded = new Promise((resolve, reject) => {
          link.addEventListener("load", () => resolve(true), { once: true });
          link.addEventListener("error", () => reject(new Error("theme stylesheet failed")), { once: true });
        });
        select.value = "glass";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        await loaded;
        const input = getComputedStyle(document.querySelector('[name="name"]').closest(".jdf-control-frame"));
        return {
          labels,
          before,
          href: link.href,
          border: input.borderTopWidth,
          blur: input.backdropFilter || input.webkitBackdropFilter
        };
      })()`);
      assert.deepEqual(switched.labels, ["Défaut", "Glass"]);
      assert.equal(switched.before, "0px");
      assert.match(switched.href, /\/themes\/glass\.css$/);
      assert.equal(switched.border, "1px");
      assert.match(switched.blur, /blur\(18px\)/);
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
