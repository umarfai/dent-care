import { defineConfig, devices } from "@playwright/test"

import { mockUrl, sitePort, testChatId, testKey } from "./tests/mocks/config.mjs"

const siteUrl = `http://localhost:${sitePort}`

// Тесты идут на готовой сборке и отдельном порту, npm run dev им не мешает.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: siteUrl, locale: "ru-RU", trace: "retain-on-failure" },
  projects: [
    { name: "mobile", use: { ...devices["iPhone 13"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    { command: "node tests/mocks/server.mjs", url: `${mockUrl}/requests`, reuseExistingServer: false },
    {
      command: `npm run build && NODE_OPTIONS="--import ./tests/mocks/server-fetch.mjs" npx next start -p ${sitePort}`,
      url: `${siteUrl}/ru`,
      reuseExistingServer: false,
      timeout: 240_000,
      // Эти значения важнее .env.local: настоящие база и бот в тестах не участвуют.
      env: {
        SUPABASE_URL: mockUrl,
        SUPABASE_SECRET_KEY: testKey,
        SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
        SITE_URL: "",
        TELEGRAM_BOT_TOKEN: "test-token",
        TELEGRAM_CHAT_ID: testChatId,
      },
    },
  ],
})
