import { test, expect } from '@playwright/test'

test('the writing archive filters notes and articles and keeps their covers', async ({ page }) => {
  await page.goto('/writing/')
  const images = page.locator('#archive img')
  expect(
    await images.evaluateAll((nodes) => nodes.map((img) => img.getAttribute('loading'))),
  ).toEqual(['eager', 'eager', 'lazy'])
  const results = page.getByRole('status')
  await page.getByRole('button', { name: 'Notes', exact: true }).click()
  await expect(results).toHaveText('2 results')
  await expect(page.locator('#archive [data-kind=article]')).toBeHidden()
  await page.getByRole('link', { name: 'Inspect the output', exact: true }).click()
  await expect(page.getByRole('link', { name: /Read the original/ })).toHaveCount(0)
  const trail = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(trail.getByRole('link')).toHaveText(['Home', 'All writing'])
  await trail.getByRole('link', { name: 'All writing' }).click()
  await page.getByRole('button', { name: 'Articles' }).click()
  await expect(results).toHaveText('1 result')
  await expect(page.locator('#archive [data-kind=note]:visible')).toHaveCount(0)
  const post = page.getByRole('link', { name: 'A two-step build', exact: true })
  const card = page.getByRole('listitem').filter({ has: post })
  const cover = await card.locator('img').getAttribute('src')
  await card.click({ position: { x: 30, y: 50 } })
  await expect(page.locator('article > figure img')).toHaveAttribute('src', cover!)
})

test('mobile navigation is compact before deferred scripts run', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    document.addEventListener('readystatechange', () => {
      if (document.readyState !== 'interactive') return
      const title = document.querySelector('h1')!
      title.dataset.initialTop = String(title.getBoundingClientRect().top)
    })
  })
  await page.goto('/writing/article/')
  const title = page.locator('h1')
  const initialTop = await title.getAttribute('data-initial-top')
  expect(initialTop).not.toBeNull()
  expect((await title.boundingBox())!.y).toBeCloseTo(Number(initialTop), 0)
  await expect(page.locator('[data-contents] nav')).toBeHidden()
})

test('section links stay to the left of the first line at every width', async ({ page }) => {
  await page.goto('/writing/article/')
  const heading = page.locator('#post-body h2').first()
  const link = page.locator('[data-section-link]').first()
  await heading.evaluate((heading) => {
    heading.textContent = 'Building a toolkit for automated checks'
  })
  for (const width of [320, 390, 720, 1280]) {
    await page.setViewportSize({ width, height: 760 })
    const title = (await heading.boundingBox())!
    const box = (await link.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(title.x + 0.1)
    expect(box.width).toBeGreaterThanOrEqual(32)
    expect(box.y).toBeCloseTo(title.y, 0)
    if (width < 720) expect(title.height).toBeGreaterThan(box.height)
  }
})

test('the selected section stays active when several links scroll to the bottom', async ({
  page,
}) => {
  for (const width of [820, 1440]) {
    await page.setViewportSize({ width, height: 1180 })
    await page.goto('/writing/article/#render-the-page')
    const nav = page.locator('[data-contents]')
    const current = nav.locator('[aria-current="location"]')
    await expect(current).toHaveText('Render the page')
    for (const name of ['Check the result', 'Render the page']) {
      if (width < 1150) await nav.locator('summary').press('Enter')
      await nav.getByRole('link', { name }).press('Enter')
      await expect(page.locator('h2:target')).toHaveText(name)
      await expect(current).toHaveText(name)
      if (width < 1150) await expect(nav.locator('summary')).toHaveText(name)
    }
  }
})

test('article contents, examples and captions are accessible from the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const title = 'Building in two steps'
  const link = page
    .getByRole('heading', { name: title })
    .getByRole('link', { name: title, exact: true })
  await expect(link).toHaveText(title)
  await expect(page.getByRole('listitem').filter({ has: link })).toContainText('Builds')
  await link.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A two-step build')
  await expect(page.getByRole('list', { name: 'Topics' }).getByRole('listitem')).toHaveText([
    'Builds',
    'HTML',
  ])
  await expect(page.locator('article')).toContainText('1 min read')
  await expect(page.locator('article')).not.toContainText('Anton Zhedik')
  await expect(page.locator('#post-body figure figcaption')).toHaveText(
    'The build turns one file into a page.',
  )
  await expect(page.getByRole('img', { name: 'A source file points to a page.' })).toBeVisible()
  const contents = page.getByRole('navigation', { name: 'In this article' })
  const renderSection = contents.getByRole('link', { name: 'Render the page' })
  await expect(contents).toBeHidden()
  const contentsToggle = page.locator('[data-contents] > summary')
  await expect(contentsToggle).toHaveText('In this article')
  await contentsToggle.press('Enter')
  await expect(renderSection).toBeVisible()
  await renderSection.press('Escape')
  await expect(contents).toBeHidden()
  await expect(contentsToggle).toBeFocused()
  await contentsToggle.press('Space')
  await renderSection.press('Enter')
  await expect(page).toHaveURL(/#render-the-page$/)
  await expect(contents).toBeHidden()
  await expect(contentsToggle).toHaveText('Render the page')
  await expect(contentsToggle).toBeInViewport()
  await expect(page.locator('[data-highlight]')).toHaveText('render(input)')
  await expect(page.locator('[data-toolbar]')).toContainText('build.ts')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value
        },
      },
    })
  })
  await page.getByRole('button', { name: 'Copy code' }).press('Enter')
  await expect(page.locator('body')).toHaveAttribute(
    'data-copied',
    'const input = "Hello"\nrender(input)',
  )
  await page.getByRole('link', { name: 'Link to Check the result' }).press('Enter')
  const sectionURL = new URL('#check-the-result', page.url()).href
  await expect(page).toHaveURL(sectionURL)
  await expect(page.locator('body')).toHaveAttribute('data-copied', sectionURL)
  await expect(page.getByRole('status')).toHaveText('Section link copied')
  await expect(
    page.getByRole('heading', { name: 'Check the result', exact: true }),
  ).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Link to Check the café example' })).toHaveCount(0)
})

