import assert from 'node:assert/strict'
import test from 'node:test'

import { ridingGroups, strollingGroups } from '../src/skyline/scene/traffic.ts'

await test('bike groups range from one to four, with occasional oncoming groups', () => {
  const trips = Array.from({ length: 8 }, (_, i) => ridingGroups(i * 29 + 10))
  const sizes = new Set(trips.flat().map((group) => group.count))
  assert.deepEqual(sizes, new Set([1, 2, 3, 4]))
  assert.ok(trips.some((g) => g.length === 1))
  assert.ok(trips.some((g) => g.length === 2))
  for (const groups of trips) {
    if (groups.length === 2) assert.notEqual(groups[0].left, groups[1].left)
  }
})
await test('walkers can meet and sometimes bring dogs, night crossings are infrequent', () => {
  const phase = { ride: 0, outward: 0, returning: 0, late: 0 }
  const groups = Array.from({ length: 720 }, (_, t) => strollingGroups(t, phase))
  const day = groups.map((g) => g.filter((p) => !p.night))
  const night = groups.flat().filter((p) => p.night)
  assert.ok(day.some((g) => g.length === 2 && g[0].dog !== g[1].dog))
  assert.ok(day.some((g) => !g.length))
  assert.ok(day.flat().some((p) => !p.dog && !p.pair))
  assert.ok(day.flat().some((p) => p.pair))
  assert.ok(night.every((p) => !p.pair))
  assert.ok(night.length > 0 && night.length < 720 * 0.3)
})
