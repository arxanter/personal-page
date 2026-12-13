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

await test('the rising and setting sun pass behind the skyline', () => {
  const { city, skyOnly } = architecture()
  const day = barcelonaTime(new Date('2026-12-13T12:00Z'))
  for (const minute of [day.sunrise + 65, day.sunset - 45]) {
    const { sunX, sunY } = lightAt(minute, day)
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
      sunX,
      sunY,
      46,
      '#fff',
    )
    assert.ok(visible > 0 && visible < total)
  }
})

await test('the entire crescent clears the tower and spires throughout the night', () => {
  const { skyOnly } = architecture()
  let total = 0
  disk(() => total++, 0, 0, 29, '#fff', true)
  assert.ok(total > 0)
  for (const date of ['2026-06-21', '2026-12-21']) {
    const day = barcelonaTime(new Date(date + 'T12:00Z'))
    for (let minute = 0; minute < 1440; minute++) {
      const { night, moonX, moonY } = lightAt(minute, day)
      if (night < 0.5) continue
      let visible = 0
      disk(
        skyOnly(() => visible++),
        moonX,
        moonY,
        29,
        '#fff',
        true,
      )
      assert.equal(visible, total, date + ' at minute ' + minute)
    }
  }
})
