import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function page(sourceUrl) {
  return `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "packages/core/src/base.css")).href}">
<link rel="stylesheet" href="${pathToFileURL(resolve(root, "node_modules/@octolo/js-overlay/src/style.css")).href}">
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
  const ok = form.querySelector('[name="ok"]');
  const okTrigger = form.querySelector('[data-field="ok"] .jdf-tooltip-trigger');
  const tipFor = (button) => document.getElementById(button.getAttribute("aria-describedby"));
  const wait = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));
  codeTrigger.focus();
  await wait(150);
  const codeTip = tipFor(codeTrigger);
  const opened = Boolean(codeTip) && !codeTip.hidden;
  const described = Boolean(codeTrigger.getAttribute("aria-describedby"));
  const inputFocused = document.activeElement === codeInput;
  const triggerFocused = document.activeElement === codeTrigger;
  okTrigger.focus();
  await wait(150);
  const okTip = tipFor(okTrigger);
  const okOpened = Boolean(okTip) && !okTip.hidden;
  const okChecked = ok.checked;
  okTrigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
  okTrigger.click();
  const stillUnchecked = !ok.checked;
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  okTrigger.blur();
  await wait(50);
  const dismissed = !tipFor(okTrigger) || tipFor(okTrigger).hidden;
  validateForm(form);
  const banner = form.querySelector("[data-form-errors]")?.textContent.replace(/\\s+/g, " ").trim() ?? "";
  const color = getComputedStyle(codeTrigger).color;
  const bubble = codeTip ? getComputedStyle(codeTip).backgroundColor : "";
  const bubbleText = codeTip ? getComputedStyle(codeTip).color : "";
  const openDelay = getComputedStyle(form).getPropertyValue("--jdf-tooltip-delay").trim();
  destroyForm(form);
  document.querySelector("#out").textContent = JSON.stringify({
    opened,
    described,
    inputFocused,
    triggerFocused,
    okOpened,
    okChecked,
    stillUnchecked,
    dismissed,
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
    assert.equal(result.triggerFocused, true);
    assert.equal(result.okOpened, true);
    assert.equal(result.okChecked, false);
    assert.equal(result.stillUnchecked, true);
    assert.equal(result.dismissed, true);
    assert.match(result.banner, /Code travail/);
    assert.doesNotMatch(result.banner, /Majuscules uniquement/);
    assert.equal(result.style, "--jdf-tooltip-color: #0969da; --jdf-tooltip-text: #ffffff");
    assert.equal(result.color, "rgb(9, 105, 218)");
    assert.equal(result.openDelay, "100ms");
    assert.equal(result.connected, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
