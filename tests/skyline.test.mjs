import assert from 'node:assert/strict'
import { test } from 'node:test'

import { barcelonaTime, lightAt } from '../src/lib/daylight.ts'
import { architecture, disk, dx, dy } from '../src/lib/skyline.ts'

await test('the rising sun, setting sun and crescent pass behind the skyline', () => {
  const { city, skyOnly } = architecture()
  const day = barcelonaTime(new Date('2026-12-13T12:00Z'))
  for (const minute of [day.sunrise + 65, day.sunset - 45, day.sunset + 53]) {
    const { sunX, sunY, moonX, moonY, night } = lightAt(minute, day)
    const moon = night > 0.5
    let visible = 0
    let total = 0
    const draw = skyOnly((_, x, y) => {
      visible++
      assert.ok(!city.some((g) => Math.abs(g.x - x) < dx && Math.abs(g.y - y) < dy))
    })
    disk(
      (...args) => {
        total++
        draw(...args)
      },
      moon ? moonX : sunX,
      moon ? moonY : sunY,
      moon ? 29 : 46,
      '#fff',
      moon,
    )
    assert.ok(visible > 0 && visible < total)
  }
})
