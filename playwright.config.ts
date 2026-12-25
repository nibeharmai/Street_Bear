import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 140000,
  expect: { timeout: 15000 },
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3034",
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    screenshot: "only-on-failure",
  },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3034",
        url: "http://127.0.0.1:3034",
        reuseExistingServer: true,
      },
});
