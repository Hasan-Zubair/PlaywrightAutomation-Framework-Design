import { defineConfig } from "@playwright/test";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, ".env") });

// Slow down actions locally so runs are easy to watch; full speed in CI
const slowMo = process.env.CI ? 0 : 500;

export default defineConfig({
  timeout: 60000,
  expect: {
    timeout: 60000,
  },
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: Number(process.env.TEST_WORKERS) || 1,
  // In CI: a live log (list), notes on the pull request (github) and the HTML report the workflow uploads
  reporter: process.env.CI
    ? [["list"], ["github"], ["html", { open: "never" }]]
    : [["html"]],
  globalSetup: require.resolve("./global-setup.ts"),

  use: {
    baseURL: process.env.BASE_URL,
    headless: !!process.env.CI,
    acceptDownloads: true,
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "on-first-retry",
    launchOptions: { slowMo },
  },

  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        // --start-maximized is a Chromium-only flag: WebKit on Linux refuses to launch with it
        viewport: null,
        launchOptions: { slowMo, args: ["--start-maximized"] },
      },
    },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: "webkit",
      use: {
        browserName: "webkit",
        viewport: { width: 1920, height: 1080 },
      },
    },
  ],
});
