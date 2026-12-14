import { test, expect } from '@playwright/test'

test.use({ javaScriptEnabled: false, colorScheme: 'dark' })

test('home content and native controls work without JavaScript', async ({ page }) => {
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
})

test('readers can follow links and return home without JavaScript', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'All writing →' }).click()
  await page.getByText('A two-step build', { exact: true }).click()
  await expect(page.locator('#post-body')).toContainText('Start with a source file')
  await expect(page.getByRole('button', { name: 'Copy code' })).toHaveCount(0)
  const contents = page.getByRole('navigation', { name: 'In this article' })
  await contents.getByRole('link', { name: 'Check the result' }).press('Enter')
  await expect(page).toHaveURL(/#check-the-result$/)
  const section = page.getByRole('link', { name: 'Link to Choose an input' })
  await section.press('Enter')
  await expect(page).toHaveURL(/#choose-an-input$/)
  await page.goto('/writing/article/#check-the-caf%C3%A9-example')
  await expect(page.locator('h3:target')).toBeInViewport()
  const external = page.getByRole('link', { name: 'example guide' })
  for (const link of [external, page.getByRole('link', { name: /Read the original/ })]) {
    await expect(link).toHaveAccessibleDescription('Opens in a new tab')
  }
  await page
    .getByRole('navigation', { name: 'Breadcrumb' })
    .getByRole('link', { name: 'All writing' })
    .press('Enter')
  await expect(page).toHaveURL('/writing/')
  await page.getByRole('link', { name: '← Home' }).press('Enter')
  await expect(page).toHaveURL('/')
})

test('article pictures use the figure and text widths without JavaScript', async ({ page }) => {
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
})
