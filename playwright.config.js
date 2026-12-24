import { defineConfig, devices } from "@playwright/test";
import { useDarwinPlaywrightBrowsersPath } from "@octolo/js-ui/playwright-darwin.js";

useDarwinPlaywrightBrowsersPath();

export default defineConfig({
  testDir: "./test/browser",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  workers: 1,
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } }
  ]
});
