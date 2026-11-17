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
  const main = document.querySelector("#app form");
  const field = (name) => main.querySelector('[data-field="' + name + '"]');
  function snap(element) {
    const style = view.getComputedStyle(element);
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      top: style.borderTopWidth,
      right: style.borderRightWidth,
      bottom: style.borderBottomWidth,
      left: style.borderLeftWidth,
      bottomColor: style.borderBottomColor,
      radius: style.borderTopLeftRadius,
      opacity: style.opacity,
      cursor: style.cursor,
      height: style.height
    };
  }
  function focusPair(target, owner, inner) {
    const idle = { owner: snap(owner), inner: inner ? snap(inner) : null };
    target.focus({ focusVisible: true });
    const active = { owner: snap(owner), inner: inner ? snap(inner) : null };
    target.blur();
    return { idle, active };
  }
  function read() {
    const text = field("text").querySelector("input");
    const classic = field("classic");
    const classicButton = classic.querySelector(".jdf-select-api-button");
    const panel = classic.querySelector("[data-select-api-panel]");
    const panelSearch = classic.querySelector(".jdf-select-api-panel-search");
    panel.hidden = false;
    const panelHeight = snap(panelSearch).height;
    panel.hidden = true;
    const tags = field("tags");
    const tagsControl = tags.querySelector(".jdf-tags-control");
    const tagsSearch = tags.querySelector("[data-select-api-search]");
    const repeat = field("repeatTags");
    const repeatFrame = repeat.querySelector(".jdf-control-frame");
    const repeatTags = repeat.querySelector(".jdf-tags-control");
    const repeatSearch = repeat.querySelector("[data-select-api-search]");
    const password = field("secret");
    const passwordFrame = password.querySelector(".jdf-password-control");
    const passwordInput = password.querySelector('input[type="password"]');
    const passwordToggle = password.querySelector("[data-password-toggle]");
    const address = field("place").querySelector("[data-address-search]");
    const dual = field("cities").querySelector(".jdf-dual-control");
    const dualSearch = dual.querySelector('input[type="search"]');
    const disabledClassic = field("disabledClassic").querySelector(".jdf-select-api-button");
    const disabledTags = field("disabledTags").querySelector(".jdf-tags-control");
    const disabledSearch = field("disabledTags").querySelector("[data-select-api-search]");
    const row = main.querySelector(".jdf-row-line");
    const radio = field("choices");
    const smallForm = document.querySelector("#small form");
    const largeForm = document.querySelector("#large form");
    return {
      text: focusPair(text, text, null),
      textHeight: snap(text).height,
      classic: focusPair(classicButton, classicButton, null),
      panelHeight,
      tags: focusPair(tagsSearch, tagsControl, tagsSearch),
      repeatTags: focusPair(repeatSearch, repeatFrame, repeatTags),
      repeatSearch: focusPair(repeatSearch, repeatSearch, null),
      password: focusPair(passwordInput, passwordFrame, passwordInput),
      passwordToggle: focusPair(passwordToggle, passwordFrame, passwordToggle),
      address: focusPair(address, address, null),
      dual: focusPair(dualSearch, dual, dualSearch),
      disabledClassic: { ...snap(disabledClassic), disabled: disabledClassic.disabled },
      disabledTags: { ...snap(disabledTags), disabled: disabledSearch.disabled },
      row: snap(row),
      lineText: snap(field("lineText").querySelector("input")),
      lineTags: snap(field("lineTags").querySelector(".jdf-tags-control")),
      lineButton: snap(field("lineApi").querySelector(".jdf-select-api-button")),
      lineFrame: snap(field("lineRepeat").querySelector(".jdf-control-frame")),
      radio: snap(radio),
      smallVar: view.getComputedStyle(smallForm).getPropertyValue("--jdf-control-height").trim(),
      largeVar: view.getComputedStyle(largeForm).getPropertyValue("--jdf-control-height").trim(),
      smallHeight: snap(smallForm.querySelector("input")).height,
      largeHeight: snap(largeForm.querySelector("input")).height
    };
  }
  async function use(theme) {
    const link = document.querySelector("#form-theme");
    const next = link.href.replace(/themes\\/[^/]+\\.css$/, "themes/" + theme + ".css");
    if (link.href !== next) {
      await new Promise((resolve) => {
        link.addEventListener("load", () => resolve(), { once: true });
        link.href = next;
      });
    }
    return read();
  }
  const themes = { default: await use("default"), underline: await use("underline") };
  const form = document.querySelector("#app form");
  JSDynamicForm.validateForm(form, { focus: false });
  const classicButton = field("classic").querySelector(".jdf-select-api-button");
  const tagsSearch = field("tags").querySelector("[data-select-api-search]");
  themes.validation = {
    classicInvalid: classicButton.getAttribute("aria-invalid"),
    classicDescribed: classicButton.getAttribute("aria-describedby"),
    tagsInvalid: tagsSearch.getAttribute("aria-invalid"),
    tagsDescribed: tagsSearch.getAttribute("aria-describedby"),
    classicMark: Boolean(field("classic").querySelector(".jdf-error-mark")),
    tagsMark: Boolean(field("tags").querySelector(".jdf-error-mark")),
    textMark: Boolean(field("text").querySelector(".jdf-error-mark"))
  };
  JSDynamicForm.clearFormErrors(form);
  themes.validation.clearedClassic = classicButton.getAttribute("aria-invalid");
  themes.validation.clearedClassicDescribed = classicButton.getAttribute("aria-describedby");
  themes.validation.clearedTags = tagsSearch.getAttribute("aria-invalid");
  themes.validation.clearedTagsDescribed = tagsSearch.getAttribute("aria-describedby");
  return themes;
})()`;

function page() {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}">
<link id="form-theme" rel="stylesheet" href="${defaultCss}">
<div id="small"></div>
<div id="large"></div>
<div id="app"></div>
<script src="${coreScript}"></script>
<script>
  const option = [{ value: "a", label: "A" }];
  JSDynamicForm.renderForm(document.querySelector("#small"), {
    class: "small",
    fields: [{ type: "field", inputType: "text", name: "smallText", label: "Petit" }]
  });
  JSDynamicForm.renderForm(document.querySelector("#large"), {
    class: "large",
    fields: [{ type: "field", inputType: "text", name: "largeText", label: "Grand" }]
  });
  JSDynamicForm.renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "text", name: "text", label: "Texte", required: true },
      { type: "field", inputType: "selectapi", name: "classic", label: "Liste", required: true, search: true, options: option },
      { type: "field", inputType: "selectapi", name: "tags", label: "Etiquettes", required: true, appearance: "tags", options: option },
      { type: "field", inputType: "selectapi", name: "repeatTags", label: "Etiquettes répétées", appearance: "tags", repeatable: true, minItems: 1, options: option },
      { type: "field", inputType: "password", name: "secret", label: "Secret", revealable: true },
      { type: "field", inputType: "address", name: "place", label: "Lieu", url: "https://example.test/address" },
      { type: "field", inputType: "select", name: "cities", label: "Villes", multiple: true, appearance: "dual-list", searchable: true, options: [{ value: "paris", label: "Paris" }] },
      { type: "field", inputType: "selectapi", name: "disabledClassic", label: "Liste inactive", disabled: true, options: option },
      { type: "field", inputType: "selectapi", name: "disabledTags", label: "Etiquettes inactives", appearance: "tags", disabled: true, options: option },
      { type: "field", inputType: "radio", name: "choices", label: "Choix", repeatable: true, minItems: 1, options: [{ value: "one", label: "Un" }] },
      { type: "row", class: "jdf-row-line border", fields: [
        { type: "field", inputType: "text", name: "lineText", label: "Texte" },
        { type: "field", inputType: "selectapi", name: "lineTags", label: "Etiquettes", appearance: "tags", options: option },
        { type: "field", inputType: "selectapi", name: "lineApi", label: "Liste", options: option },
        { type: "field", inputType: "text", name: "lineRepeat", label: "Répété", repeatable: true, minItems: 1 }
      ]}
    ]
  });
</script>`;
}

