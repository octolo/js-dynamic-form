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
const underlineCss = pathToFileURL(resolve(root, "packages/core/src/themes/underline.css")).href;
const coreScript = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;
const builderScript = pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href;
const builderCss = pathToFileURL(resolve(root, "packages/builder/src/style.css")).href;

const page = `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link id="theme" rel="stylesheet" href="${defaultCss}">
<div id="auto"></div>
<div id="light"></div>
<div id="dark"></div>
<script src="${coreScript}"></script>
<script>
  const config = {
    name: "sample",
    fields: [
      {
        type: "field",
        inputType: "text",
        name: "name",
        label: "Nom",
        required: true,
        tooltip: "Aide"
      },
      { type: "field", inputType: "text", name: "note", label: "Note" }
    ]
  };
  for (const scheme of ["auto", "light", "dark"]) {
    JSDynamicForm.renderForm(document.querySelector("#" + scheme), config, { colorScheme: scheme });
    document.querySelector("#" + scheme + " form").requestSubmit();
  }
</script>`;

const read = `(async () => {
  const view = document.defaultView;
  function snap(scheme) {
    const form = document.querySelector("#" + scheme + " form");
    const input = form.querySelector('input[name="note"]');
    const mark = form.querySelector(".jdf-error-mark");
    const tooltip = form.querySelector(".jdf-tooltip");
    input.focus();
    const focused = view.getComputedStyle(input);
    const formStyle = view.getComputedStyle(form);
    return {
      attribute: form.getAttribute("data-jdf-color-scheme"),
      scheme: formStyle.colorScheme,
      background: view.getComputedStyle(input).backgroundColor,
      canvas: formStyle.backgroundColor,
      text: formStyle.color,
      border: focused.borderBottomColor,
      error: mark ? view.getComputedStyle(mark).color : "",
      tooltip: tooltip ? view.getComputedStyle(tooltip).color : "",
      tooltipBackground: tooltip ? view.getComputedStyle(tooltip).backgroundColor : "",
      success: formStyle.getPropertyValue("--jdf-success").trim()
    };
  }
  document.querySelector("#auto form").dataset.kept = "yes";
  return { auto: snap("auto"), light: snap("light"), dark: snap("dark"), kept: document.querySelector("#auto form").dataset.kept };
})()`;

