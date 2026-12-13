import assert from 'node:assert/strict'
import { test } from 'node:test'

import { architecture } from '../src/skyline/scene/architecture.ts'
import { barcelonaTime, lightAt } from '../src/skyline/scene/daylight.ts'
import { dx, dy } from '../src/skyline/scene/geometry.ts'
import { disk } from '../src/skyline/scene/sky.ts'

await test('window lights preserve round and square panes and leave sloping roofs dark', () => {
  const windows = architecture().city.filter((glyph) => glyph.window)
  const chars = new Set(windows.map((glyph) => glyph.char))
  assert.ok(chars.has('o') && chars.has('▪'))
  assert.ok(!chars.has('/') && !chars.has('\\'))
})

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