test('the sidebar tracks the section while reading and after resizing', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 480 })
  await page.goto('/writing/article/')
  const toggle = page.locator('[data-contents] > summary')
  const contents = page.getByRole('navigation', { name: 'In this article' })
  await expect(contents).toBeHidden()

  await page.setViewportSize({ width: 1440, height: 480 })
  await expect(toggle).toBeHidden()
  await expect(contents).toBeVisible()
  const current = contents.locator('[aria-current="location"]')
  await expect(current).toHaveText('Choose an input')
  const body = page.locator('#post-body')
  const column = await body.boundingBox()
  const sidebar = await contents.boundingBox()
  expect(sidebar!.x).toBeGreaterThan(column!.x + column!.width)

  await body
    .getByRole('heading', { name: 'Render the page' })
    .evaluate((heading) => heading.scrollIntoView())
  await expect(current).toHaveText('Render the page')
  await expect(current).toBeInViewport()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(current).toHaveText('Check the result')
  await contents.getByRole('link', { name: 'Choose an input' }).press('Enter')
  await expect(current).toHaveText('Choose an input')
  await expect(page.locator('h2:target')).toHaveText('Choose an input')

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(toggle).toBeVisible()
  await expect(contents).toBeHidden()
})

test.describe('touch navigation', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 640 } })
  test('section links still work when clipboard access is denied', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('Clipboard access denied')) },
      })
    })
    await page.goto('/writing/article/')
    const toggle = page.locator('[data-contents] > summary')
    await toggle.tap()
    const nav = page.getByRole('navigation', { name: 'In this article' })
    await nav.getByRole('link', { name: 'Render the page' }).tap()
    await expect(nav).toBeHidden()
    await expect(toggle).toHaveText('Render the page')
    const trail = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(trail.getByText('/', { exact: true })).toBeVisible()
    const trailBox = await trail.boundingBox()
    const toggleBox = await toggle.boundingBox()
    expect(toggleBox!.x).toBeGreaterThan(trailBox!.x + trailBox!.width)
    expect(Math.abs(toggleBox!.y - trailBox!.y)).toBeLessThan(4)
    await page.getByRole('link', { name: 'Link to Check the result' }).tap()
    await expect(page).toHaveURL(/#check-the-result$/)
    await expect(page.getByRole('status')).toHaveText('Copy the section link from the address bar')
    await expect(page.locator('h2:target')).toHaveText('Check the result')
  })
})

test('an external article link opens a new tab and preserves existing link relations', async ({
  page,
}) => {
  const guideURL = 'https://example.com/guide'
  await page.context().route(guideURL, (route) => route.fulfill({ body: 'Example guide' }))
  await page.goto('/writing/article/')
  await expect(page.getByRole('link', { name: 'reference' })).toHaveAttribute('rel', /\bnofollow\b/)
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('link', { name: 'example guide' }).click(),
  ])
  await expect(popup).toHaveURL(guideURL)
  await expect(page).toHaveURL('/writing/article/')
})
