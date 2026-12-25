import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, withBrowser } from "./chrome.js";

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
  { type: "field", inputType: "date-range", name: "stay", label: "Séjour" },
  { type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 4 },
  { type: "fieldset", legend: "Groupe", fields: [
    { type: "field", inputType: "text", name: "note", label: "Note" }
  ]}
];
JSDynamicForm.renderForm(document.querySelector("#glass"), { fields }, { theme: "glass" });
JSDynamicForm.renderForm(document.querySelector("#square"), { fields }, { theme: "glass", radius: "0" });
</script>`);
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      const styles = await tab.evaluate(`(() => {
        const read = (id) => {
          const form = document.querySelector("#" + id + " form");
          const text = form.querySelector('[name="name"]');
          const frame = form.querySelector(".jdf-password-control");
          const inner = frame.querySelector("input");
          const fieldset = form.querySelector("fieldset");
          const stay = form.querySelector('[name="stay"]').closest(".jdf-control-frame");
          const stayStart = stay.querySelector('input[type="date"]');
          const otpBox = form.querySelector(".jdf-otp-box");
          const surface = getComputedStyle(text);
          return {
            radius: surface.borderTopLeftRadius,
            small: getComputedStyle(form.querySelector('[name="small"]')).borderTopLeftRadius,
            border: surface.borderTopWidth,
            stayBorder: getComputedStyle(stay).borderTopWidth,
            stayStartBorder: getComputedStyle(stayStart).borderTopWidth,
            otpBorder: getComputedStyle(otpBox).borderTopWidth,
            otpFrame: Boolean(otpBox.closest(".jdf-control-frame")),
            otpBlur: getComputedStyle(otpBox).backdropFilter || getComputedStyle(otpBox).webkitBackdropFilter,
            blur: surface.backdropFilter || surface.webkitBackdropFilter,
            frameBlur: getComputedStyle(frame).backdropFilter || getComputedStyle(frame).webkitBackdropFilter,
            innerBlur: getComputedStyle(inner).backdropFilter || getComputedStyle(inner).webkitBackdropFilter,
            fieldsetRadius: getComputedStyle(fieldset).borderTopLeftRadius,
            canvas: getComputedStyle(form).backgroundColor,
            fieldsetBackground: getComputedStyle(fieldset).backgroundColor,
            fieldsetBlur: getComputedStyle(fieldset).backdropFilter || getComputedStyle(fieldset).webkitBackdropFilter
          };
        };
        return { glass: read("glass"), square: read("square") };
      })()`);
      assert.equal(styles.glass.radius, "12px");
      assert.equal(styles.glass.small, "8px");
      assert.equal(styles.glass.border, "0px");
      assert.equal(styles.glass.stayBorder, "0px");
      assert.equal(styles.glass.stayStartBorder, "0px");
      assert.equal(styles.glass.otpBorder, "0px");
      assert.equal(styles.glass.otpFrame, false);
      assert.match(styles.glass.otpBlur, /blur\(18px\)/);
      assert.equal(styles.glass.fieldsetRadius, "12px");
      assert.match(styles.glass.blur, /blur\(18px\)/);
      assert.match(styles.glass.frameBlur, /blur\(18px\)/);
      assert.equal(styles.glass.innerBlur, "none");
      assert.equal(styles.glass.canvas, "rgba(0, 0, 0, 0)");
      assert.equal(styles.glass.fieldsetBackground, "rgba(0, 0, 0, 0)");
      assert.equal(styles.glass.fieldsetBlur, "none");
      assert.equal(styles.square.radius, "0px");
      assert.equal(styles.square.fieldsetRadius, "0px");
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("builder theme list switches the preview theme", async (t) => {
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
<link rel="stylesheet" href="${defaultCss}">
<link rel="stylesheet" href="${glassCss}">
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
        const form = document.querySelector("[data-preview] form");
        const before = getComputedStyle(document.querySelector('[name="name"]')).borderTopWidth;
        select.value = "glass";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        const input = getComputedStyle(document.querySelector('[name="name"]'));
        return {
          labels,
          before,
          theme: form.dataset.jdfTheme,
          border: input.borderTopWidth,
          blur: input.backdropFilter || input.webkitBackdropFilter
        };
      })()`);
      assert.deepEqual(switched.labels, [
        "Défaut",
        "Glass",
        "Octolo"
      ]);
      assert.equal(switched.before, "0px");
      assert.equal(switched.theme, "glass");
      assert.equal(switched.border, "0px");
      assert.match(switched.blur, /blur\(18px\)/);
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
