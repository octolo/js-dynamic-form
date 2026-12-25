import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, runBrowser } from "./chrome.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("calendar and timezone fields keep ISO and IANA values", async (t) => {
  const executable = await browserPath();
  if (!executable) {
    t.skip("no Chrome, Chromium or Edge available");
    return;
  }
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-calendar-"));
  const file = resolve(directory, "calendar.html");
  const source = pathToFileURL(resolve(root, "packages/core/dist/index.js")).href;
  try {
    await writeFile(file, `<!doctype html><div id="app"></div><pre id="out"></pre>
<script type="module">
import { renderForm, readForm } from "${source}";
try {
  const form = renderForm(document.querySelector("#app"), { fields: [
    { type: "field", inputType: "calendar", name: "visit", label: "Visite", value: "2026-11-09", locale: "fr-FR" },
    { type: "field", inputType: "timezone", name: "zone", label: "Fuseau", value: "Europe/Paris", locale: "fr-FR" }
  ] });
  const calendarToggle = form.querySelector("[data-calendar-toggle]");
  if (!calendarToggle) throw new Error(form.innerHTML);
  calendarToggle.click();
  const day = document.querySelector('[data-calendar-day="2026-11-12"]');
  if (!day) throw new Error(document.body.innerHTML);
  day.click();
  const timezoneToggle = form.querySelector("[data-timezone-toggle]");
  timezoneToggle.click();
  const search = document.querySelector("[data-timezone-search]");
  search.value = "Tokyo";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  document.querySelector('[data-zone="Asia/Tokyo"]').dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  document.querySelector("#out").textContent = JSON.stringify({
    values: readForm(form),
    calendarLabel: calendarToggle.textContent,
    timezoneLabel: timezoneToggle.textContent,
    zone: form.querySelector('[name="zone"]').value
  });
} catch (error) {
  document.querySelector("#out").textContent = JSON.stringify({ error: String(error) });
}
</script>`);
    const stdout = await runBrowser(executable, pathToFileURL(file).href);
    const match = stdout.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    assert.ok(match, stdout);
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined);
    assert.equal(result.values.visit, "2026-11-12");
    assert.equal(result.values.zone, "Asia/Tokyo");
    assert.match(result.calendarLabel, /12/);
    assert.equal(result.zone, "Asia/Tokyo");
    assert.match(result.timezoneLabel, /Asia\/Tokyo/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