function assertFocus(theme, name, styles, { outline, line }) {
  const state = styles[theme][name];
  assert.equal(state.active.owner.outlineWidth, outline, `${theme} ${name} outline`);
  if (line) {
    assert.equal(state.idle.owner.bottom, "1px", `${theme} ${name} idle width`);
    assert.equal(state.active.owner.bottom, "1px", `${theme} ${name} focus width`);
    assert.notEqual(state.active.owner.bottomColor, state.idle.owner.bottomColor, `${theme} ${name} color`);
  }
  if (state.active.inner) assert.equal(state.active.inner.outlineWidth, "0px", `${theme} ${name} inner outline`);
}

test("theme matrix keeps one focus owner and shared control states", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-theme-matrix-"));
  const fixture = resolve(directory, "matrix.html");
  await writeFile(fixture, page());
  try {
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(fixture).href);
      await tab.colorScheme("light");
      const styles = await tab.evaluate(sample);
      for (const theme of ["default", "underline"]) {
        assert.equal(styles[theme].smallVar, "2rem", theme);
        assert.equal(styles[theme].largeVar, "3.25rem", theme);
        assert.ok(parseFloat(styles[theme].smallHeight) < parseFloat(styles[theme].textHeight), theme);
        assert.ok(parseFloat(styles[theme].largeHeight) > parseFloat(styles[theme].textHeight), theme);
        assert.equal(styles[theme].disabledClassic.opacity, "0.5", theme);
        assert.equal(styles[theme].disabledClassic.cursor, "not-allowed", theme);
        assert.equal(styles[theme].disabledClassic.disabled, true, theme);
        assert.equal(styles[theme].disabledTags.opacity, "0.5", theme);
        assert.equal(styles[theme].disabledTags.cursor, "not-allowed", theme);
        assert.equal(styles[theme].disabledTags.disabled, true, theme);
        assert.ok(parseFloat(styles[theme].panelHeight) < parseFloat(styles[theme].textHeight), theme);
        assert.ok(parseFloat(styles[theme].panelHeight) <= 36, `${theme} ${styles[theme].panelHeight}`);
      }
      assertFocus("default", "text", styles, { outline: "2px" });
      assertFocus("default", "classic", styles, { outline: "2px" });
      assertFocus("default", "tags", styles, { outline: "2px" });
      assertFocus("default", "repeatTags", styles, { outline: "2px" });
      assert.equal(styles.default.repeatSearch.active.owner.outlineWidth, "0px");
      assertFocus("default", "password", styles, { outline: "2px" });
      assertFocus("default", "passwordToggle", styles, { outline: "2px" });
      assertFocus("default", "address", styles, { outline: "2px" });
      assertFocus("default", "dual", styles, { outline: "2px" });
      assertFocus("underline", "text", styles, { outline: "0px", line: true });
      assertFocus("underline", "classic", styles, { outline: "0px", line: true });
      assertFocus("underline", "tags", styles, { outline: "0px", line: true });
      assertFocus("underline", "repeatTags", styles, { outline: "0px", line: true });
      assert.equal(styles.underline.repeatSearch.active.owner.outlineWidth, "0px");
      assert.equal(styles.underline.repeatTags.active.inner.bottom, "0px");
      assertFocus("underline", "password", styles, { outline: "0px", line: true });
      assert.equal(styles.underline.password.active.inner.bottom, "0px");
      assertFocus("underline", "passwordToggle", styles, { outline: "0px", line: true });
      assertFocus("underline", "address", styles, { outline: "0px", line: true });
      assertFocus("underline", "dual", styles, { outline: "0px", line: true });
      assert.equal(styles.underline.row.bottom, "1px");
      assert.equal(styles.underline.row.top, "0px");
      for (const key of ["lineText", "lineTags", "lineButton", "lineFrame"]) {
        assert.equal(styles.underline[key].bottom, "0px", key);
        assert.equal(styles.underline[key].top, "0px", key);
      }
      assert.equal(styles.default.radio.top, "1px");
      assert.equal(styles.default.radio.radius, "4px");
      assert.equal(styles.underline.radio.top, "0px");
      assert.equal(styles.underline.radio.right, "0px");
      assert.equal(styles.underline.radio.left, "0px");
      assert.equal(styles.underline.radio.bottom, "1px");
      assert.equal(styles.underline.radio.radius, "0px");
      assert.equal(styles.validation.classicInvalid, "true");
      assert.ok(styles.validation.classicDescribed);
      assert.equal(styles.validation.tagsInvalid, "true");
      assert.ok(styles.validation.tagsDescribed);
      assert.equal(styles.validation.classicMark, false);
      assert.equal(styles.validation.tagsMark, false);
      assert.equal(styles.validation.textMark, true);
      assert.equal(styles.validation.clearedClassic, null);
      assert.equal(styles.validation.clearedClassicDescribed, null);
      assert.equal(styles.validation.clearedTags, null);
      assert.equal(styles.validation.clearedTagsDescribed, null);
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
