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
    const shelf = page.getByRole('region', { name: 'Reading log' })
    await expect(shelf.getByRole('link', { name: 'All books →' })).toHaveAttribute(
      'href',
      '/reading/',
    )
    const bookLink = shelf.getByRole('link', { name: 'Example volume three' })
    await expect(bookLink).toHaveAttribute('href', '/reading/#third')
    await bookLink.press('Enter')
    await expect(page).toHaveURL(/\/reading\/#third$/)
    await expect(page.locator('article:target')).toContainText('The examples work well together.')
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
      await navigation.getByRole('link', { name: /Home/ }).press('Enter')
      await expect(page).toHaveURL('/')
    }
  }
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
  const contents = page.getByRole('navigation', { name: 'In this article' })
  const renderSection = contents.getByRole('link', { name: 'Render the page' })
  await expect(contents).toBeHidden()
  const contentsToggle = page.locator('[data-contents] > summary')
  await expect(contentsToggle).toHaveText('In this article')
  expect(
    await contentsToggle.evaluate((summary) => {
      const style = getComputedStyle(summary)
      return style.getPropertyValue('user-select') || style.getPropertyValue('-webkit-user-select')
    }),
  ).toBe('none')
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
  const toggleBox = await contentsToggle.boundingBox()
  const headingBox = await page.locator('h2:target').boundingBox()
  expect(headingBox!.y).toBeGreaterThan(toggleBox!.y + toggleBox!.height)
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
  const section = page.getByRole('link', { name: 'Link to Check the result' })
  await expect(section).toHaveCSS('cursor', 'pointer')
  expect(await section.evaluate((link) => link.nextElementSibling?.textContent)).toBe(
    'Check the result',
  )
  await section.press('Enter')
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
    .locator('h2')
    .nth(1)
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
  await expect(body.locator('h2').first()).toBeVisible()
})

