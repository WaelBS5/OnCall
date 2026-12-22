import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.mjs",
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:4180",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command:
      "npm run preview -- --host 127.0.0.1 --port 4180 --strictPort --bypass-lock",
    url: "http://127.0.0.1:4180",
  },
});
