import { existsSync, symlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const ci = Boolean(process.env.CI);

// Firefox fails to load XPCOM when launched from the home directory on macOS.
if (process.platform === "darwin" && !ci && !process.env.PLAYWRIGHT_BROWSERS_PATH) {
  const cache = resolve(homedir(), "Library/Caches/ms-playwright");
  const launchPath = resolve(tmpdir(), "ms-playwright");
  if (existsSync(cache)) {
    if (!existsSync(launchPath)) symlinkSync(cache, launchPath);
    process.env.PLAYWRIGHT_BROWSERS_PATH = launchPath;
  }
}

export default defineConfig({
  testDir: "./test/browser",
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: "list",
  workers: 1,
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } }
  ]
});
