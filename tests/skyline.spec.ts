import { test, expect } from '@playwright/test'

import { architecture } from '../src/skyline/scene/architecture'
import { cols, dx, dy, skyMargin, skyOutline, width } from '../src/skyline/scene/geometry'

test.use({ timezoneId: 'America/New_York' })

test('a night reload starts with the Barcelona clock and skips the daytime SVG', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T21:15:30Z'))
  const fallbacks: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/skyline.svg') fallbacks.push(request.url())
  })
  await page.goto('/')
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', '')
  await page.reload()
  await expect(page.locator('#local-time')).toHaveText('22:15')
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', '')
  const sky = await page.locator('#skyline').evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!
    return [...ctx.getImageData(canvas.width / 2, canvas.height / 12, 1, 1).data]
  })
  expect(sky[3]).toBe(255)
  expect(sky[0]).toBeLessThan(80)
  expect(fallbacks).toEqual([])
})

test('the plane climbs from the left and clears the skyline with its trail', async ({ page }) => {
  await page.goto('/')
  await page.locator('#scene[data-ready]').waitFor()
  const roof = Array<number>(cols).fill(Infinity)
  for (const { x, y } of architecture().city) {
    const column = Math.floor(x / dx)
    roof[column] = Math.min(roof[column], y - dy / 2)
  }

  const result = await page.locator('#flight').evaluate(
    (plane: SVGSVGElement, grid) => {
      const sky = plane.parentElement!
      if (
        !sky.contains(document.getElementById('birds')) ||
        !getComputedStyle(sky).clipPath.includes('sky-dome')
      )
        throw new Error('The plane and birds must share the sky clip')
      const outline = new Path2D(grid.skyOutline)
      const context = document.createElement('canvas').getContext('2d')!
      const scene = sky.getBoundingClientRect()
      const scale = scene.width / grid.width
      const animation = plane.getAnimations()[0]
      const duration = Number(animation.effect!.getTiming().duration)
      let first = Infinity,
        last = -Infinity,
        clearance = Infinity
      for (let ms = 0; ms < duration; ms += 80) {
        animation.currentTime = ms
        const opacity = Number(getComputedStyle(plane).opacity)
        if (opacity === 0) continue
        const matrix = plane.getScreenCTM()!
        const cabin = (matrix.e - scene.left) / scale
        if (cabin <= last || matrix.a >= 0)
          throw new Error('Plane must fly nose first to the right')
        first = Math.min(first, cabin)
        last = cabin
        // Sample the lower edges of the wings and the narrower contrail in SVG units.
        for (let x = -15; x <= 69; x++) {
          const p = new DOMPoint(x, x <= 14 ? 11 : 3).matrixTransform(matrix)
          const px = (p.x - scene.left) / scale
          const column = Math.floor(px / grid.dx)
          const y = (p.y - scene.top) / scale - grid.skyMargin
          if (cabin > grid.width / 2 && opacity < 1 && context.isPointInPath(outline, px, y))
            throw new Error('The trail must clear the sky before the animation resets')
          clearance = Math.min(clearance, (grid.roof[column] ?? Infinity) - y)
        }
      }
      return { first, last, clearance }
    },
    { roof, width, dx, skyMargin, skyOutline },
  )
  expect(result.first).toBeLessThan(width / 3)
  expect(result.last).toBeGreaterThan(width * 0.9)
  expect(result.clearance).toBeGreaterThan(0)
})

test('Barcelona time runs independently of the visitor clock and manual preview', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-12T21:15:30Z') })
  await page.goto('/')
  const time = page.locator('#local-time')
  const range = page.getByRole('slider', { name: 'Preview time in Barcelona' })
  const live = page.getByRole('button', { name: 'Live — return to Barcelona time', exact: true })
  await expect(time).toHaveText('22:15')
  await expect(live).toBeDisabled()
  await page.clock.fastForward(60000)
  await expect(time).toHaveText('22:16')
  const night = await page.locator('#scene').screenshot()
  await range.fill('720')
  await range.press('ArrowRight')
  await expect(range).toHaveAttribute('aria-valuetext', '12:01')
  await expect(live).toBeEnabled()
  await page.clock.fastForward(60000)
  await expect(time).toHaveText('12:01')
  expect(await page.locator('#scene').screenshot()).not.toEqual(night)
  await live.click()
  await expect(time).toHaveText('22:17')
  await expect(live).toBeDisabled()
  await expect(range).toBeFocused()
})

