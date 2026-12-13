import assert from 'node:assert/strict'
import test from 'node:test'

import { match, matchDuration, rallies, ballRadius } from '../src/skyline/volleyball/simulation.ts'

await test('two pairs stay on their own sides, track the ball and take different shots', () => {
  let previous = match(0)
  const actions = new Set(),
    contacts = new Set(),
    crossings = []
  for (let i = 1; i <= Math.ceil(matchDuration * 100); i++) {
    const current = match(i / 100)
    assert.equal(current.players.length, 4)
    for (const p of current.players) {
      assert.ok(p.id < 2 ? p.x < 0 : p.x > 0)
      assert.ok(Math.abs(p.z) <= 1)
      assert.ok(Math.abs(p.x - previous.players[p.id].x) < 1)
      if (p.effort > 0.98) {
        actions.add(p.action)
        if (p.action !== 'block') contacts.add(p.id)
      }
    }
    const { ball } = current
    assert.ok(ball.h >= ballRadius)
    if (ball.alpha > 0 && previous.ball.alpha > 0) {
      assert.ok(Math.abs(ball.x - previous.ball.x) < 1.1)
      if (ball.x * previous.ball.x < 0) {
        assert.ok(ball.h - ballRadius > 17, 'the whole ball must clear the top tape')
        crossings.push(Math.round(Math.abs(ball.x - previous.ball.x) * 100))
      }
    }
    previous = current
  }
  assert.equal(contacts.size, 4)
  for (const action of ['serve', 'pass', 'dig', 'set', 'spike', 'cut', 'block'])
    assert.ok(actions.has(action))
  assert.ok(new Set(crossings).size >= 4)
})

await test('each set of six rallies is distinct, and the winner serves next', () => {
  const signatures = rallies.map((rally) => rally.map((hit) => hit.move).join('/'))
  for (let i = 0; i < rallies.length; i++) {
    const current = rallies[i],
      next = (i + 1) % rallies.length
    if (i % 6 === 0) assert.equal(new Set(signatures.slice(i, i + 6)).size, 6)
    assert.notEqual(signatures[i], signatures[next])
    assert.equal(current.at(-1).move, 'sand')
    assert.equal(rallies[next][0].move, 'serve')
    assert.equal(rallies[next][0].player >= 2, current.at(-1).landing[0] < 0)
  }
})
