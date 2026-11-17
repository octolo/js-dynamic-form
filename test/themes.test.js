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
const coreScript = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;

const sample = `(async () => {
  const view = document.defaultView;
  function read(theme) {
    const form = document.querySelector("[data-preview] form") || document.querySelector('form[name="contact"]') || document.querySelector("form");
    const text = form.querySelector('input[type="text"], input[type="search"], input[type="password"], textarea');
    const frame = form.querySelector(".jdf-control-frame");
    if (frame) frame.closest("[data-field]")?.classList.add("border");
    const surface = frame || text;
    const row = form.querySelector("[data-row]");
    const block = form.querySelector("[data-block]");
    const fieldset = form.querySelector("fieldset");
    const repeater = form.querySelector("[data-repeater]");
    const disabled = form.querySelector("[data-repeater-add]:disabled, [data-repeater-remove]:disabled");
    text.focus();
    const focused = view.getComputedStyle(surface);
    const required = form.querySelector("[required]");
    if (required) {
      required.value = "";
      form.requestSubmit();
    }
    const mark = form.querySelector(".jdf-error-mark");
    const invalid = form.querySelector('[aria-invalid="true"]');
    return {
      theme,
      radius: view.getComputedStyle(surface).borderRadius,
      top: view.getComputedStyle(surface).borderTopWidth,
      row: row ? view.getComputedStyle(row).display : "",
      block: block ? view.getComputedStyle(block).display : "",
      fieldsetRadius: fieldset ? view.getComputedStyle(fieldset).borderRadius : "",
      repeater: repeater ? view.getComputedStyle(repeater).display : "",
      focusOutline: focused.outlineWidth,
      frameBorder: frame ? view.getComputedStyle(frame).borderBottomWidth : "",
      frameInputBorder: frame ? view.getComputedStyle(frame.querySelector('input:not([type="hidden"], [type="checkbox"]), select, textarea')).borderWidth : "",
      errorColor: mark ? view.getComputedStyle(mark).color : "",
      invalidColor: invalid ? view.getComputedStyle(invalid).color : "",
      disabledOpacity: disabled ? view.getComputedStyle(disabled).opacity : "",
      disabledCursor: disabled ? view.getComputedStyle(disabled).cursor : ""
    };
  }
  async function use(theme) {
    const link = document.querySelector("#form-theme, link[href*='/themes/']");
    const next = link.href.replace(/themes\\/[^/]+\\.css$/, "themes/" + theme + ".css");
    if (link.href !== next) {
      await new Promise((resolve) => {
        link.addEventListener("load", () => resolve(), { once: true });
        link.href = next;
      });
    }
    return read(theme);
  }
  return { default: await use("default"), underline: await use("underline") };
})()`;