test('the time slider has a visible keyboard outline in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  const slider = page.getByRole('slider')
  await slider.press('ArrowRight')
  await expect(slider).toBeFocused()
  await expect(slider).toHaveCSS('outline-style', 'solid')
  await expect(slider).toHaveCSS('outline-width', '2px')
})

test('reduced motion, playback and scrolling only redraw the necessary layers', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T11:15:10Z'))
  await page.addInitScript(() => {
    // oxlint-disable-next-line typescript/unbound-method -- The wrapper passes the original canvas context via apply.
    const paint = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      const canvas = this.canvas
      canvas.dataset.draws = String(Number(canvas.dataset.draws || 0) + 1)
      paint.apply(this, args)
    }
  })
  await page.goto('/')
  const scene = page.locator('#scene')
  const plane = page.locator('#flight')
  await expect(plane).toHaveCSS('animation-play-state', 'paused')
  const count = async (id = 'movement') =>
    Number(await page.locator('#' + id).getAttribute('data-draws'))
  await expect.poll(() => count()).toBeGreaterThan(0)
  const expectStill = async () => {
    const snapshot = () => Promise.all(['movement', 'birds', 'beach'].map(count))
    // Pausing requests one final frame before the layers settle.
    await page.evaluate(() => new Promise(requestAnimationFrame))
    const before = await snapshot()
    await page.waitForTimeout(300)
    expect(await snapshot()).toEqual(before)
    return before[0]
  }
  const still = await expectStill()
  const slider = page.getByRole('slider')
  const actors = () => Promise.all(['birds', 'beach', 'lights'].map((id) => count(id)))
  const daylight = await actors()
  await slider.fill('780')
  await expect.poll(() => count()).toBeGreaterThan(still)
  expect(await actors()).toEqual(daylight)
  await slider.fill('0')
  await expect.poll(() => count('lights')).toBeGreaterThan(daylight[2])
  const midnight = await actors()
  const sea = await count()
  await slider.fill('60')
  await expect.poll(() => count()).toBeGreaterThan(sea)
  expect(await actors()).toEqual(midnight)
  await slider.fill('720')
  await expect.poll(() => count('lights')).toBeGreaterThan(midnight[2])
  const city = await count('skyline')
  const [flock, beach] = await actors()
  const beforePlay = await count()
  await page.getByRole('button', { name: 'Play animation' }).click()
  await expect(plane).toHaveCSS('animation-play-state', 'running')
  await expect.poll(() => count()).toBeGreaterThan(beforePlay + 3)
  expect(await count('skyline')).toBe(city)
  const rates = await page.evaluate(() =>
    ['birds', 'beach', 'movement'].map((id) => Number(document.getElementById(id)!.dataset.draws)),
  )
  expect(rates[0] - flock).toBe(rates[1] - beach)
  expect(rates[0] - flock).toBeGreaterThan(rates[2] - beforePlay)
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  )
  await expect(scene).not.toBeInViewport()
  await expect(plane).toHaveCSS('animation-play-state', 'paused')
  const away = await expectStill()
  await scene.scrollIntoViewIfNeeded()
  await expect.poll(() => count()).toBeGreaterThan(away + 2)
  await page.getByRole('button', { name: 'Pause animation' }).click()
  await expect(plane).toHaveCSS('animation-play-state', 'paused')
  await expectStill()
})

