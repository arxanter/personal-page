import { defineConfig } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 8001)
const baseURL = `http://127.0.0.1:${port}`
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL, contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: `astro dev --root tests/fixtures --port ${port} --ignore-lock`,
    url: baseURL,
  },
})
