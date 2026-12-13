// Run against a local Astro server. Instrument only the benchmark tabs.
import { chromium } from '@playwright/test'

const url = process.argv[2] ?? 'http://127.0.0.1:8000/'
const desktop = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }

function instrument() {
  // Fix solar lighting and traffic while retaining the browser's native timing resolution.
  Math.random = () => 0.51
  const NativeDate = Date
  window.Date = class extends NativeDate {
    constructor(...args) {
      super(...(args.length ? args : ['2026-12-12T21:15:10Z']))
    }
  }
  window.resetStats = () => {
    window.stats = {
      glyphs: 0,
      city: 0,
      motion: 0,
      beach: 0,
      birds: 0,
      lights: 0,
      strips: 0,
      cleared: 0,
      birdPixels: 0,
      cachePixels: 0,
      draws: [],
      intervals: [],
    }
  }
  window.resetStats()
  const raf = window.requestAnimationFrame.bind(window)
  window.nextFrame = () => new Promise(raf)
  window.requestAnimationFrame = (fn) =>
    raf((time) => {
      const start = performance.now()
      const { city, motion } = window.stats
      fn(time)
      if (city !== window.stats.city || motion !== window.stats.motion)
        window.stats.draws.push(performance.now() - start)
    })
  const ctx = CanvasRenderingContext2D.prototype
  // oxlint-disable-next-line typescript/unbound-method -- Each wrapper passes the original canvas context via apply.
  const { fillText: text, drawImage: draw, clearRect: clear } = ctx
  ctx.clearRect = function (...args) {
    const { id, width, height } = this.canvas
    if (id) {
      const [x, y, w, h] = args
      const { a, d, e, f } = this.getTransform()
      const pixels =
        Math.max(0, Math.min(width, (x + w) * a + e) - Math.max(0, x * a + e)) *
        Math.max(0, Math.min(height, (y + h) * d + f) - Math.max(0, y * d + f))
      window.stats.cleared += pixels
      if (id === 'birds') window.stats.birdPixels += pixels
      const key = id === 'skyline' ? 'city' : id === 'movement' ? 'motion' : id
      window.stats[key]++
    }
    return clear.apply(this, args)
  }
  ctx.drawImage = function (...args) {
    if (this.canvas.id === 'movement') window.stats.strips++
    if (this.canvas.id === 'skyline') window.stats.cachePixels = args[0].width * args[0].height
    return draw.apply(this, args)
  }
  ctx.fillText = function (...args) {
    window.stats.glyphs++
    return text.apply(this, args)
  }
  window.layerMiB = () => {
    const canvases = [...document.querySelectorAll('#scene canvas')]
    const pixels = canvases.reduce((sum, c) => sum + c.width * c.height, 0)
    return +((pixels * 4) / 1024 ** 2).toFixed(1)
  }
}

function percentiles(values) {
  values.sort((a, b) => a - b)
  return [0.5, 0.95]
    .map((p) => +values[Math.ceil(values.length * p) - 1]?.toFixed(1) || 0)
    .join(' / ')
}

async function playback(browser) {
  const page = await browser.newPage({ ...desktop, reducedMotion: 'no-preference' })
  await page.addInitScript(instrument)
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
    const {
      cleared,
      draws,
      birdPixels,
      city,
      glyphs,
      birds,
      beach,
      lights,
      motion,
      strips,
      layerMiB,
    } = await page.evaluate(() => ({ ...window.stats, layerMiB: window.layerMiB() }))
    const elapsedMs = delta('Timestamp')
    const rate = (pixels) => +(pixels / elapsedMs / 1000).toFixed(2)
    return {
      label,
      elapsedMs,
      layerMiB,
      clearedMPs: rate(cleared),
      birdMPs: rate(birdPixels),
      mainThreadMs: delta('TaskDuration'),
      scriptMs: delta('ScriptDuration'),
      waterFrameMs: percentiles(draws),
      city,
      glyphs,
      birds,
      beach,
      lights,
      motion,
      strips,
    }
  }
  await page.goto(url)
  await page.locator('#scene[data-ready]').waitFor()
  const night = await sample('Night', 6000)
  const slider = page.locator('#hour')
  await slider.fill('720')
  const day = await sample('Day', 6000)
  await slider.fill('0')
  const quiet = await sample('Quiet night', 2000)
  await slider.fill('720')
  await page.locator('#expand').click()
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
  console.table([night, day, quiet, expanded, short, away])
  await page.close()
}

async function scrub(browser, profile, rate) {
  const page = await browser.newPage({ ...profile, reducedMotion: 'reduce' })
  const client = await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate', { rate })
  await page.addInitScript(instrument)
  await page.goto(url)
  await page.locator('#scene[data-ready]').waitFor()
  const range = page.locator('#hour')
  async function drag(label, from, to) {
    await range.hover()
    await page.mouse.down()
    const stats = await range.evaluate(
      async (slider, [start, end]) => {
        let last = await window.nextFrame()
        window.resetStats()
        for (let i = 0; i < 60; i++) {
          slider.value = String(Math.round(start + ((end - start) * i) / 59))
          slider.dispatchEvent(new Event('input', { bubbles: true }))
          // oxlint-disable-next-line no-await-in-loop -- Send one input per browser frame.
          const now = await window.nextFrame()
          window.stats.intervals.push(now - last)
          last = now
        }
        return { ...window.stats, layerMiB: window.layerMiB() }
      },
      [from, to],
    )
    await page.mouse.up()
    const restoredMiB = await page.evaluate(async () => {
      await window.nextFrame()
      return window.layerMiB()
    })
    return {
      label,
      frames: stats.city,
      birds: stats.birds,
      beach: stats.beach,
      lights: stats.lights,
      drawMs: percentiles(stats.draws),
      intervalMs: percentiles(stats.intervals),
      glyphs: stats.glyphs,
      layerMiB: stats.layerMiB,
      cacheMiB: +((stats.cachePixels * 4) / 1024 ** 2).toFixed(1),
      restoredMiB,
    }
  }
  const noon = await drag('Day', 660, 900)
  const midnight = await drag('Night', 0, 240)
  const full = await drag('24h', 0, 1439)
  await page.locator('#expand').click()
  const expanded = await drag('Expanded 24h', 0, 1439)
  console.log(
    profile.viewport.width +
      'px, DPR ' +
      profile.deviceScaleFactor +
      ', CPU ×' +
      rate +
      ' (p50 / p95)',
  )
  console.table([noon, midnight, full, expanded])
  await page.close()
}

const browser = await chromium.launch()
try {
  await playback(browser)
  await scrub(browser, desktop, 1)
  await scrub(browser, phone, 4)
} finally {
  await browser.close()
}
