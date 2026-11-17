import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

async function snapshot(directory, files = []) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".DS_Store") continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await snapshot(path, files);
    else {
      const info = await stat(path);
      files.push(`${path}\0${info.size}\0${info.mtimeMs}`);
    }
  }
  return files;
}

test("typecheck covers the workspaces without writing files", async () => {
  const before = (await snapshot(root)).sort();
  const result = await new Promise((resolveRun) => {
    const child = spawn(process.execPath, [
      resolve(root, "node_modules/typescript/lib/tsc.js"),
      "-p",
      "tsconfig.typecheck.json",
      "--noEmit"
    ], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("exit", (code) => resolveRun({ code, stderr }));
  });
  assert.equal(result.code, 0, result.stderr);
  const after = (await snapshot(root)).sort();
  assert.deepEqual(after, before);
});
