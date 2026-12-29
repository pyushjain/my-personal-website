import { defineConfig, devices } from "@playwright/test";

const localUrl = "http://127.0.0.1:4189";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || localUrl;

export default defineConfig({
  testDir: "./tests",
  use: { baseURL },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 13"],
        defaultBrowserType: "chromium",
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 4189",
        url: localUrl,
        timeout: 120_000,
      },
});
