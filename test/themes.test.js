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

const sample = `(async () => {
  const view = document.defaultView;
  function read(theme) {
    const form = document.querySelector("[data-preview] form") || document.querySelector('form[name="contact"]') || document.querySelector("form");
    const text = form.querySelector('input[type="text"], input[type="search"]:not([data-select-api-search]), input[type="password"], textarea');
    const frame = form.querySelector(".jdf-control-frame");
    const choice = form.querySelector(".jdf-select-api-button");
    const surface = frame || text || choice;
    surface.closest("[data-field]")?.classList.add("border");
    const row = form.querySelector("[data-row]");
    const block = form.querySelector("[data-block]");
    const fieldset = form.querySelector("fieldset");
    const repeater = form.querySelector("[data-repeater]");
    const disabled = form.querySelector("[data-repeater-add]:disabled, [data-repeater-remove]:disabled");
    (text || choice || surface).focus();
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
  const normal = read("default");
  const form = document.querySelector("[data-preview] form") || document.querySelector('form[name="contact"]') || document.querySelector("form");
  form.style.setProperty("--jdf-custom-radius", "0");
  return { default: normal, square: read("square") };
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
  assert.equal(styles.square.radius, "0px", name);
  assert.equal(styles.square.top, styles.default.top, name);
  assert.notEqual(styles.default.focusOutline, "0px", name);
  assert.equal(styles.square.focusOutline, styles.default.focusOutline, name);
  if (styles.default.row) {
    assert.ok(["flex", "grid"].includes(styles.default.row), name);
    assert.ok(["flex", "grid"].includes(styles.square.row), name);
  }
  if (styles.default.block) {
    assert.equal(styles.default.block, "flex", name);
    assert.equal(styles.square.block, "flex", name);
  }
  if (styles.default.fieldsetRadius) {
    assert.equal(styles.default.fieldsetRadius, "4px", name);
    assert.equal(styles.square.fieldsetRadius, "0px", name);
  }
  if (styles.default.repeater) {
    assert.notEqual(styles.default.repeater, "none", name);
    assert.notEqual(styles.square.repeater, "none", name);
  }
  if (styles.default.disabledOpacity) {
    assert.equal(styles.default.disabledOpacity, "0.5", name);
    assert.equal(styles.square.disabledOpacity, "0.5", name);
    assert.equal(styles.default.disabledCursor, "not-allowed", name);
  }
  if (styles.default.frameBorder) {
    assert.equal(styles.default.frameBorder, "1px", name);
    assert.equal(styles.default.frameInputBorder, "0px", name);
    assert.equal(styles.square.frameBorder, "1px", name);
    assert.equal(styles.square.frameInputBorder, "0px", name);
  }
  if (name === "password") assert.equal(styles.square.frameBorder, "1px", name);
  if (styles.default.errorColor) {
    assert.equal(styles.default.errorColor, "rgb(122, 31, 31)", name);
    assert.equal(styles.square.errorColor, "rgb(122, 31, 31)", name);
    assert.equal(styles.default.invalidColor, "rgb(122, 31, 31)", name);
    assert.equal(styles.square.invalidColor, "rgb(122, 31, 31)", name);
  }
}

test("custom radius changes corners without changing the default theme", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-theme-"));
  const fixture = resolve(directory, "structures.html");
  await writeFile(fixture, structuresPage());
  const demo = resolve(root, "packages/builder/presets/index.html");
  const pages = [
    ["all-inputs", `${demo}#form/allInputs`],
    ["selectapi", `${demo}#input/selectapi`],
    ["address", `${demo}#input/address`],
    ["password", `${demo}#input/password`],
    ["email", `${demo}#form/email`],
    ["vanilla", resolve(root, "examples/vanilla/index.html")],
    ["web-component", resolve(root, "examples/web-component/index.html")],
    ["structures", fixture]
  ];
  try {
    await withBrowser(executable, async (browser) => {
      for (const [name, page] of pages) {
        const tab = await browser.open(
          page.includes("#")
            ? `${pathToFileURL(page.slice(0, page.indexOf("#"))).href}${page.slice(page.indexOf("#"))}`
            : pathToFileURL(page).href
        );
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
    const focused = view.getComputedStyle(text.closest(".jdf-control-frame") || text);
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
  return { defaultTheme: read() };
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

test("radius option applies to fields of all sizes and complex controls", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-radius-"));
  const file = resolve(directory, "radius.html");
  try {
    await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${defaultCss}">
<div id="default"></div><div id="custom"></div><div id="square"></div>
<script src="${coreScript}"></script>
<script>
const fields = [
  { type: "field", inputType: "text", name: "normal" },
  { type: "field", inputType: "text", name: "small", class: "small" },
  { type: "field", inputType: "text", name: "large", class: "large" },
  { type: "field", inputType: "password", name: "password", revealable: true },
  { type: "fieldset", legend: "Group", fields: [{ type: "field", inputType: "text", name: "nested" }] }
];
for (const [id, radius] of [["default", undefined], ["custom", "7px"], ["square", "0"]]) {
  JSDynamicForm.renderForm(document.querySelector("#" + id), { fields }, radius === undefined ? {} : { radius });
}
</script>`);
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      const radii = await tab.evaluate(`(() => {
        const get = (id) => {
          const form = document.querySelector("#" + id + " form");
          const radius = (el) => getComputedStyle(el).borderTopLeftRadius;
          return {
            normal: radius(form.querySelector('[name="normal"]')),
            small: radius(form.querySelector('[name="small"]')),
            large: radius(form.querySelector('[name="large"]')),
            password: radius(form.querySelector('[data-field="password"] .jdf-control-frame')),
            fieldset: radius(form.querySelector("fieldset")),
            error: radius(form.querySelector(".jdf-form-errors"))
          };
        };
        return { default: get("default"), custom: get("custom"), square: get("square") };
      })()`);
      assert.equal(radii.default.normal, "4px");
      assert.equal(radii.default.small, "2.4px");
      assert.equal(radii.default.large, "5.6px");
      assert.deepEqual(Object.values(radii.custom), Array(6).fill("7px"));
      assert.deepEqual(Object.values(radii.square), Array(6).fill("0px"));
      const invalid = await tab.evaluate(`(() => {
        const host = document.querySelector("#custom");
        const previous = host.querySelector("form");
        try {
          JSDynamicForm.renderForm(host, {}, { radius: "-1px" });
          return { threw: false, preserved: host.querySelector("form") === previous };
        } catch (error) {
          return { threw: error instanceof TypeError, preserved: host.querySelector("form") === previous };
        }
      })()`);
      assert.deepEqual(invalid, { threw: true, preserved: true });
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("services and repeatable actions share hover colors", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-service-hover-"));
  const file = resolve(directory, "hover.html");
  try {
    await withBrowser(executable, async (browser) => {
      for (const theme of ["default", "glass"]) {
        const themeCss = pathToFileURL(resolve(root, `packages/core/src/themes/${theme}.css`)).href;
        await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${themeCss}">
<div id="parking" style="height: 30px"></div><div id="app"></div>
<script src="${coreScript}"></script><script>
const services = [
  { type: "checkbox", name: "left", title: "Left", position: "left" },
  { type: "checkbox", name: "right", title: "Right", position: "right" }
];
const options = [{ value: "a", label: "A" }];
const repeat = { type: "field", repeatable: true, minItems: 1, services, orderPosition: "left", removePosition: "right" };
const form = JSDynamicForm.renderForm(document.querySelector("#app"), { fields: [
  { ...repeat, inputType: "text", name: "text" },
  { ...repeat, inputType: "select", name: "multi", multiple: true, options },
  { ...repeat, inputType: "select", name: "dual", multiple: true, appearance: "dual-list", options },
  { type: "field", inputType: "trigger", name: "trigger", services },
  { type: "field", inputType: "text", name: "disabled", disabled: true, services },
  { type: "field", inputType: "text", name: "minimum", repeatable: true, minItems: 1 },
  { type: "repeater", name: "group", minItems: 1, form: {
    fields: [{ type: "field", inputType: "text", name: "groupText" }]
  }}
] }, { theme: "${theme}" });
for (const name of ["text", "multi", "dual"]) {
  form.querySelector('[data-repeatable-field="' + name + '"] [data-repeatable-field-add]').click();
}
form.querySelector('[data-repeater="group"] [data-repeater-add]').click();
form.style.setProperty("--jdf-hover", "rgb(12, 34, 56)");
form.style.setProperty("--jdf-hover-text", "rgb(230, 220, 210)");
form.style.setProperty("--jdf-focus-color", "rgb(110, 120, 130)");
</script>`);
        const tab = await browser.open(pathToFileURL(file).href);
        const snapshot = (selector) => tab.evaluate(`(() => {
          const element = document.querySelector(${JSON.stringify(selector)});
          if (!element) throw new Error("Missing test target: " + ${JSON.stringify(selector)});
          const style = getComputedStyle(element);
          return {
            background: style.backgroundColor,
            color: style.color,
            shadow: style.boxShadow,
            hovered: element.matches(":hover"),
            checked: element.querySelector("input")?.checked
          };
        })()`);
        const targets = [
          ...["text", "multi", "dual"].flatMap((name) => {
            const item = `[data-repeatable-field="${name}"] [data-repeatable-field-item]`;
            return [
              [`${name} left service`, `${item} .jdf-field-service:has([data-field-service="left"])`],
              [`${name} right service`, `${item} .jdf-field-service:has([data-field-service="right"])`],
              [`${name} order`, `${item} [data-repeatable-field-down]`],
              [`${name} remove`, `${item} [data-repeatable-field-remove]`]
            ];
          }),
          ["trigger service", '[data-field="trigger"] .jdf-field-service:has([data-field-service="right"])'],
          ["group order", '[data-repeater="group"] [data-repeater-item] [data-repeater-down]'],
          ["group remove", '[data-repeater="group"] [data-repeater-item] [data-repeater-remove]']
        ];
        for (const [name, selector] of targets) {
          await tab.hover("#parking");
          const idle = await snapshot(selector);
          await tab.hover(selector);
          const hover = await snapshot(selector);
          assert.equal(hover.hovered, true, `${theme} ${name} receives pointer`);
          assert.notEqual(idle.background, hover.background, `${theme} ${name} background changes`);
          assert.equal(hover.background, "rgb(12, 34, 56)", `${theme} ${name} background`);
          assert.equal(hover.color, "rgb(230, 220, 210)", `${theme} ${name} color`);
        }
        for (const selector of [
          '[data-field="disabled"] .jdf-field-service:has([data-field-service="left"])',
          '[data-repeatable-field="minimum"] [data-repeatable-field-remove]'
        ]) {
          await tab.hover("#parking");
          const idle = await snapshot(selector);
          await tab.hover(selector);
          const hover = await snapshot(selector);
          assert.equal(hover.hovered, true, `${theme} disabled target receives pointer`);
          assert.equal(hover.background, idle.background, `${theme} disabled background`);
          assert.equal(hover.color, idle.color, `${theme} disabled color`);
        }
        const checkedService = '[data-repeatable-field="text"] .jdf-field-service:has([data-field-service="left"])';
        await tab.hover("#parking");
        await tab.evaluate(`(() => {
          const input = document.querySelector(${JSON.stringify(checkedService)}).querySelector("input");
          input.checked = true;
          input.focus({ focusVisible: true });
        })()`);
        const checked = await snapshot(checkedService);
        await tab.hover(checkedService);
        const focusedHover = await snapshot(checkedService);
        await tab.hover("#parking");
        const restored = await snapshot(checkedService);
        assert.equal(checked.color, "rgb(110, 120, 130)", `${theme} checked color`);
        assert.notEqual(checked.shadow, "none", `${theme} focus indicator`);
        assert.equal(focusedHover.background, "rgb(12, 34, 56)", `${theme} checked hover`);
        assert.equal(focusedHover.shadow, checked.shadow, `${theme} focus retained`);
        assert.equal(restored.checked, true, `${theme} checked state retained`);
        assert.equal(restored.color, checked.color, `${theme} checked color restored`);
        await tab.evaluate(`(() => {
          const form = document.querySelector("#app form");
          form.style.removeProperty("--jdf-hover");
          form.style.removeProperty("--jdf-hover-text");
        })()`);
        await tab.hover(checkedService);
        const themeService = await snapshot(checkedService);
        await tab.hover('[data-repeatable-field="text"] [data-repeatable-field-remove]');
        const themeAction = await snapshot('[data-repeatable-field="text"] [data-repeatable-field-remove]');
        assert.notEqual(themeService.background, "rgba(0, 0, 0, 0)", `${theme} default hover visible`);
        assert.equal(themeService.background, themeAction.background, `${theme} default hover shared`);
        assert.equal(themeService.color, themeAction.color, `${theme} default hover text shared`);
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("address attribution and service actions remain accessible and separate", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-address-actions-"));
  const file = resolve(directory, "address.html");
  try {
    await withBrowser(executable, async (browser) => {
      for (const theme of ["default", "glass"]) {
        const themeCss = pathToFileURL(resolve(root, `packages/core/src/themes/${theme}.css`)).href;
        await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}"><link rel="stylesheet" href="${themeCss}">
<div id="parking" style="height: 30px"></div><div id="app"></div>
<script src="${coreScript}"></script><script>
const address = { type: "field", inputType: "address", label: "Adresse",
  url: "https://example.test/search", attributionLabel: "Source cartographique",
  attributionUrl: "https://example.test/copyright", tooltip: "Aide", clearable: true, value: { text: "Paris" } };
JSDynamicForm.renderForm(document.querySelector("#app"), { fields: [
  { ...address, name: "address", services: [{ type: "checkbox", name: "flag", title: "Flag" }] },
  { ...address, name: "hidden", hideLabel: true },
  { ...address, name: "unlinked", attributionUrl: "" },
  { ...address, name: "repeat", repeatable: true }
] }, { theme: "${theme}" });
</script>`);
        const tab = await browser.open(pathToFileURL(file).href);
        const result = await tab.evaluate(`(() => {
          const field = document.querySelector('[data-field="address"]');
          const link = field.querySelector(".jdf-attribution-trigger");
          const search = field.querySelector("[data-address-search]");
          const clear = field.querySelector("[data-field-clear]");
          const toggle = field.querySelector("[data-address-toggle]");
          const rect = element => {
            const box = element.getBoundingClientRect();
            return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
          };
          const tip = document.getElementById(link.getAttribute("aria-describedby"));
          const caret = toggle.querySelector(".jdf-address-caret");
          const collapsedCaret = rect(caret);
          const collapsedToggle = rect(toggle);
          toggle.click();
          const groups = [...field.querySelectorAll(".jdf-address-group")].map(group => {
            const heading = group.querySelector(".jdf-address-group-title, summary");
            const text = document.createRange();
            text.selectNodeContents(heading.querySelector("span") || heading);
            const collapsed = group instanceof HTMLDetailsElement ? !group.open : null;
            if (group instanceof HTMLDetailsElement) heading.click();
            return {
              title: heading.textContent, topBorder: getComputedStyle(group).borderTopWidth,
              bottomBorder: getComputedStyle(heading).borderBottomWidth,
              belowText: heading.getBoundingClientRect().bottom > text.getBoundingClientRect().bottom,
              collapsed, expanded: group instanceof HTMLDetailsElement ? group.open : null,
              partsBelow: group.querySelector(".jdf-address-parts").getBoundingClientRect().top >= heading.getBoundingClientRect().bottom
            };
          });
          const unlinked = document.querySelector('[data-field="unlinked"] .jdf-attribution-trigger');
          unlinked.click();
          return {
            link: link.href, name: link.getAttribute("aria-label"), tooltip: tip.textContent,
            symbol: link.textContent, symbolBorder: getComputedStyle(link).borderTopWidth,
            infoBorder: getComputedStyle(field.querySelector(".jdf-tooltip-trigger")).borderTopWidth,
            unlinked: { symbol: unlinked.textContent, border: getComputedStyle(unlinked).borderTopWidth, tip: unlinked.dataset.jdfTooltip },
            groups,
            inLabel: field.querySelector(".jdf-field-label").contains(link),
            hiddenVisible: Boolean(document.querySelector('[data-field="hidden"] .jdf-attribution-trigger')),
            repeatInLegend: Boolean(document.querySelector('[data-repeatable-field="repeat"] > legend .jdf-attribution-trigger')),
            search: rect(search), clear: rect(clear), toggle: rect(toggle),
            collapsedCaret, collapsedToggle, expandedCaret: rect(caret), expanded: toggle.getAttribute("aria-expanded"),
            sameZone: clear.parentElement === toggle.parentElement,
            frame: getComputedStyle(search.closest(".jdf-control-frame")).borderTopLeftRadius,
            infoTip: field.querySelector(".jdf-tooltip-trigger").dataset.jdfTooltip
          };
        })()`);
        assert.equal(result.link, "https://example.test/copyright");
        assert.equal(result.name, "Source cartographique");
        assert.equal(result.tooltip, "Source cartographique");
        assert.equal(result.symbol, "©");
        assert.equal(result.symbolBorder, "0px");
        assert.equal(result.infoBorder, "1px");
        assert.deepEqual(result.unlinked, { symbol: "©", border: "0px", tip: "Source cartographique" });
        assert.deepEqual(result.groups.map(group => group.title), ["Essentiels", "Optionnels", "Coordonnées"]);
        for (const [index, group] of result.groups.entries()) {
          assert.equal(group.topBorder, "0px", `${theme} ${group.title} has no top border`);
          assert.equal(group.bottomBorder, "1px", `${theme} ${group.title} has a bottom border`);
          assert.equal(group.belowText, true, `${theme} ${group.title} border follows its text`);
          assert.equal(group.partsBelow, true, `${theme} ${group.title} parts follow the heading`);
          if (index > 0) {
            assert.equal(group.collapsed, true);
            assert.equal(group.expanded, true);
          }
        }
        assert.equal(result.infoTip, "Aide");
        assert.equal(result.inLabel, true);
        assert.equal(result.hiddenVisible, true);
        assert.equal(result.repeatInLegend, true);
        assert.equal(result.sameZone, true);
        assert.ok(result.search.right <= result.toggle.left + 1, `${theme} search and toggle do not overlap`);
        assert.ok(result.toggle.right <= result.clear.left + 1, `${theme} toggle and clear do not overlap`);
        assert.equal(result.expanded, "true");
        for (const [state, caret, toggle] of [["collapsed", result.collapsedCaret, result.collapsedToggle], ["expanded", result.expandedCaret, result.toggle]]) {
          assert.ok(Math.abs(caret.left + caret.right - toggle.left - toggle.right) < 1, `${theme} ${state} caret centered horizontally`);
          assert.ok(Math.abs(caret.top + caret.bottom - toggle.top - toggle.bottom) < 1, `${theme} ${state} caret centered vertically`);
        }
        assert.notEqual(result.frame, "0px", `${theme} frame keeps its radius`);
        await tab.hover('[data-field="address"] .jdf-attribution-trigger');
        const visibility = await tab.evaluate(`new Promise(resolve => setTimeout(() => {
          const link = document.querySelector('[data-field="address"] .jdf-attribution-trigger');
          const tip = document.getElementById(link.getAttribute("aria-describedby"));
          const info = document.querySelector('[data-field="address"] .jdf-tooltip-trigger');
          const infoTip = info && document.getElementById(info.getAttribute("aria-describedby"));
          resolve({ attribution: tip && !tip.hidden ? "visible" : "hidden", info: infoTip && !infoTip.hidden ? "visible" : "hidden" });
        }, 150))`);
        assert.deepEqual(visibility, { attribution: "visible", info: "hidden" }, theme);
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("widget surfaces follow border and radius settings", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-widget-border-"));
  const file = resolve(directory, "widgets.html");
  try {
    await withBrowser(executable, async (browser) => {
      for (const theme of ["default", "glass"]) {
        const themeCss = pathToFileURL(resolve(root, `packages/core/src/themes/${theme}.css`)).href;
        await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${themeCss}">
<div id="app"></div><script src="${coreScript}"></script><script>
const options = [{ value: "a", label: "A" }];
const services = [{ type: "checkbox", name: "flag", title: "Flag" }];
JSDynamicForm.renderForm(document.querySelector("#app"), { fields: [
  { type: "field", inputType: "text", name: "text", label: "Text" },
  { type: "field", inputType: "select", name: "multi", label: "Multi", multiple: true, options },
  { type: "field", inputType: "select", name: "servedMulti", label: "Multi", multiple: true, options, services },
  { type: "field", inputType: "select", name: "dual", label: "Dual", multiple: true, appearance: "dual-list", options, class: "small" },
  { type: "field", inputType: "select", name: "repeatDual", label: "Dual", multiple: true, appearance: "dual-list", options, services, repeatable: true, class: "large" },
  { type: "field", inputType: "file", name: "file", label: "File", appearance: "dropzone" },
  { type: "field", inputType: "file", name: "repeatFile", label: "File", appearance: "dropzone", repeatable: true },
  { type: "field", inputType: "trigger", name: "trigger", label: "Trigger" },
  { type: "field", inputType: "trigger", name: "repeatTrigger", label: "Trigger", repeatable: true },
  { type: "field", inputType: "selectapi", name: "tags", label: "Tags", appearance: "tags", options },
  { type: "field", inputType: "radio", name: "radio", label: "Radio", repeatable: true, options }
] }, { radius: "7px", theme: "${theme}" });
</script>`);
        const tab = await browser.open(pathToFileURL(file).href);
        const styles = await tab.evaluate(`(() => {
          const form = document.querySelector("#app form");
          const surfaces = {
            text: '[data-field="text"] input',
            multi: '[data-field="multi"] select[multiple]',
            servedMulti: '[data-field="servedMulti"] .jdf-multiselect',
            dual: '[data-field="dual"] .jdf-dual',
            repeatDual: '[data-repeatable-field="repeatDual"] .jdf-dual',
            file: '[data-field="file"] .jdf-dropzone',
            repeatFile: '[data-repeatable-field="repeatFile"] .jdf-dropzone',
            trigger: '[data-field="trigger"] .jdf-trigger-frame',
            repeatTrigger: '[data-repeatable-field="repeatTrigger"] .jdf-trigger-frame',
            tags: '[data-field="tags"] .jdf-tags-control',
            radio: '[data-repeatable-field="radio"] .jdf-repeatable-field-item'
          };
          const snapshot = () => Object.fromEntries(Object.entries(surfaces).map(([name, selector]) => {
            const style = getComputedStyle(form.querySelector(selector));
            return [name, {
              borders: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
              radii: [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius]
            }];
          }));
          const initial = snapshot();
          const fields = form.querySelectorAll(":scope > [data-field], :scope > [data-repeatable-field]");
          fields.forEach(field => field.classList.add("border"));
          const fieldBorder = snapshot();
          fields.forEach(field => field.classList.remove("border"));
          form.classList.add("border");
          form.style.setProperty("--jdf-custom-radius", "0");
          const formBorderSquare = snapshot();
          form.classList.remove("border");
          const restored = snapshot();
          const inner = getComputedStyle(form.querySelector('[data-field="dual"] .jdf-dual-control')).borderTopWidth;
          return { initial, fieldBorder, formBorderSquare, restored, inner };
        })()`);
        for (const [name, initial] of Object.entries(styles.initial)) {
          assert.deepEqual(initial.borders, Array(4).fill("0px"), `${theme} ${name} default`);
          assert.deepEqual(initial.radii, Array(4).fill("7px"), `${theme} ${name} radius`);
          assert.deepEqual(styles.fieldBorder[name].borders, Array(4).fill("1px"), `${theme} ${name} field border`);
          assert.deepEqual(styles.formBorderSquare[name].borders, Array(4).fill("1px"), `${theme} ${name} form border`);
          assert.deepEqual(styles.formBorderSquare[name].radii, Array(4).fill("0px"), `${theme} ${name} square`);
          assert.deepEqual(styles.restored[name].borders, initial.borders, `${theme} ${name} restored`);
        }
        assert.equal(styles.inner, "1px", `${theme} internal list border`);
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("repeatable fields preserve label and help presentation", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-label-help-"));
  const file = resolve(directory, "labels.html");
  try {
    await withBrowser(executable, async (browser) => {
      for (const theme of ["default", "glass"]) {
        const themeCss = pathToFileURL(resolve(root, `packages/core/src/themes/${theme}.css`)).href;
        await writeFile(file, `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}"><link rel="stylesheet" href="${themeCss}">
<style>#app { width: 900px }</style><div id="app"></div><script src="${coreScript}"></script>
<script>
const text = { type: "field", inputType: "text", label: "Label", help: "Helpful text" };
const services = [{ type: "checkbox", name: "flag", title: "Flag" }];
JSDynamicForm.renderForm(document.querySelector("#app"), { fields: [
  { ...text, name: "plain" },
  { ...text, name: "repeat", repeatable: true },
  { type: "row", fields: [
    { ...text, name: "rowPlain" },
    { ...text, name: "rowRepeat", repeatable: true }
  ] },
  { ...text, name: "served", services },
  { ...text, name: "servedRepeat", services, repeatable: true },
  { type: "row", fields: [
    { ...text, name: "small", class: "small border", tooltip: "Tooltip" },
    { ...text, name: "smallRepeat", class: "small border", tooltip: "Tooltip", repeatable: true }
  ] },
  { ...text, name: "large", class: "large" },
  { ...text, name: "largeRepeat", class: "large", repeatable: true },
  { type: "row", fields: [
    { ...text, name: "withoutHelp", hideHelp: true },
    { ...text, name: "withoutHelpRepeat", hideHelp: true, repeatable: true }
  ] },
  { type: "row", fields: [
    { ...text, name: "withoutLabel", hideLabel: true },
    { ...text, name: "withoutLabelRepeat", hideLabel: true, repeatable: true }
  ] },
  { type: "row", fields: [
    { ...text, name: "withoutEither", hideLabel: true, hideHelp: true },
    { ...text, name: "withoutEitherRepeat", hideLabel: true, hideHelp: true, repeatable: true }
  ] },
  { type: "row", fields: [
    { ...text, inputType: "selectapi", name: "api", options: [{ value: "a", label: "A" }] },
    { ...text, inputType: "selectapi", name: "apiRepeat", options: [{ value: "a", label: "A" }], repeatable: true }
  ] },
  { type: "row", fields: [
    { ...text, inputType: "select", name: "multi", multiple: true, options: [{ value: "a", label: "A" }] },
    { ...text, inputType: "select", name: "multiRepeat", multiple: true, options: [{ value: "a", label: "A" }], repeatable: true }
  ] },
  { type: "row", fields: [
    { ...text, inputType: "select", name: "dual", multiple: true, appearance: "dual-list", options: [{ value: "a", label: "A" }] },
    { ...text, inputType: "select", name: "dualRepeat", multiple: true, appearance: "dual-list", options: [{ value: "a", label: "A" }], repeatable: true }
  ] },
  { ...text, name: "hiddenLabel", hideLabel: true, repeatable: true },
  { ...text, name: "hiddenHelp", hideHelp: true, repeatable: true }
] }, { theme: "${theme}" });
</script>`);
        const tab = await browser.open(pathToFileURL(file).href);
        const result = await tab.evaluate(`(() => {
          const form = document.querySelector("#app form");
          const controlTop = (name, repeated) => {
            const field = form.querySelector(repeated ? '[data-repeatable-field="' + name + '"]' : '[data-field="' + name + '"]');
            const control = field.querySelector(".jdf-control-frame, .jdf-list-surface, .jdf-dual, .jdf-select-api-button, select[multiple], input:not([type=checkbox], [type=hidden])");
            return control.getBoundingClientRect().top;
          };
          const read = (name, repeated) => {
            const field = form.querySelector(repeated ? '[data-repeatable-field="' + name + '"]' : '[data-field="' + name + '"]');
            const label = field.querySelector(repeated ? ":scope > legend" : ".jdf-combined-label, :scope > label");
            const help = field.querySelector(repeated ? ":scope > small" : "small");
            const range = document.createRange();
            range.selectNodeContents(label.querySelector(".jdf-labelled")?.firstChild ?? label.firstChild);
            const labelBox = range.getBoundingClientRect();
            const helpBox = help.getBoundingClientRect();
            const control = field.querySelector(repeated ? "[data-repeatable-field-item] .jdf-control-frame" : ".jdf-control-frame, input:not([type=checkbox])");
            const controlBox = control.getBoundingClientRect();
            const style = getComputedStyle(help);
            const labelStyle = getComputedStyle(label);
            return {
              gap: Math.round((helpBox.top - labelBox.bottom) * 100) / 100,
              controlGap: Math.round((controlBox.top - helpBox.bottom) * 100) / 100,
              indent: Math.round((helpBox.left - labelBox.left) * 100) / 100,
              fontSize: style.fontSize,
              fontFamily: style.fontFamily,
              color: style.color,
              labelFont: labelStyle.font,
              labelColor: labelStyle.color
            };
          };
          return {
            plain: read("plain", false), repeat: read("repeat", true),
            rowPlain: read("rowPlain", false), rowRepeat: read("rowRepeat", true),
            served: read("served", false), servedRepeat: read("servedRepeat", true),
            small: read("small", false), smallRepeat: read("smallRepeat", true),
            large: read("large", false), largeRepeat: read("largeRepeat", true),
            aligned: [["rowPlain", "rowRepeat"], ["small", "smallRepeat"], ["withoutHelp", "withoutHelpRepeat"],
              ["withoutLabel", "withoutLabelRepeat"], ["withoutEither", "withoutEitherRepeat"],
              ["api", "apiRepeat"], ["multi", "multiRepeat"], ["dual", "dualRepeat"]]
              .map(([normal, repeated]) => Math.abs(controlTop(normal, false) - controlTop(repeated, true))),
            hiddenLabel: Boolean(form.querySelector('[data-repeatable-field="hiddenLabel"] > legend')),
            hiddenHelp: Boolean(form.querySelector('[data-repeatable-field="hiddenHelp"] > small'))
          };
        })()`);
        for (const [normal, repeated] of [["plain", "repeat"], ["rowPlain", "rowRepeat"], ["served", "servedRepeat"], ["small", "smallRepeat"], ["large", "largeRepeat"]]) {
          assert.deepEqual(result[repeated], result[normal], `${theme}: ${normal} vs ${repeated}: ${JSON.stringify(result)}`);
        }
        assert.equal(result.hiddenLabel, false);
        assert.equal(result.hiddenHelp, false);
        assert.ok(result.aligned.every(distance => distance <= 1), `${theme}: ${JSON.stringify(result.aligned)}`);
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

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
    for (const theme of [result.defaultTheme]) {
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
    assert.notEqual(result.defaultTheme.normal.textPadding, "0px");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("native select arrows keep an inset with services, validation and RTL", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-select-arrow-"));
  const file = resolve(directory, "select-arrow.html");
  try {
    await withBrowser(executable, async (browser) => {
      for (const theme of ["default", "glass"]) {
        const themeCss = pathToFileURL(resolve(root, `packages/core/src/themes/${theme}.css`)).href;
        await writeFile(file, `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${baseCss}"><link rel="stylesheet" href="${themeCss}">
<div id="normal"></div><div id="small"></div><div id="large"></div>
<script src="${coreScript}"></script><script>
const options = [{ value: "", label: "Choose" }, { value: "b", label: "B" }];
const select = { type: "field", inputType: "select", label: "Choice", options };
for (const size of ["normal", "small", "large"]) {
  JSDynamicForm.renderForm(document.querySelector("#" + size), { class: size === "normal" ? "" : size, fields: [
    { ...select, name: "plain" },
    { ...select, name: "served", services: [{ type: "checkbox", name: "flag", title: "Flag" }] },
    { ...select, name: "repeat", repeatable: true },
    { ...select, name: "invalid", required: true },
    { ...select, name: "one", size: 1 },
    { ...select, name: "listbox", size: 4 },
    { ...select, name: "multiple", multiple: true },
    { type: "field", inputType: "selectapi", name: "api", label: "API", options }
  ] }, { theme: "${theme}" });
}
</script>`);
        const tab = await browser.open(pathToFileURL(file).href);
        const result = await tab.evaluate(`(() => {
          const read = size => {
            const form = document.querySelector("#" + size + " form");
            JSDynamicForm.validateForm(form, { focus: false });
            const style = element => {
              const css = getComputedStyle(element);
              return { appearance: css.appearance, image: css.backgroundImage, position: css.backgroundPositionX,
                padding: css.paddingInlineEnd, color: css.color };
            };
            const find = name => {
              const element = form.querySelector('[data-field="' + name + '"] select, [data-repeatable-field="' + name + '"] select');
              if (!element) throw new Error("Missing select: " + name);
              return element;
            };
            find("one").size = 1;
            find("listbox").size = 4;
            const plain = find("plain");
            plain.value = "b";
            plain.dispatchEvent(new Event("change", { bubbles: true }));
            const value = JSDynamicForm.readForm(form).plain;
            const ltr = style(plain);
            plain.dir = "rtl";
            const rtl = style(plain);
            return { ltr, rtl, value, served: style(find("served")), repeat: style(find("repeat")),
              invalid: style(find("invalid")), one: style(find("one")), listbox: style(find("listbox")),
              multiple: style(find("multiple")), api: style(form.querySelector(".jdf-select-api-native")),
              invalidFlag: find("invalid").getAttribute("aria-invalid") };
          };
          return Object.fromEntries(["normal", "small", "large"].map(size => [size, read(size)]));
        })()`);
        for (const [size, inset] of [["normal", 12], ["small", 8], ["large", 16]]) {
          const styles = result[size];
          for (const name of ["ltr", "rtl", "served", "repeat", "invalid", "one"]) {
            assert.equal(styles[name].appearance, "none", `${theme} ${size} ${name}`);
            assert.match(styles[name].image, /linear-gradient/, `${theme} ${size} ${name}`);
            assert.equal(styles[name].padding, `${inset + 16}px`, `${theme} ${size} ${name}`);
          }
          assert.match(styles.ltr.position, new RegExp(`calc\\(100% - ${inset}px\\)`), `${theme} ${size} right inset`);
          assert.match(styles.rtl.position, new RegExp(`^${inset}px`), `${theme} ${size} RTL inset`);
          assert.equal(styles.listbox.appearance, "auto");
          assert.equal(styles.multiple.appearance, "auto");
          assert.equal(styles.api.image, "none");
          assert.equal(styles.value, "b");
          assert.equal(styles.invalidFlag, "true");
        }
      }
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("none theme keeps composite surfaces without the default theme chrome", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-none-theme-"));
  const file = resolve(directory, "none.html");
  try {
    await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${defaultCss}">
<div id="app"></div><script src="${coreScript}"></script>
<script>
JSDynamicForm.renderForm(document.querySelector("#app"), { fields: [
  { type: "field", inputType: "text", name: "plain", label: "Plain" },
  { type: "field", inputType: "password", name: "secret", label: "Secret", revealable: true },
  { type: "field", inputType: "text", name: "email", label: "Email", repeatable: true, minItems: 1 },
  { type: "field", inputType: "selectapi", name: "choice", label: "Choice", options: [{ value: "a", label: "A" }] },
  { type: "field", inputType: "text", name: "served", label: "Served", services: [{ type: "checkbox", name: "flag", title: "Flag" }] }
] }, { theme: "none" });
</script>`);
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      await tab.colorScheme("light");
      const styles = await tab.evaluate(`(() => {
        const form = document.querySelector("form");
        const read = (element) => {
          const style = getComputedStyle(element);
          return {
            background: style.backgroundColor,
            border: style.borderTopWidth,
            appearance: style.appearance,
            radius: style.borderRadius,
            padding: style.paddingTop
          };
        };
        return {
          theme: form.dataset.jdfTheme,
          plain: read(form.querySelector('[name="plain"]')),
          password: read(form.querySelector(".jdf-password-control")),
          passwordOverflow: getComputedStyle(form.querySelector(".jdf-password-control")).overflow,
          toggle: read(form.querySelector(".jdf-password-toggle")),
          remove: {
            ...read(form.querySelector("[data-repeatable-field-remove]")),
            left: getComputedStyle(form.querySelector("[data-repeatable-field-remove]")).borderLeftWidth
          },
          add: read(form.querySelector("[data-repeatable-field-add]")),
          api: read(form.querySelector(".jdf-select-api-button")),
          service: {
            ...read(form.querySelector(".jdf-field-service")),
            left: getComputedStyle(form.querySelector(".jdf-field-service")).borderLeftWidth,
            right: getComputedStyle(form.querySelector(".jdf-field-service")).borderRightWidth
          },
          fieldsetPad: form.querySelector("fieldset") ? getComputedStyle(form.querySelector("fieldset")).paddingTop : "0px"
        };
      })()`);
      assert.equal(styles.theme, "none");
      assert.equal(styles.plain.appearance, "auto");
      assert.notEqual(styles.password.background, "rgba(0, 0, 0, 0)");
      assert.notEqual(styles.password.border, "0px");
      assert.equal(styles.password.radius, "0px");
      assert.equal(styles.passwordOverflow, "hidden");
      assert.equal(styles.toggle.appearance, "none");
      assert.equal(styles.remove.border, "0px");
      assert.notEqual(styles.remove.left, "0px");
      assert.equal(styles.add.appearance, "none");
      assert.equal(styles.add.border, "0px");
      assert.notEqual(styles.api.background, "rgba(0, 0, 0, 0)");
      assert.equal(styles.api.appearance, "none");
      assert.notEqual(styles.service.background, "rgba(0, 0, 0, 0)");
      assert.equal(styles.service.border, "0px");
      assert.notEqual(styles.service.left, "0px");
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("none theme follows theme colors", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-none-colors-"));
  const file = resolve(directory, "none-colors.html");
  try {
    await writeFile(file, `<!doctype html>
<link rel="stylesheet" href="${baseCss}">
<link rel="stylesheet" href="${defaultCss}">
<div id="app"></div><script src="${coreScript}"></script>
<script>
JSDynamicForm.renderForm(document.querySelector("#app"), { fields: [
  { type: "field", inputType: "text", name: "plain", label: "Plain" },
  { type: "field", inputType: "password", name: "secret", label: "Secret", revealable: true }
] }, { theme: "none", themeColor: "#1d4ed8", themeTextColor: "#f8fafc" });
</script>`);
    await withBrowser(executable, async (browser) => {
      const tab = await browser.open(pathToFileURL(file).href);
      await tab.colorScheme("light");
      const styles = await tab.evaluate(`(() => {
        const form = document.querySelector("form");
        const frame = form.querySelector(".jdf-password-control");
        const input = form.querySelector('[name="plain"]');
        return {
          theme: form.dataset.jdfTheme,
          formColor: getComputedStyle(form).color,
          frameBackground: getComputedStyle(frame).backgroundColor,
          inputBackground: getComputedStyle(input).backgroundColor,
          inputColor: getComputedStyle(input).color,
          inputAppearance: getComputedStyle(input).appearance,
          radius: getComputedStyle(frame).borderRadius
        };
      })()`);
      assert.equal(styles.theme, "none");
      assert.equal(styles.formColor, "rgb(248, 250, 252)");
      assert.equal(styles.frameBackground, "rgb(29, 78, 216)");
      assert.equal(styles.inputBackground, "rgb(29, 78, 216)");
      assert.equal(styles.inputColor, "rgb(248, 250, 252)");
      assert.equal(styles.inputAppearance, "auto");
      assert.equal(styles.radius, "0px");
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
