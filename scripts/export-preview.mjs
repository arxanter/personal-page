// Capture the local panorama once so production builds need no browser.
import { chromium } from '@playwright/test'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  })
  await page.clock.setFixedTime(new Date('2026-12-12T10:59:00Z'))
  await page.addInitScript(() => {
    Math.random = () => 0.56
  })
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:8000/')
  await page.locator('#scene[data-ready]').waitFor()
  await page.addStyleTag({
    content: `
    #panorama {
      position: fixed;
      inset: 0 auto auto 0;
      z-index: 10;
      display: grid;
      place-items: center;
      width: 600px;
      height: 315px;
      margin: 0;
      background: var(--bg);
    }
    #panorama-stage { width: 406px; }
    #panorama figcaption { display: none; }
  `,
  })
  await page.locator('#flight').evaluate((plane) => {
    plane.getAnimations()[0].currentTime = 11520
  })
  await page.locator('#panorama').screenshot({ path: 'src/assets/barcelona.png' })
} finally {
  await browser.close()
}
