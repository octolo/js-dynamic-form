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
const coreScript = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;
const builderScript = pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href;
const builderCss = pathToFileURL(resolve(root, "packages/builder/src/style.css")).href;

const page = `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "node_modules/@octolo/js-overlay/src/style.css")).href}">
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
  async function snap(scheme) {
    const form = document.querySelector("#" + scheme + " form");
    const input = form.querySelector('input[name="note"]');
    const mark = form.querySelector(".jdf-error-mark");
    const tooltipTrigger = form.querySelector(".jdf-tooltip-trigger");
    tooltipTrigger?.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
    tooltipTrigger?.focus();
    await new Promise((resolve) => setTimeout(resolve, 150));
    const tooltip = tooltipTrigger && document.getElementById(tooltipTrigger.getAttribute("aria-describedby") || "");
    input.focus();
    const surface = input.closest(".jdf-control-frame") || input;
    const focused = view.getComputedStyle(surface);
    const formStyle = view.getComputedStyle(form);
    return {
      attribute: form.getAttribute("data-jdf-color-scheme"),
      scheme: formStyle.colorScheme,
      background: view.getComputedStyle(surface).backgroundColor,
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
  return { auto: await snap("auto"), light: await snap("light"), dark: await snap("dark"), kept: document.querySelector("#auto form").dataset.kept };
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
      assert.equal(light.dark.canvas, "rgba(0, 0, 0, 0)");
      assert.equal(light.dark.text, "rgb(243, 239, 232)");
      assert.equal(light.dark.error, "rgb(255, 180, 176)");
      assert.equal(light.dark.scheme, "dark");
      assert.equal(light.light.scheme, "light");
      assert.notEqual(light.auto.border, light.dark.border);
      assert.equal(dark.auto.background, "rgb(64, 61, 57)");
      assert.equal(dark.auto.canvas, "rgba(0, 0, 0, 0)");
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
      const custom = await tab.evaluate(`(() => {
        const form = document.querySelector("#auto form");
        form.style.setProperty("--jdf-theme-color", "#112233");
        form.style.setProperty("--jdf-content-color", "#abcdef");
        const palette = JSDynamicForm.createSemanticPalette("#112233");
        for (const [property, value] of Object.entries(palette)) form.style.setProperty(property, value);
        const view = document.defaultView;
        const input = form.querySelector('input[name="note"]');
        return {
          background: view.getComputedStyle(input.closest(".jdf-control-frame") || input).backgroundColor,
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

test("builder palette preserves existing colors and updates generated contrast", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-builder-palette-"));
  const file = resolve(directory, "palette.html");
  await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${defaultCss}">
<link rel="stylesheet" href="${builderCss}">
<div id="builder"></div>
<div id="secondary"></div>
<div id="system"></div>
<div id="replay"></div>
<script src="${coreScript}"></script>
<script src="${builderScript}"></script>`);
  try {
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      await tab.colorScheme("light");
      const result = await tab.evaluate(`(async () => {
        const container = document.querySelector("#builder");
        const events = [];
        container.addEventListener("formbuilder:palettechange", event => events.push(event.detail));
        const callbacks = [];
        const builder = JSDynamicFormBuilder.createFormBuilder(container, {
          fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }]
        }, { themeColor: "#123456", onPaletteChange: value => callbacks.push(value) });
        const themeRoot = container.querySelector("[data-theme-select]").shadowRoot;
        await Promise.all([...themeRoot.querySelectorAll("link")].map(link => link.sheet ? null : new Promise(resolve => {
          link.addEventListener("load", resolve, { once: true });
          link.addEventListener("error", resolve, { once: true });
        })));
        const themeForm = themeRoot.querySelector("form");
        const set = (name, value, type = "change") => {
          const input = themeForm.querySelector('[name="' + name + '"]');
          input.value = value;
          input.dispatchEvent(new Event(type, { bubbles: true }));
          return input;
        };
        const preview = () => container.querySelector("[data-preview] form");
        const snap = () => ({
          palette: builder.getPalette(),
          background: getComputedStyle(preview().querySelector('[name="name"]')).backgroundColor,
          label: getComputedStyle(preview().querySelector("label")).color,
          json: JSON.parse(container.querySelector("[data-palette-json]").textContent),
          style: preview().getAttribute("style")
        });
        const paletteInputs = [...themeForm.querySelectorAll('input[name^="palette"]')];
        const initial = snap();
        const initialInputs = paletteInputs.map(input => ({
          name: input.name, type: input.type, value: input.value,
          field: input.closest("[data-field]")?.dataset.field,
          label: input.closest("label")?.textContent.trim()
        }));
        set("themeTextColor", "#336699", "input");
        set("palettePrimary", "#eeeeee", "input");
        set("palettePrimary", "#eeeeee");
        const primary = snap();
        const generatedInput = themeForm.querySelector('[name="paletteText"]').value;
        set("paletteSecondary", "#c02020", "input");
        const both = snap();
        set("paletteText", "#663399", "input");
        set("paletteHover", "#008000", "input");
        set("paletteHoverText", "#ffffff", "input");
        const manual = snap();
        const options = document.createElement("div");
        options.className = "jdf-select-api-options";
        options.innerHTML = '<button type="button" aria-selected="true">Option</button>';
        preview().append(options);
        const hovered = getComputedStyle(options.firstElementChild);
        const hoverStyle = { color: hovered.color, background: hovered.backgroundColor };
        options.remove();
        set("paletteBackground", "#abcdef", "input");
        const overridden = snap();
        set("themeColor", "#445566", "input");
        const afterLegacyChange = snap();
        const darkMode = themeForm.querySelector('[name="colorScheme"][value="dark"]');
        darkMode.checked = true;
        darkMode.dispatchEvent(new Event("change", { bubbles: true }));
        set("size", "large");
        const afterRedraw = snap();
        const config = builder.getConfig();
        const replay = JSDynamicForm.renderForm(document.querySelector("#replay"),
          { ...config, style: builder.getPalette() }, { colorScheme: "dark" });
        const replayBackground = getComputedStyle(replay.querySelector('[name="name"]')).backgroundColor;
        const secondaryContainer = document.querySelector("#secondary");
        const secondaryBuilder = JSDynamicFormBuilder.createFormBuilder(secondaryContainer, {
          fields: [{ type: "field", inputType: "text", name: "name", label: "Nom" }]
        });
        const secondaryForm = secondaryContainer.querySelector("[data-theme-select]").shadowRoot.querySelector("form");
        const secondaryInput = secondaryForm.querySelector('[name="paletteSecondary"]');
        secondaryInput.value = "#c02020";
        secondaryInput.dispatchEvent(new Event("input", { bubbles: true }));
        const secondary = secondaryBuilder.getPalette();
        secondaryBuilder.destroy();
        const systemContainer = document.querySelector("#system");
        const systemBuilder = JSDynamicFormBuilder.createFormBuilder(systemContainer);
        const systemForm = systemContainer.querySelector("[data-theme-select]").shadowRoot.querySelector("form");
        const systemInput = systemForm.querySelector('[name="paletteBackground"]');
        const systemLight = systemInput.value;
        window.paletteBuilder = builder;
        window.systemBuilder = systemBuilder;
        window.systemInput = systemInput;
        return { initial, initialInputs, primary, generatedInput, both, manual, overridden, afterLegacyChange,
          secondary, afterRedraw, config, events, callbacks, hoverStyle, systemLight, replayBackground };
      })()`);
      await tab.colorScheme("dark");
      const systemDark = await tab.evaluate(`(async () => {
        await new Promise(resolve => setTimeout(resolve, 150));
        const color = window.systemInput.value;
        window.paletteBuilder.destroy();
        window.systemBuilder.destroy();
        return color;
      })()`);
      assert.deepEqual(result.initial.palette, {});
      assert.equal(result.initial.background, "rgb(18, 52, 86)");
      assert.equal(result.initialInputs.length, 7);
      assert.ok(result.initialInputs.every(input => input.type === "color" && input.name === input.field && input.label));
      assert.equal(result.initialInputs.find(input => input.name === "palettePrimary").value, "#123456");
      assert.equal(result.primary.background, "rgb(238, 238, 238)");
      assert.equal(result.primary.label, "rgb(51, 102, 153)");
      assert.equal(result.primary.palette["--jdf-theme-color"], "#eeeeee");
      assert.equal(result.generatedInput, result.primary.palette["--jdf-theme-text"]);
      assert.notEqual(result.primary.palette["--jdf-theme-text"], result.both.palette["--jdf-theme-text"]);
      assert.equal(result.manual.palette["--jdf-theme-text"], "#663399");
      assert.equal(result.manual.palette["--jdf-theme-hover"], "#008000");
      assert.equal(result.manual.palette["--jdf-hover-text"], "#ffffff");
      assert.equal(result.hoverStyle.color, "rgb(255, 255, 255)");
      assert.equal(result.hoverStyle.background, "rgb(0, 128, 0)");
      assert.deepEqual(result.manual.json, result.manual.palette);
      assert.equal(result.secondary["--jdf-theme-color"], "#c02020");
      assert.equal(result.overridden.background, "rgb(171, 205, 239)");
      assert.equal(result.afterLegacyChange.background, result.overridden.background);
      assert.deepEqual(result.afterRedraw.palette, result.overridden.palette);
      assert.equal(result.replayBackground, "rgb(171, 205, 239)");
      assert.equal(result.systemLight, "#ffffff");
      assert.equal(systemDark, "#403d39");
      assert.equal(result.config.style, undefined);
      assert.deepEqual(result.callbacks, result.events);
      assert.equal(result.events.length, 7);
      const rgb = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
      const luminance = hex => rgb(hex).map(value => value / 255).map(value =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      ).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
      const contrast = (first, second) => {
        const levels = [luminance(first), luminance(second)].sort((a, b) => b - a);
        return (levels[0] + 0.05) / (levels[1] + 0.05);
      };
      for (const palette of [result.primary.palette, result.both.palette, result.secondary]) {
        const background = palette["--jdf-theme-color"];
        assert.ok(contrast(palette["--jdf-theme-text"], background) >= 4.5);
        assert.ok(contrast(palette["--jdf-theme-border"], background) >= 3);
        assert.ok(contrast(palette["--jdf-theme-hover"], background) >= 1.5);
        assert.ok(contrast(palette["--jdf-hover-text"], palette["--jdf-theme-hover"]) >= 4.5);
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
