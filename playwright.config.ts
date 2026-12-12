import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:8000'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL, contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: 'npm run dev -- --ignore-lock',
    url: baseURL,
    reuseExistingServer: true,
  },
})
