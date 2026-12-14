import { test, expect } from '@playwright/test'

test('hidden covers load at low priority as the reader approaches the shelf', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 480 })
  await page.goto('/')
  const cover = page
    .locator('#recent-books article')
    .filter({ hasText: 'Example volume one' })
    .locator('img')
  await expect(cover).toHaveAttribute('loading', 'lazy')
  await expect(cover).toHaveJSProperty('naturalWidth', 0)
  await page.locator('#recent-books').scrollIntoViewIfNeeded()
  await expect(cover).toHaveAttribute('fetchpriority', 'low')
  await expect
    .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  await expect(cover).toBeHidden()
  await page.getByRole('button', { name: 'Next book' }).press('Enter')
  await expect(cover).toBeVisible()
})

test('data saver leaves hidden covers lazy until the reader turns the carousel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 640 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
  })
  await page.goto('/#books')
  const cover = page
    .locator('#recent-books article')
    .filter({ hasText: 'Example volume one' })
    .locator('img')
  await expect(page.getByRole('button', { name: 'Next book' })).toBeInViewport()
  await expect(cover).toHaveAttribute('loading', 'lazy')
  await expect(cover).toHaveJSProperty('naturalWidth', 0)
  await page.getByRole('button', { name: 'Next book' }).click()
  await expect
    .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
})

test('recent books adapt to the available width and support keyboard navigation', async ({
  page,
}) => {
  await page.goto('/#books')
  const shelf = page.getByRole('region', { name: 'Reading log' })
  const books = shelf.getByRole('article')
  const position = shelf.getByRole('status')
  const previous = shelf.getByRole('button', { name: 'Previous book' })
  const next = shelf.getByRole('button', { name: 'Next book' })
  for (const width of [961, 960, 621, 620, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const count = width > 960 ? 3 : 2
    await expect(shelf.getByRole('button')).toHaveCount(count === 3 ? 0 : 2)
    await expect(books).toHaveCount(count)
    // The first card has a placeholder.
    await expect(shelf.locator('article img:visible')).toHaveCount(count - 1)
    if (count === 2) await expect(position).toHaveText('Books 1, 2 of 3')
    for (let i = 0; i < count; i++) {
      await expect(books.nth(i)).toBeInViewport({ ratio: 0.99 })
    }
    const first = (await books.first().boundingBox())!
    const second = (await books.nth(1).boundingBox())!
    if (width <= 620) {
      expect(first.x).toEqual(second.x)
      expect(first.y + first.height).toBeLessThan(second.y)
      const date = (await books.first().locator('time').boundingBox())!
      expect(date.x + date.width).toBeCloseTo(first.x + first.width, 0)
    } else {
      expect(first.x + first.width).toBeLessThan(second.x)
    }
  }

  await previous.press('Space')
  await expect(position).toHaveText('Books 3, 1 of 3')
  await expect(books.getByRole('link')).toHaveText(['Example volume one', 'Example volume three'])
  await next.press('Enter')
  await expect(next).toBeFocused()
  await expect(position).toHaveText('Books 1, 2 of 3')
  await next.press('ArrowRight')
  await expect(position).toHaveText('Books 2, 3 of 3')
  await books.last().getByRole('link').press('ArrowRight')
  await expect(position).toHaveText('Books 3, 1 of 3')
  await expect(books.last().getByRole('link')).toBeFocused()
  await expect(books.last()).toBeInViewport({ ratio: 0.99 })
  await books.first().getByRole('link').press('ArrowLeft')
  await expect(position).toHaveText('Books 2, 3 of 3')
  await expect(books.first().getByRole('link')).toBeFocused()
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(books.getByRole('link')).toHaveText([
    'Example volume three',
    'Example volume two',
    'Example volume one',
  ])
  await expect(previous).toBeHidden()
})

test.describe('touch controls', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 640 } })
  test('book arrows stay beside the heading and accept edge taps and swipes', async ({ page }) => {
    await page.goto('/#books')
    const shelf = page.getByRole('region', { name: 'Reading log' })
    const heading = shelf.getByRole('heading', { level: 2 })
    const previous = shelf.getByRole('button', { name: 'Previous book' })
    const next = shelf.getByRole('button', { name: 'Next book' })
    const archive = shelf.getByRole('link', { name: 'All books →' })
    await expect(archive).toHaveAttribute('href', '/reading/')
    for (const width of [390, 375, 320]) {
      await page.setViewportSize({ width, height: 640 })
      const [title, left, right, link] = await Promise.all(
        [heading, previous, next, archive].map(async (item) => (await item.boundingBox())!),
      )
      expect(title.x + title.width).toBeLessThanOrEqual(left.x)
      expect(left.x + left.width).toBeLessThanOrEqual(right.x)
      expect(right.x + right.width).toBeLessThanOrEqual(link.x)
      for (const box of [left, right]) {
        expect(box.height).toBeGreaterThanOrEqual(44)
        expect(box.width).toBeGreaterThanOrEqual(44)
        expect(box.y + box.height / 2).toBeCloseTo(title.y + title.height / 2, 0)
      }
      expect(link.y + link.height / 2).toBeCloseTo(title.y + title.height / 2, 0)
    }
    await previous.tap({ position: { x: 3, y: 22 } })
    await expect(shelf.getByRole('status')).toHaveText('Books 3, 1 of 3')
    await next.tap({ position: { x: 41, y: 22 } })
    await expect(shelf.getByRole('status')).toHaveText('Books 1, 2 of 3')
    const card = shelf.getByRole('article').first()
    for (const [from, to, expected] of [
      [60, 200, '3, 1'],
      [200, 60, '1, 2'],
    ] as const) {
      await card.dispatchEvent('pointerdown', {
        pointerType: 'touch',
        isPrimary: true,
        clientX: from,
      })
      await card.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, clientX: to })
      await expect(shelf.getByRole('status')).toHaveText(`Books ${expected} of 3`)
    }
  })
})

test('book covers and placeholders have the same 2:3 dimensions', async ({ page }) => {
  for (const path of ['/', '/reading/']) {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(path)
    const covers = page.locator('article > [data-book-cover]')
    await expect(covers).toHaveCount(3)
    for (const width of [320, 620, 621, 960, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      const sizes = await covers.evaluateAll((elements) =>
        elements.map((el) => {
          const { width, height } = el.getBoundingClientRect()
          return {
            width,
            height,
            fits: el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
          }
        }),
      )
      const first = sizes[0]
      expect(first.width).toBeGreaterThan(0)
      expect(first.width / first.height).toBeCloseTo(2 / 3, 2)
      for (const size of sizes) {
        expect(size.fits).toBe(true)
        expect(size.width).toBeCloseTo(first.width, 2)
        expect(size.height).toBeCloseTo(first.height, 2)
      }
    }
  }
})