test('section links work on touch when clipboard access is denied', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 640 },
  })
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
  await toggle.tap()
  await expect(nav.locator('[aria-current]')).toHaveText('Render the page')
  await toggle.tap()
  await page.getByRole('link', { name: 'Link to Render the page' }).tap()
  await expect(page).toHaveURL(/#render-the-page$/)
  await expect(page.getByRole('status')).toHaveText('Copy the section link from the address bar')
  await expect(page.locator('h2:target')).toHaveText('Render the page')
  await page.close()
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

test('recent books adapt to the available width and support keyboard navigation', async ({
  page,
}) => {
  await page.goto('/#books')
  const shelf = page.getByRole('region', { name: 'Reading log' })
  const books = shelf.getByRole('article')
  const position = shelf.getByRole('status')
  const previous = shelf.getByRole('button', { name: 'Previous book' })
  const next = shelf.getByRole('button', { name: 'Next book' })
  for (const width of [1280, 961, 960, 768, 621, 620, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const count = width > 960 ? 3 : 2
    await expect(shelf.getByRole('button')).toHaveCount(count === 3 ? 0 : 2)
    await expect(books).toHaveCount(count)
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

test('compact book arrows sit beside the heading and keep large touch targets', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 640 },
  })
  await page.goto('/#books')
  const shelf = page.getByRole('region', { name: 'Reading log' })
  const heading = shelf.getByRole('heading', { level: 2 })
  const previous = shelf.getByRole('button', { name: 'Previous book' })
  const next = shelf.getByRole('button', { name: 'Next book' })
  const archive = shelf.getByRole('link', { name: 'All books →' })
  for (const width of [390, 375, 360, 320]) {
    await page.setViewportSize({ width, height: 640 })
    const boxes = await Promise.all(
      [heading, previous, next, archive].map(async (item) => (await item.boundingBox())!),
    )
    const [title, left, right, link] = boxes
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
  await page.close()
})

test('book covers and placeholders have the same 2:3 dimensions', async ({ page }) => {
  for (const path of ['/', '/reading/']) {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(path)
    const covers = page.locator('article > [data-book-cover]')
    await expect(covers).toHaveCount(3)
    for (const width of [320, 390, 620, 621, 960, 1280]) {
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

for (const width of [390, 1280]) {
  test(
    'engineering guides switch without moving tabs or the tech stack at ' + width + 'px',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto('/#experience')
      const guides = page.getByRole('radiogroup', { name: 'Engineering guides' })
      const tabs = guides.locator('label')
      const terms = guides.locator('dt:visible')
      const layout = () =>
        guides.evaluate((group) => {
          const top = group.getBoundingClientRect().top
          return {
            tabs: Array.from(group.querySelectorAll('label'), (label) => {
              const box = label.getBoundingClientRect()
              return [box.x, box.y - top, box.width, box.height]
            }),
            next: document.querySelector('#experience details')!.getBoundingClientRect().top - top,
          }
        })
      const initial = await layout()
      await expect(terms).toHaveText(['Architecture', 'Code style', 'Observability'])
      await tabs.filter({ hasText: 'Guides' }).click()
      await expect(terms).toHaveText(['Tools and libraries', 'AI skills'])
      expect(await layout()).toEqual(initial)
      await tabs.filter({ hasText: 'Agreements' }).click()
      const agreements = guides.getByRole('radio', { name: 'Agreements' })
      await expect(agreements).toBeChecked()
      await expect(terms).toHaveText(['Testing', 'Releases', 'Technical decisions'])
      await agreements.press('ArrowRight')
      await expect(guides.getByRole('radio', { name: 'Guides' })).toBeFocused()
      await expect(terms).toHaveText(['Tools and libraries', 'AI skills'])
      expect(await layout()).toEqual(initial)
    },
  )
}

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
  await expect(page.locator('#book-controls')).toBeHidden()
  await expect(page.getByRole('region', { name: 'Reading log' }).getByRole('article')).toHaveCount(
    3,
  )
  await expect(page.getByRole('link', { name: 'Example volume three' })).toHaveAttribute(
    'href',
    '/reading/#third',
  )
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
  const contents = page.getByRole('navigation', { name: 'In this article' })
  await contents.getByRole('link', { name: 'Check the result' }).press('Enter')
  await expect(page).toHaveURL(/#check-the-result$/)
  const section = page.getByRole('link', { name: 'Link to Choose an input' })
  await expect(section).toHaveCSS('cursor', 'pointer')
  await section.press('Enter')
  await expect(page).toHaveURL(/#choose-an-input$/)
  await page.goto('/writing/article/#check-the-caf%C3%A9-example')
  await expect(page.locator('h3:target')).toBeInViewport()
  const external = page.getByRole('link', { name: 'example guide' })
  for (const link of [external, page.getByRole('link', { name: /Read the original/ })]) {
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener')
    await expect(link).toHaveAccessibleDescription('Opens in a new tab')
  }
  const body = page.locator('#post-body')
  await expect(body.getByRole('link', { name: 'all writing' })).not.toHaveAttribute('target')
  await expect(body.getByRole('link', { name: 'the input' })).not.toHaveAttribute('target')
  await page
    .getByRole('navigation', { name: 'Breadcrumb' })
    .getByRole('link', { name: 'All writing' })
    .press('Enter')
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
    // With scripts disabled, Firefox can leave decode() pending after a srcset change.
    await expect
      .poll(() =>
        images.evaluateAll((nodes) =>
          nodes.map((node) => {
            const img = node as HTMLImageElement
            return img.complete && img.naturalWidth ? img.clientWidth : 0
          }),
        ),
      )
      .toEqual(width === 1280 ? [800, 700, 480] : [343, 343, 343])
  }
  await page.close()
})

test('external web links open in a new tab throughout the site', async ({ page }) => {
  for (const path of [
    '/',
    '/writing/',
    '/writing/article/',
    '/writing/output/',
    '/reading/',
    '/404/',
  ]) {
    await page.goto(path)
    const incorrect = await page.locator('a[href]').evaluateAll((anchors) =>
      anchors.flatMap((element) => {
        const link = element as HTMLAnchorElement
        const external = /^https?:$/.test(link.protocol) && link.origin !== location.origin
        const newTab = link.target === '_blank'
        return external === newTab && (!external || link.relList.contains('noopener'))
          ? []
          : [link.href]
      }),
    )
    expect(incorrect, `Link targets on ${path}`).toEqual([])
  }

  const guideURL = 'https://example.com/guide'
  await page.context().route(guideURL, (route) => route.fulfill({ body: 'Example guide' }))
  await page.goto('/writing/article/')
  await expect(page.getByRole('link', { name: 'reference' })).toHaveAttribute(
    'rel',
    'nofollow noopener',
  )
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('link', { name: 'example guide' }).click(),
  ])
  await expect(popup).toHaveURL(guideURL)
  await expect(page).toHaveURL('/writing/article/')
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
