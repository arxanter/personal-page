import { test, expect } from '@playwright/test'

for (const width of [390, 1280]) {
  test('reader journey at ' + width + 'px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Anton Zhedik')
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.locator('#intro')).toContainText('Lead Engineer on Manychat’s platform team')
    await expect(page.locator('#intro a').first()).toHaveAttribute('href', '/writing/')
    await expect(page.locator('#intro a').last()).toHaveAttribute('href', '/reading/')
    const contacts = page.locator('#contacts a')
    await expect(contacts).toHaveText(['GitHub', 'LinkedIn', 'contact@arxanter.com'])
    await expect(contacts.last()).toHaveAttribute('href', 'mailto:contact@arxanter.com')
    await expect(page.locator('#consulting a')).toHaveAttribute(
      'href',
      /^mailto:contact@arxanter\.com\?/,
    )
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: /Source on GitHub/ }),
    ).toHaveAttribute('href', 'https://github.com/arxanter/personal-page')
    const play = page.getByRole('button', { name: 'Play animation' })
    await play.click()
    await page.getByRole('button', { name: 'Pause animation' }).click()
    const count = await page.locator('#slides article').count()
    await expect(page.locator('#position')).toHaveText('1 / ' + count)
    await page.getByRole('button', { name: 'Next book' }).click()
    await expect(page.locator('#position')).toHaveText('2 / ' + count)
    await page.getByRole('button', { name: 'Next book' }).press('ArrowLeft')
    await expect(page.locator('#position')).toHaveText('1 / ' + count)
    const bookLink = page.getByRole('link', { name: /View in reading log/ })
    const href = await bookLink.getAttribute('href')
    await bookLink.click()
    await expect(page).toHaveURL(href!)
    const years = await page.locator('main h2').allTextContents()
    expect(years).toEqual([...years].sort().reverse())
    await page.getByRole('navigation').getByText('Writing').click()
    await page.getByRole('button', { name: 'Notes', exact: true }).click()
    await expect(page.locator('#archive a[data-kind=article]:visible')).toHaveCount(0)
    await page.locator('#archive a[data-kind]:visible').first().click()
    await expect(page.getByRole('link', { name: /Read the original/ })).toHaveCount(0)
    await page.getByText('← All writing').click()
    await page.getByRole('button', { name: 'Articles' }).click()
    await expect(page.locator('#archive a[data-kind=note]:visible')).toHaveCount(0)
    const post = page.locator('#archive a[data-kind=article]')
    const cover = await post.locator('img').getAttribute('src')
    await post.click()
    await expect(page.getByRole('link', { name: /Read the original/ })).toHaveAttribute(
      'href',
      'https://example.com/article',
    )
    await expect(page.locator('article figure img')).toHaveAttribute('src', cover!)
    await expect(page.locator('#post-body img')).toBeVisible()
    await page.getByText('Read next').click()
    await expect(page.locator('#post-body')).toBeVisible()
    expect(errors).toEqual([])
  })
}
test('the career preview types on entry and can be opened immediately', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const excerpt = page.locator('#career-excerpt')
  const toggle = page.locator('#career button')
  await expect(excerpt).toHaveAttribute('data-typing', 'waiting')
  await expect(toggle).toHaveAccessibleName('Read the full story')
  await toggle.scrollIntoViewIfNeeded()
  await expect(excerpt).toHaveAttribute('data-typing', 'running')
  const buttonTop = () => toggle.evaluate((el: HTMLButtonElement) => el.offsetTop)
  const top = await buttonTop()
  const clip = () => excerpt.evaluate((el) => getComputedStyle(el).clipPath)
  await expect.poll(clip).not.toBe(await clip())
  expect(await buttonTop()).toBe(top)
  await toggle.press('Enter')
  await expect(toggle).toHaveAccessibleName('Show less')
  await expect(excerpt).toHaveCSS('clip-path', 'none')
  await expect(page.locator('#career-story')).toHaveAttribute('aria-hidden', 'false')
  await toggle.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(excerpt).not.toHaveAttribute('data-typing')
})

test('reduced motion shows a static career preview with two fading lines', async ({ page }) => {
  await page.goto('/#experience')
  const excerpt = page.locator('#career-excerpt')
  const rest = page.locator('#career-story')
  await expect(excerpt).toHaveCSS('clip-path', 'none')
  const lines = () =>
    rest.evaluate((el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))
  expect(await lines()).toBeCloseTo(2, 1)
  await page.getByRole('button', { name: 'Read the full story' }).click()
  expect(await lines()).toBeGreaterThan(2)
})

test('engineering guides keep the last selection on top and the tabs in place', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#experience')
  const guides = page.getByRole('radiogroup', { name: 'Engineering guides' })
  const tabs = guides.locator('label')
  const stack = () =>
    guides
      .locator('[data-guide]')
      .evaluateAll((sheets) =>
        sheets
          .sort((a, b) => Number(getComputedStyle(b).zIndex) - Number(getComputedStyle(a).zIndex))
          .map((sheet) => sheet.getAttribute('data-guide')),
      )
  const positions = () =>
    tabs.evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect().x))
  const initial = await positions()
  await expect(guides.locator('dt:visible')).toHaveText([
    'Architecture',
    'Code style',
    'Observability',
  ])
  for (const topic of ['Guides', 'Agreements']) {
    await tabs.filter({ hasText: topic }).click()
  }
  await expect.poll(stack).toEqual(['Agreements', 'Guides', 'Standards'])
  await expect(guides.getByRole('radio', { name: 'Agreements' })).toBeChecked()
  await expect(guides.locator('dt:visible')).toHaveText([
    'Testing',
    'Releases',
    'Technical decisions',
  ])
  await guides.getByRole('radio', { name: 'Agreements' }).press('ArrowRight')
  await expect.poll(stack).toEqual(['Guides', 'Agreements', 'Standards'])
  await expect(guides.locator('dt:visible')).toHaveText(['Tools and libraries', 'AI skills'])
  expect(await positions()).toEqual(initial)
})

test('navigation and reading work without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await page.goto('/')
  await expect(page.locator('#still')).toBeVisible()
  await expect(page.locator('#career button')).toBeHidden()
  await expect(page.locator('#career-story')).not.toHaveAttribute('aria-hidden')
  expect(
    await page.locator('#career-story').evaluate((el) => el.scrollHeight <= el.clientHeight),
  ).toBe(true)
  const guides = page.getByRole('radiogroup', { name: 'Engineering guides' })
  const topics = guides.getByRole('radio')
  await expect(topics.first()).toBeChecked()
  await topics.first().press('ArrowRight')
  await expect(topics.nth(1)).toBeChecked()
  await expect(guides.locator('dl:visible')).toHaveCount(1)
  await expect(guides.getByText('Releases', { exact: true })).toBeVisible()
  const stack = page.locator('#experience details')
  const toggle = stack.locator('summary')
  await expect(stack.locator('dl')).toBeHidden()
  await toggle.press('Enter')
  await expect(stack.locator('dl')).toBeVisible()
  await toggle.press('Space')
  await expect(stack.locator('dl')).toBeHidden()
  await page.getByRole('link', { name: 'All writing →' }).click()
  await page.getByText('A two-step build', { exact: true }).click()
  await expect(page.locator('#post-body')).toContainText('Start with a source file')
  await page.close()
})
test('no horizontal overflow or broken media', async ({ page }) => {
  for (const path of [
    '/',
    '/writing/',
    '/writing/article/',
    '/writing/note/',
    '/reading/',
    '/studio/',
  ]) {
    await page.goto(path)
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