function structuresPage() {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link id="form-theme" rel="stylesheet" href="${defaultCss}">
<div id="app"></div>
<script src="${coreScript}"></script>
<script>
  JSDynamicForm.renderForm(document.querySelector("#app"), {
    fields: [
      { type: "row", label: "Ligne", fields: [
        { type: "field", inputType: "text", name: "first", label: "Prénom", required: true },
        { type: "field", inputType: "text", name: "last", label: "Nom", disabled: true }
      ]},
      { type: "block", fields: [
        { type: "field", inputType: "text", name: "city", label: "Ville" }
      ]},
      { type: "fieldset", legend: "Groupe", fields: [
        { type: "field", inputType: "text", name: "note", label: "Note" }
      ]},
      { type: "repeater", name: "items", label: "Éléments", minItems: 1, maxItems: 1, form: {
        fields: [{ type: "field", inputType: "text", name: "item", label: "Item" }]
      }}
    ]
  });
</script>`;
}

function assertTheme(name, styles) {
  assert.equal(styles.default.radius, "4px", name);
  assert.equal(styles.underline.radius, "0px", name);
  assert.equal(styles.underline.top, "0px", name);
  assert.notEqual(styles.default.focusOutline, "0px", name);
  assert.equal(styles.underline.focusOutline, "0px", name);
  if (styles.default.row) {
    assert.ok(["flex", "grid"].includes(styles.default.row), name);
    assert.ok(["flex", "grid"].includes(styles.underline.row), name);
  }
  if (styles.default.block) {
    assert.equal(styles.default.block, "flex", name);
    assert.equal(styles.underline.block, "flex", name);
  }
  if (styles.default.fieldsetRadius) {
    assert.equal(styles.default.fieldsetRadius, "4px", name);
    assert.equal(styles.underline.fieldsetRadius, "0px", name);
  }
  if (styles.default.repeater) {
    assert.notEqual(styles.default.repeater, "none", name);
    assert.notEqual(styles.underline.repeater, "none", name);
  }
  if (styles.default.disabledOpacity) {
    assert.equal(styles.default.disabledOpacity, "0.5", name);
    assert.equal(styles.underline.disabledOpacity, "0.5", name);
    assert.equal(styles.default.disabledCursor, "not-allowed", name);
  }
  if (styles.default.frameBorder) {
    assert.equal(styles.default.frameBorder, "1px", name);
    assert.equal(styles.default.frameInputBorder, "0px", name);
    assert.ok(["1px", "2px"].includes(styles.underline.frameBorder), name);
    assert.equal(styles.underline.frameInputBorder, "0px", name);
  }
  if (name === "password") assert.equal(styles.underline.frameBorder, "1px", name);
  if (styles.default.errorColor) {
    assert.equal(styles.default.errorColor, "rgb(122, 31, 31)", name);
    assert.equal(styles.underline.errorColor, "rgb(122, 31, 31)", name);
    assert.equal(styles.default.invalidColor, "rgb(122, 31, 31)", name);
    assert.equal(styles.underline.invalidColor, "rgb(122, 31, 31)", name);
  }
}

test("default and underline themes keep distinct computed styles", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-theme-"));
  const fixture = resolve(directory, "structures.html");
  await writeFile(fixture, structuresPage());
  const pages = [
    ["all-inputs", resolve(root, "packages/builder/presets/form/all-inputs.html")],
    ["selectapi", resolve(root, "packages/builder/presets/inputs/selectapi.html")],
    ["address", resolve(root, "packages/builder/presets/inputs/address.html")],
    ["password", resolve(root, "packages/builder/presets/inputs/password.html")],
    ["email", resolve(root, "packages/builder/presets/form/email.html")],
    ["vanilla", resolve(root, "examples/vanilla/index.html")],
    ["web-component", resolve(root, "examples/web-component/index.html")],
    ["structures", fixture]
  ];
  try {
    await withBrowser(executable, async (browser) => {
      for (const [name, page] of pages) {
        const tab = await browser.open(pathToFileURL(page).href);
        await tab.colorScheme("light");
        const styles = await tab.evaluate(sample);
        assertTheme(name, styles);
        if (name === "structures") {
          assert.equal(styles.default.block, "flex");
          assert.equal(styles.default.fieldsetRadius, "4px");
          assert.equal(styles.default.disabledOpacity, "0.5");
          assert.equal(styles.default.errorColor, "rgb(122, 31, 31)");
        }
        if (name === "email") {
          assert.notEqual(styles.default.repeater, "");
          assert.equal(styles.default.disabledOpacity, "0.5");
        }
        if (name === "all-inputs") assert.equal(styles.default.fieldsetRadius, "4px");
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

const selectPaddingScript = `(async () => {
  const view = document.defaultView;
  const metrics = (form) => {
    const text = form.querySelector('[name="text"]');
    const select = form.querySelector('[name="choice"]');
    const row = form.querySelector('[name="rowChoice"]');
    const repeat = form.querySelector('[data-repeatable-field="repeatChoice"] select');
    const frame = form.querySelector(".jdf-password-control");
    const textStyle = view.getComputedStyle(text);
    const selectStyle = view.getComputedStyle(select);
    text.focus();
    const focused = view.getComputedStyle(text);
    text.blur();
    JSDynamicForm.validateForm(form);
    const tags = view.getComputedStyle(form.querySelector(".jdf-tags-control"));
    const api = view.getComputedStyle(form.querySelector(".jdf-select-api-button"));
    const radio = view.getComputedStyle(form.querySelector(".jdf-invalid.jdf-repeatable-field-item"));
    const control = view.getComputedStyle(form.querySelector(".jdf-invalid .jdf-control-frame"));
    const otp = view.getComputedStyle(form.querySelector(".jdf-otp-native"));
    const range = view.getComputedStyle(form.querySelector(".jdf-date-range-value"));
    const shift = view.getComputedStyle(form.querySelector('[name="shift"]'));
    const slot = view.getComputedStyle(form.querySelector('[name="slot"]'));
    const drop = form.querySelector("[data-dropzone]");
    const file = form.querySelector('[name="file"]');
    return {
      textPadding: textStyle.paddingTop,
      selectPaddingTop: selectStyle.paddingTop,
      selectPaddingBottom: selectStyle.paddingBottom,
      textHeight: textStyle.height,
      selectHeight: selectStyle.height,
      rowPadding: view.getComputedStyle(row).paddingTop,
      repeatPadding: view.getComputedStyle(repeat).paddingTop,
      frameHeight: view.getComputedStyle(frame).height,
      focusOutline: focused.outlineWidth,
      tagsBackground: tags.backgroundColor,
      apiBackground: api.backgroundColor,
      radioBackground: radio.backgroundColor,
      frameBackground: control.backgroundColor,
      otpWidth: otp.width,
      otpPosition: otp.position,
      rangeWidth: range.width,
      shiftWidth: shift.width,
      shiftPosition: shift.position,
      slotWidth: slot.width,
      slotPosition: slot.position,
      dropDisplay: view.getComputedStyle(drop).display,
      fileDisplay: view.getComputedStyle(file).display
    };
  };
  const read = () => ({
    normal: metrics(document.querySelector("#normal form")),
    small: metrics(document.querySelector("#small form")),
    large: metrics(document.querySelector("#large form"))
  });
  const defaultTheme = read();
  const link = document.querySelector("#form-theme");
  const next = link.href.replace(/themes\\/[^/]+\\.css$/, "themes/underline.css");
  if (link.href !== next) {
    await new Promise((resolve) => {
      link.addEventListener("load", () => resolve(), { once: true });
      link.href = next;
    });
  }
  return { defaultTheme, underline: read() };
})()`;

function selectPaddingPage() {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link id="form-theme" rel="stylesheet" href="${defaultCss}">
<div id="normal"></div>
<div id="small"></div>
<div id="large"></div>
<pre id="out"></pre>
<script src="${coreScript}"></script>
<script>
  const fields = [
    { type: "field", inputType: "text", name: "text", label: "Texte" },
    { type: "field", inputType: "select", name: "choice", label: "Choix", options: [{ value: "a", label: "A", selected: true }] },
    { type: "row", fields: [
      { type: "field", inputType: "select", name: "rowChoice", label: "Ligne", options: [{ value: "a", label: "A" }] }
    ] },
    { type: "field", inputType: "select", name: "repeatChoice", label: "Répétition", repeatable: true, options: [{ value: "a", label: "A" }] },
    { type: "field", inputType: "password", name: "secret", label: "Secret", revealable: true, required: true },
    { type: "field", inputType: "file", name: "file", label: "Fichier" },
    { type: "field", inputType: "file", name: "drop", label: "Dépôt", appearance: "dropzone" },
    { type: "field", inputType: "selectapi", name: "person", label: "Personne", required: true, options: [{ value: "ada", label: "Ada" }] },
    { type: "field", inputType: "selectapi", name: "skills", label: "Compétences", appearance: "tags", required: true, options: [{ value: "api", label: "API" }] },
    { type: "field", inputType: "radio", name: "channel", label: "Canal", required: true, repeatable: true, options: [{ value: "mail", label: "Mail" }] },
    { type: "field", inputType: "text", name: "code", label: "Code", appearance: "otp", length: 4 },
    { type: "field", inputType: "date-range", name: "stay", label: "Séjour" },
    { type: "field", inputType: "time-range", name: "shift", label: "Horaire" },
    { type: "field", inputType: "datetime-range", name: "slot", label: "Créneau" }
  ];
  for (const [id, size] of [["normal", ""], ["small", "small"], ["large", "large"]]) {
    JSDynamicForm.renderForm(document.querySelector("#" + id), { class: size, fields });
  }
</script>`;
}

