import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "packages/core/src/base.css")).href}">
<div id="app"></div>
<pre id="out"></pre>
<script type="module">
import { destroyForm, renderForm, validateForm } from "${sourceUrl}";

try {
  const form = renderForm(document.querySelector("#app"), {
    fields: [
      { type: "field", inputType: "text", name: "code", label: "Code travail", tooltip: "Majuscules uniquement", tooltipColor: "#0969da", required: true },
      { type: "field", inputType: "checkbox", name: "ok", label: "Accord", tooltip: "Requis" }
    ]
  });
  const codeTrigger = form.querySelector('[data-field="code"] .jdf-tooltip-trigger');
  const codeInput = form.querySelector('[name="code"]');
  const codeTip = form.querySelector('[data-field="code"] .jdf-tooltip');
  const ok = form.querySelector('[name="ok"]');
  const okTrigger = form.querySelector('[data-field="ok"] .jdf-tooltip-trigger');
  const activate = (button) => {
    button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    button.click();
  };
  activate(codeTrigger);
  const opened = codeTrigger.getAttribute("aria-expanded") === "true";
  const described = codeTrigger.getAttribute("aria-describedby") === codeTip.id;
  const inputFocused = document.activeElement === codeInput;
  activate(codeTrigger);
  const toggledOff = codeTrigger.getAttribute("aria-expanded") === "false";
  activate(codeTrigger);
  activate(okTrigger);
  const codeClosed = codeTrigger.getAttribute("aria-expanded") === "false";
  const okOpened = okTrigger.getAttribute("aria-expanded") === "true";
  const okChecked = ok.checked;
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  const dismissed = okTrigger.getAttribute("aria-expanded") === "false";
  activate(okTrigger);
  okTrigger.focus();
  form.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const escaped = okTrigger.getAttribute("aria-expanded") === "false";
  validateForm(form);
  const banner = form.querySelector("[data-form-errors]")?.textContent.replace(/\\s+/g, " ").trim() ?? "";
  const color = getComputedStyle(codeTrigger).color;
  const bubble = getComputedStyle(codeTip).backgroundColor;
  const bubbleText = getComputedStyle(codeTip).color;
  const openDelay = getComputedStyle(form).getPropertyValue("--jdf-tooltip-delay").trim();
  destroyForm(form);
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  document.querySelector("#out").textContent = JSON.stringify({
    opened,
    described,
    inputFocused,
    toggledOff,
    codeClosed,
    okOpened,
    okChecked,
    dismissed,
    escaped,
    banner,
    color,
    bubble,
    bubbleText,
    openDelay,
    style: codeTrigger.closest(".jdf-labelled").getAttribute("style"),
    connected: form.isConnected
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error), stack: error.stack });
}
</script>`;
}

test("tooltip opens from the label icon without activating the field", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-tooltip-"));
  const file = resolve(directory, "tooltip.html");
  await writeFile(file, page(pathToFileURL(resolve(root, "packages/core/dist/index.js")).href));
  try {
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.stack || result.error);
    assert.equal(result.opened, true);
    assert.equal(result.described, true);
    assert.equal(result.inputFocused, false);
    assert.equal(result.toggledOff, true);
    assert.equal(result.codeClosed, true);
    assert.equal(result.okOpened, true);
    assert.equal(result.okChecked, false);
    assert.equal(result.dismissed, true);
    assert.equal(result.escaped, true);
    assert.match(result.banner, /Code travail/);
    assert.doesNotMatch(result.banner, /Majuscules uniquement/);
    assert.equal(result.style, "--jdf-tooltip-color: #0969da; --jdf-tooltip-text: #ffffff");
    assert.equal(result.color, "rgb(9, 105, 218)");
    assert.equal(result.bubble, "rgb(9, 105, 218)");
    assert.equal(result.bubbleText, "rgb(255, 255, 255)");
    assert.equal(result.openDelay, "100ms");
    assert.equal(result.connected, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
