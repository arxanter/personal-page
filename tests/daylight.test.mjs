import assert from 'node:assert/strict'
import { test } from 'node:test'

import { barcelonaTime, lightAt, timeLabel } from '../src/skyline/scene/daylight.ts'

const clock = (utc) => barcelonaTime(new Date(utc))

await test('the Barcelona clock skips and repeats a local hour without moving sunrise', () => {
  for (const [day, before, after] of [
    ['2026-03-29', '01:59', '03:00'],
    ['2026-10-25', '02:59', '02:00'],
  ]) {
    const a = clock(day + 'T00:59Z')
    const b = clock(day + 'T01:00Z')
    assert.equal(timeLabel(a.minutes), before)
    assert.equal(timeLabel(b.minutes), after)
    assert.equal(a.sunrise, b.sunrise)
    assert.equal(a.sunset, b.sunset)
  }
  assert.equal(timeLabel(clock('2026-12-31T23:00Z').minutes), '00:00')
})

await test('winter and summer have different daylight hours and smooth twilight', () => {
  const winter = clock('2026-12-21T12:00Z')
  const summer = clock('2026-06-21T12:00Z')
  assert.ok(winter.sunrise > 480 && winter.sunrise < 510)
  assert.ok(winter.sunset > 1020 && winter.sunset < 1050)
  assert.ok(summer.sunrise > 360 && summer.sunrise < 390)
  assert.ok(summer.sunset > 1260 && summer.sunset < 1290)
  for (const time of [winter, summer]) {
    assert.equal(lightAt(0, time).night, 1)
    assert.equal(lightAt(720, time).night, 0)
    assert.equal(lightAt(time.sunrise, time).dusk, 1)
    assert.equal(lightAt(time.sunset, time).dusk, 1)
    let prev = lightAt(1439, time)
    for (let i = 0; i < 1440; i++) {
      const now = lightAt(i, time)
      assert.ok(Math.abs(now.night - prev.night) < 0.02)
      if (now.night > 0.5) {
        assert.ok(Math.abs(now.moonX - prev.moonX) < 1)
        assert.ok(Math.abs(now.moonY - prev.moonY) < 1)
      }
      prev = now
    }
  }
})
