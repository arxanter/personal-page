import { order, type Spot, type Move, type Contact } from './rallies.ts'

// Slightly smaller than a player's head, still readable against the net.
export const ballRadius = 1.55
function changeEnds(point: Contact[]): Contact[] {
  const rotate = ([x, z]: Spot): Spot => [-x, -z]
  return point.map((c) => ({
    after: c.after,
    move: c.move,
    player: c.player < 0 ? -1 : (c.player + 2) % 4,
    block: c.block === undefined ? undefined : (c.block + 2) % 4,
    chase: c.chase === undefined ? undefined : (c.chase + 2) % 4,
    landing: c.landing && rotate(c.landing),
    positions: [
      rotate(c.positions[2]),
      rotate(c.positions[3]),
      rotate(c.positions[0]),
      rotate(c.positions[1]),
    ],
  }))
}

const reach = {
  serve: [3, 19],
  pass: [5, 8],
  set: [1, 16.7],
  spike: [3.5, 22],
  block: [3.8, 20.8],
  cut: [3, 21],
  dig: [7, 4.5],
}
function contactPoint(c: Contact) {
  if (c.move === 'sand') return { x: c.landing![0], z: c.landing![1], h: ballRadius }
  const [x, z] = c.positions[c.player]
  const [forward, h] = reach[c.move]
  return { x: x + (c.player < 2 ? forward : -forward), z, h }
}

let rightServes = false
export const rallies = order.map((play) => {
  const rally = rightServes ? changeEnds(play) : play
  rightServes = rally.at(-1)!.landing![0] < 0
  return rally
})

let elapsed = 0
const timeline = rallies.flatMap((point) =>
  point.map((c) => {
    elapsed += c.after
    const time = elapsed
    if (c.move === 'sand') elapsed += 3.8
    return { ...c, time, ball: contactPoint(c) }
  }),
)
export const matchDuration = elapsed
const clamp = (v: number) => Math.max(0, Math.min(1, v))
function ease(v: number) {
  const u = clamp(v)
  return u * u * (3 - 2 * u)
}
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

export function match(seconds: number) {
  const t = seconds % matchDuration
  const i = timeline.findLastIndex((c) => c.time <= t)
  const a = timeline[i],
    b = timeline[(i + 1) % timeline.length]
  const duration = (b.time || matchDuration) - a.time
  const dt = t - a.time
  const u = dt / duration
  const reset = a.move === 'sand'
  const candidates = [
    timeline[(i + timeline.length - 1) % timeline.length],
    a,
    b,
    timeline[(i + 2) % timeline.length],
  ]
  const players = a.positions.map(([x, z], id) => {
    const [tx, tz] = b.positions[id]
    const run = reset ? ease((u - 0.08) / 0.74) : ease((u - 0.06) / 0.88)
    const distance = Math.hypot(tx - x, (tz - z) * 19)
    // Search across both sides of the contact. A quick block can follow a spike
    // while the hitter is still airborne and the blocker is already rising.
    let action: Move | 'ready' = 'ready'
    let since = 1
    for (const c of candidates) {
      if (c.player !== id && c.block !== id && c.chase !== id) continue
      let delta = t - c.time
      if (delta > matchDuration / 2) delta -= matchDuration
      if (delta < -matchDuration / 2) delta += matchDuration
      if (Math.abs(delta) >= Math.abs(since)) continue
      action = c.player === id ? c.move : c.chase === id ? 'dig' : 'block'
      since = delta
    }
    const jump = action === 'spike' || action === 'cut' || action === 'block' || action === 'serve'
    const effort = 1 - ease(Math.abs(since) / (jump ? 0.35 : 0.31))
    const lift = jump
      ? Math.max(0, 1 - (since / 0.29) ** 2) *
        (action === 'serve' ? 2.8 : action === 'cut' ? 4.6 : 5.7)
      : 0
    const steps = Math.max(1, Math.round(distance / 9))
    const stride = Math.sin(steps * run * Math.PI) * Math.min(1, distance / 5)
    const hold =
      reset && b.player === id
        ? ease((dt - 1.6) / 0.4) * (1 - ease((dt - duration + 0.92) / 0.32))
        : 0
    return {
      x: lerp(x, tx, run),
      z: lerp(z, tz, run),
      id,
      action,
      effort,
      lift,
      stride,
      since,
      hold,
    }
  })
  let ball
  if (!reset) {
    // Constant acceleration between contacts. Time of flight controls both speed and apex.
    ball = {
      x: lerp(a.ball.x, b.ball.x, u),
      z: lerp(a.ball.z, b.ball.z, u),
      h: lerp(a.ball.h, b.ball.h, u) + 31 * dt * (duration - dt),
      alpha: 1,
    }
  } else if (dt < 1.3) {
    const bounce = Math.min(dt, 0.58)
    ball = {
      x: a.ball.x + Math.sign(a.ball.x) * 7 * (1 - Math.exp(-dt * 2)),
      z: a.ball.z,
      h: ballRadius + 31 * bounce * (0.58 - bounce),
      alpha: 1 - ease((dt - 0.7) / 0.6),
    }
  } else {
    // A new ball appears in the server's hand, then lifts into the toss.
    const server = players[b.player]
    const toss = clamp((dt - duration + 0.92) / 0.92)
    ball = {
      x: server.x + Math.sign(-server.x) * 3,
      z: server.z,
      h: 9 + 10 * toss + 26 * toss * (1 - toss),
      alpha: ease((dt - 2) / 0.4),
    }
  }
  return { players, ball }
}
