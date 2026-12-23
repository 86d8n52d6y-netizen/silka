import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true, // testy są niezależne: każdy ma własną bazę
  use: { baseURL: 'http://localhost:4173/silka/', trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure' },
  projects: [
    { name: 'chrome', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 17'] } },
  ],
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173/silka/', reuseExistingServer: !process.env.CI },
})
