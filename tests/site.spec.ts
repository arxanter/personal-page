import { test, expect } from '@playwright/test'

for (const width of [390, 1280]) {
  test('reader journey at ' + width + 'px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const shelf = page.getByRole('region', { name: 'Reading log' })
    const bookLink = shelf.getByRole('link', { name: 'Example volume three' })
    await bookLink.press('Enter')
    await expect(page).toHaveURL(/\/reading\/#third$/)
    await expect(page.locator('article:target')).toContainText('The examples work well together.')
    const buy = page.getByRole('link', {
      name: 'Buy the book — Example volume three (opens in a new tab)',
    })
    await expect(buy).toHaveAttribute('href', 'https://example.com/third')
    await expect(page.getByRole('complementary')).toHaveCount(0)
    await expect(page.locator('main h2')).toHaveText(['2025', '2024'])
    const header = page.getByRole('banner')
    await header.getByRole('link', { name: '← Home' }).click()
    await page.getByRole('link', { name: 'All writing →' }).click()
    await page.getByRole('link', { name: 'A two-step build', exact: true }).click()
    await expect(header).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Read the original/ })).toHaveAttribute(
      'href',
      'https://example.com/article',
    )
    await page.getByRole('link', { name: /Read next/i }).click()
    await expect(page).toHaveURL('/writing/note/')
    await expect(page.locator('#post-body')).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('archive links and breadcrumbs stay visible after scrolling', async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 480 })
    for (const path of ['/writing/', '/reading/#second', '/writing/article/#render-the-page']) {
      await page.goto(path)
      const article = path.startsWith('/writing/article/')
      const navigation = article
        ? page.getByRole('navigation', { name: 'Breadcrumb' })
        : page.getByRole('banner')
      if (!path.includes('#')) await page.evaluate(() => window.scrollTo(0, 300))
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
      await expect(navigation).toBeInViewport({ ratio: 1 })
      if (path.includes('#')) {
        const target = await page.locator(':target').boundingBox()
        const bar = await navigation.boundingBox()
        expect(target!.y).toBeGreaterThan(bar!.y + bar!.height)
      }
      await expect(navigation.getByRole('link', { name: /Home/ })).toHaveAttribute('href', '/')
    }
  }
})

test('a missing page offers a direct way home', async ({ page }) => {
  const response = await page.goto('/missing-page/')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found.')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.getByRole('link', { name: '← Home' }).press('Enter')
  await expect(page).toHaveURL('/')
})

test('mobile footer keeps theme and links on one row', async ({ page }) => {
  await page.goto('/writing/')
  const footer = page.getByRole('contentinfo')
  const picker = footer.getByRole('radiogroup', { name: 'Color theme' })
  const source = footer.getByRole('link', { name: 'Source on GitHub' })
  const top = footer.getByRole('link', { name: 'Back to top' })
  await expect(picker).toBeVisible()
  for (const width of [320, 390, 521, 568]) {
    await page.setViewportSize({ width, height: 640 })
    const [themeBox, sourceBox, topBox] = await Promise.all(
      [picker, source, top].map((item) => item.boundingBox()),
    )
    expect(themeBox!.y + themeBox!.height / 2).toBeCloseTo(sourceBox!.y + sourceBox!.height / 2)
    expect(themeBox!.x + themeBox!.width).toBeLessThan(sourceBox!.x)
    expect(sourceBox!.x + sourceBox!.width).toBeLessThan(topBox!.x)
    expect(topBox!.x + topBox!.width).toBeLessThanOrEqual(width)
  }
})

test('theme follows the system unless the reader chooses an override', async ({ page }) => {
  const system = page.getByRole('radio', { name: 'System' })
  const light = page.getByRole('radio', { name: 'Light' })
  const dark = page.getByRole('radio', { name: 'Dark' })
  const body = page.locator('body')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(system).toBeChecked()
  await expect(body).toHaveCSS('background-color', 'rgb(16, 25, 35)')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(body).toHaveCSS('background-color', 'rgb(252, 250, 245)')

  await dark.check()
  await page.goto('/writing/')
  await expect(dark).toBeChecked()
  await expect(body).toHaveCSS('background-color', 'rgb(16, 25, 35)')
  await dark.press('ArrowLeft')
  await expect(light).toBeChecked()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(body).toHaveCSS('background-color', 'rgb(252, 250, 245)')
  await light.press('ArrowLeft')
  await expect(system).toBeFocused()
  await expect(body).toHaveCSS('background-color', 'rgb(16, 25, 35)')
  await page.reload()
  await expect(system).toBeChecked()
})

test('pages load their media, fit the viewport and open only external web links in new tabs', async ({
  page,
}) => {
  for (const path of [
    '/',
    '/writing/',
    '/writing/article/',
    '/writing/output/',
    '/writing/note/',
    '/reading/',
    '/studio/',
    '/missing-page/',
  ]) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(path === '/missing-page/' ? 404 : 200)
    const incorrect = await page.evaluate(() =>
      Array.from(document.links).flatMap((link) => {
        const external = /^https?:$/.test(link.protocol) && link.origin !== location.origin
        const newTab = link.target === '_blank'
        return external === newTab && (!external || link.relList.contains('noopener'))
          ? []
          : [link.href]
      }),
    )
    expect(incorrect, `Link targets on ${path}`).toEqual([])
    await expect(page.locator('h1')).toHaveCount(1)
    await page.evaluate(async () => Promise.all(Array.from(document.images, (img) => img.decode())))
    for (const width of [320, 390, 768, 860, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, path + ' at ' + width + 'px').toBeLessThanOrEqual(0)
      if (process.env.SCREENSHOT_DIR && [390, 1280].includes(width)) {
        await page.screenshot({
          path: process.env.SCREENSHOT_DIR + '/' + path.replaceAll('/', '-') + width + '.png',
          fullPage: true,
        })
      }
    }
  }
})

test('cover studio reproduces released artwork', async ({ page }) => {
  await page.goto('/studio/')
  const original = await page.locator('#preview').innerHTML()
  await page.getByRole('button', { name: 'Shuffle ↻' }).click()
  expect(await page.locator('#preview').innerHTML()).not.toBe(original)
  await page.getByRole('button', { name: 'Preview seed har' }).click()
  expect(await page.locator('#preview').innerHTML()).toBe(original)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download').click(),
  ])
  expect(file.suggestedFilename()).toBe('cover-har.svg')
})
