import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { browserPath, withBrowser } from "../test/browser.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const testFiles = (await readdir(resolve(root, "test")))
  .filter(name => name.endsWith(".test.js"))
  .sort()
  .map(name => resolve(root, "test", name));

function runNodeCoverage() {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(process.execPath, [
      "--test",
      "--experimental-test-coverage",
      "--test-coverage-exclude=node_modules/**",
      "--test-coverage-exclude=**/browser/**",
      "--test-coverage-exclude=examples/**",
      "--test-coverage-exclude=coverage/**",
      "--test-coverage-exclude=test/**",
      "--test-coverage-exclude=browser-tests/**",
      ...testFiles
    ], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.on("exit", (code) => {
      if (code === 0) resolveRun(output);
      else rejectRun(new Error(output));
    });
  });
}

function summarizeBrowser(entries) {
  return (entries ?? []).filter(script => /js-dynamic-form/.test(script.url ?? "")).map(script => {
    const ranges = script.functions?.flatMap(fn => fn.ranges ?? []) ?? [];
    const covered = ranges.filter(range => range.count > 0).length;
    return {
      url: script.url,
      ranges: ranges.length,
      covered
    };
  });
}

const nodeOutput = await runNodeCoverage();
const summaryStart = nodeOutput.lastIndexOf("# start of coverage");
if (summaryStart < 0) throw new Error("Node did not produce a coverage report");
const nodeSummary = nodeOutput.slice(summaryStart);
const executable = await browserPath();
let browser = [];
if (executable) {
  const directory = await mkdtemp(resolve(tmpdir(), "jdf-coverage-"));
  const page = resolve(directory, "coverage.html");
  const core = pathToFileURL(resolve(root, "packages/core/browser/js-dynamic-form.js")).href;
  const builder = pathToFileURL(resolve(root, "packages/builder/browser/js-dynamic-form-builder.js")).href;
  await writeFile(page, `<!doctype html><script src="${core}"></script><script src="${builder}"></script>`);
  try {
    await withBrowser(executable, async (client) => {
      const session = await client.open(pathToFileURL(page).href);
      const entries = await session.cover(`(() => {
        const host = document.body;
        const form = JSDynamicForm.renderForm(host, {
          name: "Coverage",
          fields: [
            { type: "field", inputType: "text", name: "name", label: "Nom", required: true },
            { type: "field", inputType: "selectapi", name: "tags", label: "Tags", appearance: "tags", options: [{ value: "a", label: "A", selected: true }] },
            { type: "field", inputType: "checkbox", name: "ok", label: "Ok", repeatable: true }
          ]
        });
        JSDynamicForm.formHTML({ fields: [{ type: "field", inputType: "email", name: "email", label: "E-mail" }] });
        JSDynamicForm.readForm(form);
        JSDynamicForm.validateForm(form, { focus: false });
        JSDynamicForm.setFormErrors(form, { form: "Erreur", fields: { name: "Requis" } });
        JSDynamicForm.clearFormErrors(form);
        JSDynamicForm.destroyForm(form);
        const builderHost = document.createElement("div");
        host.append(builderHost);
        const builder = JSDynamicFormBuilder.createFormBuilder(builderHost, { name: "Demo", fields: [] });
        builder.getConfig();
        builder.destroy();
        return true;
      })()`);
      browser = summarizeBrowser(entries);
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
} else {
  console.warn("Browser coverage unavailable: no Chrome, Chromium or Edge found");
}

await mkdir(resolve(root, "coverage"), { recursive: true });
await writeFile(resolve(root, "coverage/baseline.json"), JSON.stringify({
  node: nodeSummary.trim(),
  browser
}, null, 2));
console.log(`coverage baseline written (${browser.length} browser scripts)`);