test('swimmers give way to anglers while bikes and waves keep moving after sunset', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T11:00:10Z'))
  await page.addInitScript(() => {
    // Keep a walker near the centre of the promenade while scrubbing the clock.
    Math.random = () => 0.1
  })
  await page.goto('/')
  await page.locator('#scene[data-ready]').waitFor()
  const overlay = page.locator('#movement')
  const beachVisible = () =>
    page.locator('#beach').evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d')!
      // Only the upper part of this strip carries bikes after dark.
      const top = Math.round(canvas.height * 0.47)
      const band = ctx.getImageData(0, top, canvas.width, canvas.height - top)
      return band.data.some((value, i) => i % 4 === 3 && value > 0)
    })
  // Sample opaque, dark pixels on each layer so faded silhouettes fail the test.
  const shore = () =>
    page.evaluate(() => {
      function hasInk(id: string, x: number, y: number, w: number, h: number) {
        const ctx = document.querySelector<HTMLCanvasElement>(id)!.getContext('2d')!
        const m = ctx.getTransform()
        const band = ctx.getImageData(x * m.a, y * m.d + m.f, w * m.a, h * m.d)
        return band.data.some(
          (value, i) =>
            i % 4 === 0 && value < 50 && band.data[i + 1] < 80 && band.data[i + 3] > 230,
        )
      }
      return {
        bathers: hasInk('#movement', 338, 289, 34, 15),
        seated: hasInk('#beach', 168, 250, 20, 17),
        players: hasInk('#beach', 298, 246, 52, 26),
        walker: hasInk('#beach', 190, 228, 9, 17),
        angler: hasInk('#skyline', 56, 260, 12, 16),
      }
    })
  const day = { bathers: true, seated: true, players: true, walker: true, angler: false }
  const twilight = { ...day, bathers: false, seated: false }
  const late = { ...twilight, players: false, angler: true }
  await expect.poll(shore).toEqual(day)
  await expect.poll(beachVisible).toBe(true)
  const slider = page.getByRole('slider')
  // Barcelona on this date has sunrise at 08:08 and sunset at 17:22.
  for (const [minute, expected] of [
    [485, twilight],
    [465, late],
    [1028, day],
    [1047, twilight],
    [1065, late],
  ] as const) {
    await slider.fill(String(minute))
    await expect.poll(shore).toEqual(expected)
  }
  await slider.fill('0')
  await expect.poll(beachVisible).toBe(false)
  await expect.poll(shore).toEqual({ ...late, walker: false })
  const lights = await page.locator('#beach').evaluate((canvas: HTMLCanvasElement) => {
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    let rear = false,
      front = false
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 120 || pixels[i] < 220) continue
      if (pixels[i + 1] < 100) rear = true
      if (pixels[i + 1] > 175) front = true
    }
    return { rear, front }
  })
  expect(lights).toEqual({ rear: true, front: true })
  const water = () =>
    overlay.evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d')!
      const top = Math.ceil(canvas.height * 0.82)
      const data = ctx.getImageData(0, top, canvas.width, canvas.height - top).data
      let hash = 0
      for (let i = 3; i < data.length; i += 4) hash = (Math.imul(hash, 31) + data[i]) | 0
      return hash
    })
  const before = await water()
  await page.getByRole('button', { name: 'Play animation' }).click()
  await expect.poll(water).not.toBe(before)
  await expect.poll(beachVisible).toBe(false)
})

test('a cyclist and walker pass behind the same palm', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T11:00:00Z'))
  await page.addInitScript(() => {
    // Start the westbound group and walker at the third trunk in the paused frame.
    const seed = [0.2, 0.8333, 0.1, 0.1089, 0.1]
    Math.random = () => seed.shift() ?? 0.1
  })
  await page.goto('/')
  await page.locator('#scene[data-ready]').waitFor()
  const crossing = await page.locator('#beach').evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!
    const m = ctx.getTransform()
    function occupied(x: number, y: number, w: number, h: number) {
      const pixels = ctx.getImageData(x * m.a, y * m.d + m.f, w * m.a, h * m.d).data
      return pixels.some((value, i) => i % 4 === 3 && value > 100)
    }
    return {
      wheels: occupied(251, 221, 6, 8) && occupied(262, 221, 6, 8),
      walker: occupied(254, 233, 3, 10) || occupied(260, 233, 3, 10),
      overTrunk: occupied(259, 221, 1, 7) || occupied(258, 233, 1, 9),
    }
  })
  expect(crossing).toEqual({ wheels: true, walker: true, overTrunk: false })
})

test('stopped dog walkers keep hold of their leashes in both directions', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T11:00:00Z'))
  await page.addInitScript(() => {
    // Both dog walkers start in the eight-second stop on the promenade.
    const seed = [0.2, 0.8, 39 / 324, (2 * 139 + 39) / 417, 0.1]
    Math.random = () => seed.shift() ?? 0.1

    const hands: DOMPoint[] = []
    // oxlint-disable-next-line typescript/unbound-method -- The wrappers pass the original canvas context via call.
    const { lineTo, moveTo } = CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.lineTo = function (x, y) {
      // In each walker's local coordinates the grip must clear the torso and legs.
      if (this.canvas.id === 'beach' && x > 2 && y < -4) {
        hands.push(new DOMPoint(x, y).matrixTransform(this.getTransform()))
      }
      lineTo.call(this, x, y)
    }
    CanvasRenderingContext2D.prototype.moveTo = function (x, y) {
      if (this.canvas.id === 'beach' && this.strokeStyle === '#52667c') {
        const transform = this.getTransform()
        const start = new DOMPoint(x, y).matrixTransform(transform)
        const side = transform.a > 0 ? 'eastboundLeash' : 'westboundLeash'
        this.canvas.dataset[side] = String(
          hands.some((hand) => Math.hypot(hand.x - start.x, hand.y - start.y) < 0.01),
        )
      }
      moveTo.call(this, x, y)
    }
  })

  await page.goto('/')
  const beach = page.locator('#beach')
  await expect(beach).toHaveAttribute('data-eastbound-leash', 'true')
  await expect(beach).toHaveAttribute('data-westbound-leash', 'true')
})

