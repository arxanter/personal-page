import assert from 'node:assert/strict'
import { test } from 'node:test'

import { architecture } from '../src/skyline/scene/architecture.ts'
import { barcelonaTime, lightAt } from '../src/skyline/scene/daylight.ts'
import { dx, dy, landmarks, moonRadius } from '../src/skyline/scene/geometry.ts'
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

await test('the crescent rises behind the hills and clears the TV tower', () => {
  const { city, skyOnly } = architecture()
  const tower = city.filter((g) => g.distant && g.tone !== 'haze' && g.tone !== 'foothills')
  assert.ok(tower.length > 0)
  let total = 0
  disk(() => total++, 0, 0, moonRadius, '#fff', true)
  for (const date of ['2026-06-21', '2026-12-21']) {
    const day = barcelonaTime(new Date(date + 'T12:00Z'))
    const duration = 1440 - day.sunset + day.sunrise
    let peak = { moonX: 0, moonY: Infinity }
    let previous = lightAt(day.sunset, day)
    for (let elapsed = 0; elapsed < duration; elapsed++) {
      const minute = (day.sunset + elapsed) % 1440
      const current = lightAt(minute, day)
      const { moonX, moonY } = current
      if (moonY < peak.moonY) peak = current
      if (elapsed > 0) assert.ok(moonX > previous.moonX)
      previous = current
      for (const mast of tower) {
        assert.ok(Math.hypot(mast.x - moonX, mast.y - moonY) > moonRadius + dy)
      }
      let visible = 0
      disk(
        skyOnly(() => visible++),
        moonX,
        moonY,
        moonRadius,
        '#fff',
        true,
      )
      const phase = Math.min(elapsed, duration - elapsed) / duration
      if (phase < 0.005) assert.equal(visible, 0)
      else if (elapsed > 0.2 * duration && elapsed < 0.74 * duration) assert.equal(visible, total)
      else if (phase > 0.09 && phase < 0.11) assert.ok(visible > 0 && visible < total)
    }
    assert.ok(peak.moonX - moonRadius > (landmarks.collserola + 3) * dx)
  }
})
