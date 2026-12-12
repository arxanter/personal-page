import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:8001'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL, contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: 'astro dev --root tests/fixtures --port 8001 --ignore-lock',
    url: baseURL,
  },
})