test('daytime workout moves from the bar to the bike while the court is active', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // The promenade is empty after 20 seconds and the next ride starts around 23.5.
    Math.random = () => 0.51
  })
  await page.clock.install({ time: new Date('2026-12-12T12:15:00Z') })
  await page.clock.pauseAt(new Date('2026-12-12T12:15:02Z'))
  await page.goto('/')
  const overlay = page.locator('#beach')
  // IntersectionObserver can report visibility after the first simulated frame.
  await expect
    .poll(async () => {
      await page.clock.runFor(100)
      return page.locator('#scene[data-ready]').count()
    })
    .toBe(1)
  // Look only at the moving figures below the promenade. Equipment is on the other canvas.
  const activity = () =>
    overlay.evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d')!
      const scale = canvas.width / 480
      const occupied = (x: number, width: number) => {
        const pixels = ctx.getImageData(
          x * scale,
          249 * ctx.getTransform().d + ctx.getTransform().f,
          width * scale,
          22 * scale,
        )
        return pixels.data.some((value, i) => i % 4 === 3 && value > 120)
      }
      return {
        bar: occupied(114, 12),
        bike: occupied(137, 14),
        left: occupied(296, 64),
        right: occupied(362, 65),
      }
    })
  await expect.poll(activity).toEqual({ bar: true, bike: false, left: true, right: true })
  await page.getByRole('button', { name: 'Play animation' }).click()
  await expect(page.locator('#scene')).toHaveAttribute('data-playing', '')
  // Skip intermediate frames but stay below playback's 200 ms limit per frame.
  const advance = async (ms: number) => {
    while (ms >= 192) {
      await page.clock.fastForward(160)
      await page.clock.runFor(32)
      ms -= 192
    }
    await page.clock.runFor(ms)
  }
  await advance(20000)
  expect(await activity()).toEqual({ bar: false, bike: true, left: true, right: true })
  await page.getByRole('slider').fill('0')
  await page.clock.runFor(250)
  const empty = () =>
    overlay.evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d')!
      return !ctx.getImageData(0, 0, canvas.width, canvas.height).data.some(Boolean)
    })
  expect(await empty()).toBe(true)
  await overlay.evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!
    const clear = ctx.clearRect.bind(ctx)
    ctx.clearRect = (...args) => {
      canvas.dataset.cleared = 'true'
      clear(...args)
    }
  })
  await advance(1500)
  expect(await overlay.getAttribute('data-cleared')).toBeNull()
  await advance(3000)
  expect(await empty()).toBe(false)
})

test('moving the reflection leaves the same water as a full repaint', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-12T11:00:00Z'))
  await page.goto('/')
  const slider = page.getByRole('slider')
  await slider.hover()
  await page.mouse.down()
  const water = () =>
    page.locator('#movement').evaluate(async (canvas: HTMLCanvasElement) => {
      await new Promise(requestAnimationFrame)
      return canvas.toDataURL()
    })
  const initial = await water()
  const box = (await slider.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, { steps: 4 })
  const preview = await water()
  await page.mouse.up()
  expect(preview !== initial).toBe(true)
  expect((await water()) === preview).toBe(true)
})

test.describe('high density time preview', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 })

  test('dragging temporarily caps resolution and releases the city cache', async ({ page }) => {
    await page.goto('/')
    await page.locator('#expand').click()
    const canvas = page.locator('#skyline')
    const size = () => canvas.evaluate((c: HTMLCanvasElement) => c.width)
    await expect.poll(size).toBe(1920)
    const cache = await canvas.evaluateHandle((c: HTMLCanvasElement) => {
      const ctx = c.getContext('2d')!
      const copies = new Set<HTMLCanvasElement>()
      ctx.drawImage = new Proxy(ctx.drawImage.bind(ctx), {
        apply(draw, target, args) {
          if (args[0] instanceof HTMLCanvasElement) copies.add(args[0])
          return Reflect.apply(draw, target, args)
        },
      })
      return copies
    })
    const slider = page.getByRole('slider')
    await slider.fill('720')
    await slider.hover()
    const box = (await slider.boundingBox())!
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.56, box.y + box.height / 2, { steps: 4 })
    await expect.poll(size).toBe(960)
    const cacheSizes = () => cache.evaluate((copies) => [...copies].map((c) => c.width))
    await expect.poll(cacheSizes).toEqual([960])
    await page.mouse.up()
    await expect.poll(size).toBe(1920)
    expect(await cacheSizes()).toEqual([0])
    await slider.press('ArrowRight')
    await expect.poll(size).toBe(1920)
    expect(await cacheSizes()).toEqual([0])
    await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible()
  })
})

