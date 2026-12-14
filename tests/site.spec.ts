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
    const next = page.getByRole('button', { name: 'Next book' })
    await next.press('Enter')
    await expect(next).toBeFocused()
    await expect(page.locator('#books').getByRole('status')).toHaveText(
      'Example volume two, book 2 of ' + count,
    )
    await expect(page.locator('#position')).toHaveText('2 / ' + count)
    await page.getByRole('button', { name: 'Next book' }).press('ArrowLeft')
    await expect(page.locator('#position')).toHaveText('1 / ' + count)
    const bookLink = page.getByRole('link', { name: /View in reading log/ })
    const href = await bookLink.getAttribute('href')
    await bookLink.click()
    await expect(page).toHaveURL(href!)
    const buy = page.getByRole('link', {
      name: 'Buy the book — Example volume three (opens in a new tab)',
    })
    await expect(buy).toHaveAttribute('href', 'https://example.com/third')
    await expect(buy).toHaveAttribute('target', '_blank')
    await expect(buy).toHaveAttribute('rel', 'noopener')
    await expect(page.getByRole('complementary')).toHaveCount(0)
    const years = await page.locator('main h2').allTextContents()
    expect(years).toEqual(['2025', '2024'])
    const header = page.getByRole('banner')
    await expect(header.getByRole('link')).toHaveText(['← Home'])
    await header.getByRole('link', { name: '← Home' }).click()
    await page.getByRole('link', { name: 'All writing →' }).click()
    await expect(header.getByRole('link')).toHaveText(['← Home'])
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
    const cover = await post.locator('img').getAttribute('src')
    await post.click()
    await expect(header).toHaveCount(0)
    await expect(trail.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    await expect(page.getByRole('link', { name: /Read the original/ })).toHaveAttribute(
      'href',
      'https://example.com/article',
    )
    await expect(page.locator('article > figure img')).toHaveAttribute('src', cover!)
    await expect(page.locator('#post-body img')).toBeVisible()
    await page.getByText('Read next').click()
    await expect(page.locator('#post-body')).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('article contents, examples and captions are accessible from the keyboard', async ({
  page,
}) => {
  await page.goto('/')
  const card = page.getByRole('link', { name: 'Building in two steps' })
  await expect(card).toContainText('Builds')
  await card.press('Enter')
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
  await page.getByText('In this article', { exact: true }).press('Enter')
  await page.getByRole('link', { name: 'Render the page' }).press('Enter')
  await expect(page).toHaveURL(/#render-the-page$/)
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
})

test('a missing page offers a direct way home', async ({ page }) => {
  const response = await page.goto('/missing-page/')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found.')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.getByRole('link', { name: '← Home' }).press('Enter')
  await expect(page).toHaveURL('/')
})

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
  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Show less')
  await expect(excerpt).toHaveCSS('clip-path', 'none')
  await expect(page.locator('#career-story')).toHaveAttribute('aria-hidden', 'false')
  await toggle.click()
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

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(
    'the career button follows the story with ' + reducedMotion,
    async ({ page, browserName }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.emulateMedia({ reducedMotion })
      await page.goto('/#experience')
      const toggle = page.locator('#career button')
      const story = page.locator('#career-story')
      await toggle.press('Enter')
      await expect(toggle).toHaveAccessibleName('Show less')
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(story).toBeFocused()
      await expect(story.locator('p').first()).toBeInViewport({ ratio: 0.99 })
      await expect.poll(() => story.evaluate((el) => el.clientHeight >= el.scrollHeight)).toBe(true)
      const belowText = () =>
        toggle.evaluate(
          (el) =>
            Math.round(el.getBoundingClientRect().top) >=
            Math.round(document.getElementById('career-story')!.getBoundingClientRect().bottom),
        )
      expect(await belowText()).toBe(true)
      // On macOS, WebKit includes buttons in keyboard navigation with Option+Tab.
      const macWebKit = browserName === 'webkit' && process.platform === 'darwin'
      await page.keyboard.press(macWebKit ? 'Alt+Tab' : 'Tab')
      await expect(toggle).toBeFocused()
      await expect(toggle).toBeInViewport()
      await page.keyboard.press('Space')
      await expect(toggle).toHaveAttribute('aria-expanded', 'false')
      await expect(toggle).toBeFocused()
      await expect(toggle).toBeInViewport({ ratio: 0.99 })
      expect(await belowText()).toBe(true)
    },
  )
}

test('a compact book without artwork fits on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 366, height: 800 })
  await page.goto('/')
  const book = page.getByRole('region', { name: 'Recent books' }).getByRole('article')
  await expect(book.getByRole('heading')).toHaveText('Example volume three')
  const cover = book.locator('div[aria-hidden="true"]')
  await expect(cover).toBeVisible()
  expect(
    await cover.evaluate(
      (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
    ),
  ).toBe(true)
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

test('navigation and reading work without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(16, 25, 35)')
  await expect(page.getByRole('radiogroup', { name: 'Color theme' })).toBeHidden()
  await expect(page.locator('#still')).toBeVisible()
  const projects = page.getByRole('region', { name: 'Projects' })
  await expect(projects.getByRole('heading', { name: 'Memora', exact: true })).toBeVisible()
  await expect(projects.getByRole('link', { name: 'View Memora on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/arxanter/memora',
  )
  await expect(projects.getByRole('link', { name: 'Try Vordy' })).toHaveAttribute(
    'href',
    'https://vordy.app/en/',
  )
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
  await expect(page.getByRole('button', { name: 'Copy code' })).toHaveCount(0)
  await page.getByText('In this article', { exact: true }).press('Enter')
  await page.getByRole('link', { name: 'Check the result' }).press('Enter')
  await expect(page).toHaveURL(/#check-the-result$/)
  await page.getByRole('link', { name: 'All writing', exact: true }).press('Enter')
  await expect(page).toHaveURL('/writing/')
  await page.getByRole('link', { name: '← Home' }).press('Enter')
  await expect(page).toHaveURL('/')
  await page.close()
})
test('article pictures use the figure and text widths without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  await page.goto('/writing/output/')
  const images = page.locator('#post-body picture img')
  await expect(images).toHaveCount(3)
  await expect(images.nth(0)).toHaveAttribute('alt', 'A wide preview of the output.')
  await expect(images.nth(1)).toHaveAttribute('alt', 'The preview in the text column.')
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    const widths = await images.evaluateAll(async (nodes) =>
      Promise.all(
        nodes.map(async (node) => {
          const img = node as HTMLImageElement
          await img.decode()
          return img.clientWidth
        }),
      ),
    )
    expect(widths).toEqual(width === 1280 ? [800, 700, 480] : [343, 343, 343])
  }
  await page.close()
})

test('no horizontal overflow or broken media', async ({ page }) => {
  for (const path of [
    '/',
    '/writing/',
    '/writing/article/',
    '/writing/output/',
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