test("themes follow the system and an explicit color scheme", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-color-scheme-"));
  const file = resolve(directory, "scheme.html");
  await writeFile(file, page);
  try {
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      await tab.colorScheme("light");
      const light = await tab.evaluate(read);
      await tab.colorScheme("dark");
      const dark = await tab.evaluate(read);
      assert.equal(dark.kept, "yes");
      for (const styles of [light, dark]) {
        for (const scheme of ["auto", "light", "dark"]) {
          assert.equal(styles[scheme].attribute, scheme);
        }
      }
      assert.equal(light.auto.background, "rgb(255, 255, 255)");
      assert.equal(light.auto.text, "rgb(0, 0, 0)");
      assert.equal(light.auto.error, "rgb(122, 31, 31)");
      assert.equal(light.auto.scheme, "light dark");
      assert.equal(light.light.background, light.auto.background);
      assert.equal(light.dark.background, "rgb(64, 61, 57)");
      assert.equal(light.dark.canvas, "rgb(26, 25, 22)");
      assert.equal(light.dark.text, "rgb(243, 239, 232)");
      assert.equal(light.dark.error, "rgb(255, 180, 176)");
      assert.equal(light.dark.scheme, "dark");
      assert.equal(light.light.scheme, "light");
      assert.notEqual(light.auto.border, light.dark.border);
      assert.equal(dark.auto.background, "rgb(64, 61, 57)");
      assert.equal(dark.auto.canvas, "rgb(26, 25, 22)");
      assert.equal(dark.auto.text, "rgb(243, 239, 232)");
      assert.equal(dark.auto.error, "rgb(255, 180, 176)");
      assert.equal(dark.auto.success, "#56d364");
      assert.equal(dark.auto.scheme, "light dark");
      assert.equal(dark.light.background, "rgb(255, 255, 255)");
      assert.equal(dark.light.text, "rgb(0, 0, 0)");
      assert.equal(dark.light.error, "rgb(122, 31, 31)");
      assert.equal(dark.light.scheme, "light");
      assert.equal(dark.dark.background, dark.auto.background);
      assert.notEqual(dark.auto.tooltip, dark.light.tooltip);
      assert.notEqual(dark.auto.tooltipBackground, dark.light.tooltipBackground);
      const underline = await tab.evaluate(`(async () => {
        const link = document.querySelector("#theme");
        await new Promise((resolve) => {
          link.addEventListener("load", () => resolve(), { once: true });
          link.href = ${JSON.stringify(underlineCss)};
        });
        return true;
      })()`);
      assert.equal(underline, true);
      const underlined = await tab.evaluate(read);
      assert.equal(underlined.auto.background, dark.auto.background);
      assert.equal(underlined.light.background, dark.light.background);
      assert.equal(underlined.auto.error, dark.auto.error);
      const custom = await tab.evaluate(`(() => {
        const form = document.querySelector("#auto form");
        form.style.setProperty("--jdf-theme-color", "#112233");
        form.style.setProperty("--jdf-content-color", "#abcdef");
        const palette = JSDynamicForm.createSemanticPalette("#112233");
        for (const [property, value] of Object.entries(palette)) form.style.setProperty(property, value);
        const view = document.defaultView;
        const input = form.querySelector('input[name="note"]');
        return {
          background: view.getComputedStyle(input).backgroundColor,
          text: view.getComputedStyle(form).color,
          success: form.style.getPropertyValue("--jdf-success")
        };
      })()`);
      assert.equal(custom.background, "rgb(17, 34, 51)");
      assert.equal(custom.text, "rgb(171, 205, 239)");
      assert.equal(custom.success, "#56D364");
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("builder keeps theme colors in CSS until they are customized", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-builder-scheme-"));
  const file = resolve(directory, "builder.html");
  await writeFile(file, `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${defaultCss}">
<link rel="stylesheet" href="${builderCss}">
<div id="builder"></div>
<div id="custom"></div>
<script src="${coreScript}"></script>
<script src="${builderScript}"></script>`);
  try {
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      const result = await tab.evaluate(`(async () => {
        const builder = JSDynamicFormBuilder.createFormBuilder(document.querySelector("#builder"), {
          fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }]
        });
        const preview = document.querySelector("#builder [data-preview] form");
        const root = document.querySelector("#builder .jdfb");
        const themeRoot = document.querySelector("#builder [data-theme-select]").shadowRoot;
        const themeForm = themeRoot.querySelector("form");
        await Promise.all([...themeRoot.querySelectorAll("link")].map((link) => link.sheet ? null : new Promise((resolve) => {
          link.addEventListener("load", resolve, { once: true });
          link.addEventListener("error", resolve, { once: true });
        })));
        const before = preview.getAttribute("style") || "";
        const radios = [...themeForm.querySelectorAll('[name="colorScheme"]')];
        const modes = radios.map((radio) => {
          const option = radio.closest(".jdf-radio-option");
          return {
            value: radio.value,
            label: option?.textContent?.trim() || "",
            width: option?.getBoundingClientRect().width || 0
          };
        });
        const scheme = themeForm.querySelector('[name="colorScheme"][value="dark"]');
        scheme.checked = true;
        scheme.dispatchEvent(new Event("change", { bubbles: true }));
        const forced = {
          preview: preview.getAttribute("data-jdf-color-scheme"),
          root: root.getAttribute("data-jdf-color-scheme")
        };
        const color = themeForm.querySelector('[name="themeColor"]');
        color.value = "#123456";
        color.dispatchEvent(new Event("input", { bubbles: true }));
        JSDynamicFormBuilder.createFormBuilder(document.querySelector("#custom"), {
          fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }]
        }, { themeColor: "#abcdef", colorScheme: "light" });
        const customPreview = document.querySelector("#custom [data-preview] form");
        const after = preview.getAttribute("style") || "";
        const custom = customPreview.getAttribute("style") || "";
        const customScheme = customPreview.getAttribute("data-jdf-color-scheme");
        builder.destroy();
        return { before, modes, forced, after, custom, customScheme };
      })()`);
      assert.deepEqual(result.modes.map((mode) => mode.value), ["auto", "light", "dark"]);
      assert.ok(result.modes.every((mode) => mode.width >= 24), JSON.stringify(result.modes));
      assert.equal(result.before.includes("--jdf-theme-color"), false);
      assert.equal(result.before.includes("--jdf-content-color"), false);
      assert.equal(result.forced.preview, "dark");
      assert.equal(result.forced.root, "dark");
      assert.match(result.after, /--jdf-theme-color:\s*#123456/i);
      assert.match(result.custom, /--jdf-theme-color:\s*#abcdef/i);
      assert.equal(result.customScheme, "light");
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