test('inline expansion keeps the clock, playback and normal page navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const stage = page.locator('#panorama-stage')
  const toggle = page.locator('#expand')
  const slider = page.getByRole('slider')
  await slider.fill('735')
  const size = () => page.locator('#skyline').evaluate((c: HTMLCanvasElement) => c.width)
  const compact = await size()
  const originalY = await page.evaluate(() => scrollY)
  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Collapse panorama')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(size).toBeGreaterThan(compact)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible()
  await expect(slider).toHaveValue('735')
  const dimensions = () =>
    stage.evaluate((s) => [
      s.clientWidth,
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ])
  await expect.poll(dimensions).toEqual([704, 1280, 1280])
  await expect(page.locator('#writing h2')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('figcaption button')).toHaveCount(3)
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(slider).toHaveValue('736')
  await page.keyboard.press('Escape')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toBeFocused()
  await expect.poll(size).toBe(compact)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(originalY)
  await expect(slider).toHaveValue('736')
  await page.getByRole('button', { name: 'Play animation' }).click()
  await page.locator('#scene').click()
  await expect(page.locator('#scene')).toHaveAttribute('data-playing', '')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('link', { name: 'All writing →' }).click()
  await expect(page).toHaveURL(/\/writing\/$/)
})

test('the panorama adapts from phone to landscape without scrolling the document sideways', async ({
  page,
}) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const stage = page.locator('#panorama-stage')
  await page.getByRole('button', { name: 'Expand panorama' }).click()
  const scroll = () => stage.evaluate((s) => s.scrollLeft)
  await expect.poll(scroll).toBeGreaterThan(0)
  const center = await scroll()
  await expect(page.locator('#expand')).toHaveAccessibleDescription(/arrow keys/)
  await page.keyboard.press('ArrowRight')
  await expect.poll(scroll).toBeGreaterThan(center)
  await page.keyboard.press('ArrowLeft')
  await expect.poll(scroll).toBe(center)
  await page.mouse.move(260, 360)
  await page.mouse.down()
  await page.mouse.move(130, 360, { steps: 5 })
  await page.mouse.up()
  await expect.poll(scroll).toBeGreaterThan(center + 100)
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 568],
    [1440, 720],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height })
    const expected = width <= 850 ? width : Math.min(864, Math.round(height * 0.88))
    await expect
      .poll(() => stage.evaluate((s) => [s.clientWidth, document.documentElement.scrollWidth]))
      .toEqual([expected, width])
    await expect
      .poll(() => stage.evaluate((s) => s.scrollWidth))
      .toBe(width <= 850 ? Math.max(width, Math.min(width * 2, 720)) : expected)
    await expect
      .poll(() => page.locator('#skyline').evaluate((c: HTMLCanvasElement) => c.width))
      .toBeLessThanOrEqual(2400)
    const controls = await page
      .locator('figcaption button')
      .evaluateAll((bs) =>
        bs.map((b) => b.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth),
      )
    expect(controls).toBe(true)
  }
  await page.getByRole('button', { name: 'Collapse panorama' }).click()
  await expect(page.locator('#expand')).toHaveAttribute('aria-expanded', 'false')
  expect(errors).toEqual([])
})

test('desktop expansion leaves room for the rest of the page', async ({ page }) => {
  await page.goto('/')
  const stage = page.locator('#panorama-stage')
  for (const [width, height] of [
    [1024, 600],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: 'Expand panorama' }).click()
    await expect(stage).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#writing h2')).toBeInViewport({ ratio: 1 })
    if (height >= 1080) await expect(page.locator('h1')).toBeInViewport({ ratio: 1 })
    const box = (await stage.boundingBox())!
    expect(box.width).toBeLessThanOrEqual(864)
    expect(Math.abs(box.x * 2 + box.width - width)).toBeLessThan(1)
    await page.getByRole('button', { name: 'Collapse panorama' }).click()
  }
})
