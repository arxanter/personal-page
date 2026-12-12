// Run with the Astro dev server open. Instrument only this test tab.
import { chromium } from '@playwright/test'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'no-preference',
  })
  // Keep the solar lighting unchanged during each sample. Motion uses the animation timestamp.
  await page.clock.setFixedTime(new Date('2026-12-12T21:15:10Z'))
  await page.addInitScript(() => {
    // Same starting traffic for repeatable comparisons.
    Math.random = () => 0.51
    const ctx = CanvasRenderingContext2D.prototype
    // oxlint-disable-next-line typescript/unbound-method -- Each wrapper passes the original canvas context via apply.
    const { fillText: text, drawImage: draw, clearRect: clear } = ctx
    window.resetStats = () =>
      (window.stats = {
        glyphs: 0,
        city: 0,
        motion: 0,
        beach: 0,
        birds: 0,
        lights: 0,
        strips: 0,
        cleared: 0,
      })
    window.resetStats()
    ctx.clearRect = function (...args) {
      if (this.canvas.id === 'lights') window.stats.lights++
      if (this.canvas.id === 'movement') window.stats.motion++
      if (this.canvas.id) window.stats.cleared += this.canvas.width * this.canvas.height
      if (this.canvas.id === 'birds') window.stats.birds++
      if (this.canvas.id === 'beach') window.stats.beach++
      if (this.canvas.id === 'skyline') window.stats.city++
      return clear.apply(this, args)
    }
    ctx.drawImage = function (...args) {
      if (this.canvas.id === 'movement') window.stats.strips++
      return draw.apply(this, args)
    }
    ctx.fillText = function (...args) {
      window.stats.glyphs++
      return text.apply(this, args)
    }
  })
  const client = await page.context().newCDPSession(page)
  await client.send('Performance.enable')
  const metrics = async () =>
    Object.fromEntries(
      (await client.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]),
    )
  async function sample(label, ms) {
    await page.waitForTimeout(600)
    await page.evaluate(() => window.resetStats())
    const before = await metrics()
    await page.waitForTimeout(ms)
    const after = await metrics()
    const delta = (key) => Math.round((after[key] - before[key]) * 1000)
    const counts = await page.evaluate(() => window.stats)
    const elapsedMs = delta('Timestamp')
    const { cleared, ...layers } = counts
    return {
      label,
      elapsedMs,
      clearedMPs: +(cleared / elapsedMs / 1000).toFixed(2),
      mainThreadMs: delta('TaskDuration'),
      scriptMs: delta('ScriptDuration'),
      ...layers,
    }
  }
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:8000/')
  await page.locator('#scene[data-ready]').waitFor({ timeout: 5000 })
  const night = await sample('Night', 6000)
  await page.locator('#hour').fill('720')
  const day = await sample('Day', 6000)
  await page.getByRole('button', { name: 'Expand panorama' }).click()
  const expanded = await sample('Expanded', 6000)
  await page.setViewportSize({ width: 1920, height: 650 })
  await page.evaluate(() => {
    const bottom = document.querySelector('#panorama').getBoundingClientRect().bottom
    window.scrollBy({ top: bottom - window.innerHeight + 20, behavior: 'instant' })
  })
  const short = await sample('Short window', 6000)
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  )
  const away = await sample('Offscreen', 1500)
  console.table([night, day, expanded, short, away])
} finally {
  await browser.close()
}
