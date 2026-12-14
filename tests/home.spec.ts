import { test, expect } from '@playwright/test'

test('home introduces the author and links to the archives and contacts', async ({ page }) => {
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
  await expect(excerpt).toHaveCSS('clip-path', 'none')
  await expect(page.locator('#career-story')).toHaveAttribute('aria-hidden', 'false')
  await toggle.click()
  await expect(excerpt).not.toHaveAttribute('data-typing')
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
      if (reducedMotion === 'reduce') {
        await expect(page.locator('#career-excerpt')).toHaveCSS('clip-path', 'none')
        const lines = await story.evaluate(
          (el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
        )
        expect(lines).toBeCloseTo(2, 1)
      }
      await toggle.press('Enter')
      await expect(toggle).toHaveAccessibleName('Show less')
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(story).toBeFocused()
      await expect(story.locator('p').first()).toBeInViewport({ ratio: 0.99 })
      await expect.poll(() => story.evaluate((el) => el.clientHeight >= el.scrollHeight)).toBe(true)
      const belowText = async () => {
        const [button, text] = await Promise.all([toggle.boundingBox(), story.boundingBox()])
        return Math.round(button!.y) >= Math.round(text!.y + text!.height)
      }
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