test("simple selects keep the theme padding and the shared height", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-padding-"));
  const file = resolve(directory, "select-padding.html");
  try {
    await writeFile(file, selectPaddingPage());
    let result;
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      await tab.colorScheme("light");
      result = await tab.evaluate(selectPaddingScript);
    });
    for (const theme of [result.defaultTheme, result.underline]) {
      for (const size of ["normal", "small", "large"]) {
        const box = theme[size];
        assert.equal(box.selectPaddingTop, box.textPadding, size);
        assert.equal(box.selectPaddingBottom, box.textPadding, size);
        assert.equal(box.selectHeight, box.textHeight, size);
        assert.equal(box.rowPadding, box.textPadding, size);
        assert.equal(box.repeatPadding, box.textPadding, size);
        assert.notEqual(box.selectHeight, "0px", size);
        assert.notEqual(box.frameHeight, "0px", size);
        assert.equal(box.otpWidth, "1px", size);
        assert.equal(box.rangeWidth, "1px", size);
        assert.equal(box.shiftWidth, "1px", size);
        assert.equal(box.slotWidth, "1px", size);
        assert.equal(box.shiftPosition, "absolute", size);
        assert.equal(box.slotPosition, "absolute", size);
        assert.equal(box.otpPosition, "absolute", size);
        assert.notEqual(box.dropDisplay, "none", size);
        assert.notEqual(box.fileDisplay, "none", size);
      }
    }
    assert.notEqual(result.defaultTheme.normal.focusOutline, "0px");
    assert.equal(result.underline.normal.focusOutline, "0px");
    assert.notEqual(result.defaultTheme.normal.tagsBackground, result.underline.normal.tagsBackground);
    assert.notEqual(result.defaultTheme.normal.apiBackground, result.underline.normal.apiBackground);
    assert.notEqual(result.defaultTheme.normal.radioBackground, result.underline.normal.radioBackground);
    assert.equal(result.defaultTheme.normal.frameBackground, result.underline.normal.frameBackground);
    assert.notEqual(result.defaultTheme.normal.textPadding, "0px");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
