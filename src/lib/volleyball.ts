// Court coordinates are relative to the net. Depth ranges from -1 (back) to 1 (front).
// Slightly smaller than a player's head, still readable against the net.
export const ballRadius = 1.55
type Spot = [x: number, depth: number]
type Move = 'serve' | 'pass' | 'set' | 'spike' | 'cut' | 'dig' | 'block' | 'sand'
type Contact = {
  after: number
  move: Move
  player: number
  positions: [Spot, Spot, Spot, Spot]
  chase?: number
  block?: number
  landing?: Spot
}

// The winner serves the next point. Each entry gives the time from the previous touch.
const counter: Contact[] = [
  {
    after: 0,
    move: 'serve',
    player: 0,
    positions: [
      [-62, 0.46],
      [-11, -0.28],
      [31, -0.5],
      [39, 0.46],
    ],
  },
  {
    after: 1.16,
    move: 'pass',
    player: 3,
    positions: [
      [-37, 0.32],
      [-8, 0.04],
      [21, -0.37],
      [45, 0.71],
    ],
  },
  {
    after: 1.19,
    move: 'set',
    player: 2,
    positions: [
      [-35, -0.19],
      [-6, 0.3],
      [13, -0.23],
      [30, 0.52],
    ],
  },
  {
    after: 1.04,
    move: 'spike',
    player: 3,
    block: 1,
    positions: [
      [-42, -0.45],
      [-5, 0.54],
      [30, -0.27],
      [9, 0.55],
    ],
  },
  {
    after: 0.66,
    move: 'dig',
    player: 0,
    positions: [
      [-49, -0.65],
      [-9, 0.33],
      [31, -0.2],
      [11, 0.51],
    ],
  },
  {
    after: 1.27,
    move: 'set',
    player: 1,
    positions: [
      [-29, -0.48],
      [-16, 0.3],
      [14, -0.38],
      [30, 0.38],
    ],
  },
  {
    after: 1.13,
    move: 'cut',
    player: 0,
    block: 2,
    positions: [
      [-10, -0.44],
      [-29, 0.3],
      [5, -0.51],
      [42, 0.36],
    ],
  },
  {
    after: 0.89,
    move: 'sand',
    player: -1,
    landing: [21, 0.77],
    positions: [
      [-12, -0.33],
      [-29, 0.23],
      [10, -0.29],
      [31, 0.67],
    ],
  },
]
const sideOut: Contact[] = [
  {
    after: 0,
    move: 'serve',
    player: 0,
    positions: [
      [-63, -0.43],
      [-13, 0.52],
      [39, -0.56],
      [32, 0.38],
    ],
  },
  {
    after: 1.31,
    move: 'pass',
    player: 2,
    positions: [
      [-39, 0.29],
      [-8, -0.25],
      [32, -0.72],
      [22, 0.36],
    ],
  },
  {
    after: 1.02,
    move: 'set',
    player: 3,
    positions: [
      [-41, 0.46],
      [-7, -0.39],
      [25, -0.66],
      [12, 0.34],
    ],
  },
  {
    after: 0.94,
    move: 'spike',
    player: 2,
    block: 1,
    positions: [
      [-34, 0.53],
      [-5, -0.45],
      [8, -0.67],
      [23, 0.36],
    ],
  },
  {
    after: 0.69,
    move: 'sand',
    player: -1,
    landing: [-54, -0.74],
    positions: [
      [-44, 0.04],
      [-8, -0.37],
      [11, -0.65],
      [25, 0.32],
    ],
  },
]

// The blocker meets the attack just above the tape and turns it back into the open court.
const stuffBlock: Contact[] = [
  {
    after: 0,
    move: 'serve',
    player: 0,
    positions: [
      [-62, 0.13],
      [-10, -0.1],
      [39, -0.55],
      [31, 0.44],
    ],
  },
  {
    after: 1.25,
    move: 'pass',
    player: 3,
    positions: [
      [-40, -0.2],
      [-7, 0.2],
      [26, -0.33],
      [28, 0.65],
    ],
  },
  {
    after: 0.96,
    move: 'set',
    player: 2,
    positions: [
      [-44, -0.45],
      [-6, 0.48],
      [13, -0.41],
      [22, 0.55],
    ],
  },
  {
    after: 1.02,
    move: 'spike',
    player: 3,
    positions: [
      [-42, -0.33],
      [-5, 0.47],
      [22, -0.48],
      [9, 0.4],
    ],
  },
  {
    after: 0.12,
    move: 'block',
    player: 1,
    positions: [
      [-41, -0.32],
      [-5, 0.47],
      [23, -0.47],
      [9, 0.4],
    ],
  },
  {
    after: 0.65,
    move: 'sand',
    player: -1,
    landing: [14, -0.28],
    positions: [
      [-34, -0.32],
      [-6, 0.47],
      [20, -0.41],
      [11, 0.27],
    ],
  },
]

// A short serve drops in front of the receiver. The late lunge misses the ball.
const ace: Contact[] = [
  {
    after: 0,
    move: 'serve',
    player: 0,
    positions: [
      [-62, -0.38],
      [-10, 0.28],
      [43, -0.44],
      [41, 0.62],
    ],
  },
  {
    after: 1.41,
    move: 'sand',
    player: -1,
    landing: [28, 0.85],
    positions: [
      [-43, -0.13],
      [-9, 0.33],
      [32, -0.28],
      [37, 0.77],
    ],
    chase: 3,
  },
]

// The pass drifts tight to the net. The partner attacks the second ball.
const onTwo: Contact[] = [
  {
    after: 0,
    move: 'serve',
    player: 0,
    positions: [
      [-64, 0.62],
      [-15, -0.4],
      [36, -0.56],
      [38, 0.52],
    ],
  },
  {
    after: 1.25,
    move: 'pass',
    player: 2,
    positions: [
      [-39, 0.32],
      [-13, -0.32],
      [41, -0.64],
      [23, 0.26],
    ],
  },
  {
    after: 1.12,
    move: 'cut',
    player: 3,
    positions: [
      [-33, 0.57],
      [-9, 0.1],
      [29, -0.46],
      [9, 0.23],
    ],
  },
  {
    after: 1.08,
    move: 'sand',
    player: -1,
    landing: [-42, -0.8],
    positions: [
      [-41, -0.26],
      [-13, -0.18],
      [25, -0.28],
      [12, 0.2],
    ],
    chase: 0,
  },
]

// Short cut, running save, high transition set and another counter down the line.
const scramble: Contact[] = [
  {
    after: 0,
    move: 'serve',
    player: 0,
    positions: [
      [-61, 0.24],
      [-14, -0.38],
      [34, -0.53],
      [37, 0.5],
    ],
  },
  {
    after: 1.21,
    move: 'pass',
    player: 2,
    positions: [
      [-41, 0.23],
      [-8, -0.4],
      [44, -0.7],
      [26, 0.3],
    ],
  },
  {
    after: 1.32,
    move: 'set',
    player: 3,
    positions: [
      [-34, 0.19],
      [-6, -0.38],
      [28, -0.48],
      [15, 0.4],
    ],
  },
  {
    after: 1.08,
    move: 'cut',
    player: 2,
    block: 1,
    positions: [
      [-28, 0.65],
      [-5, -0.4],
      [9, -0.35],
      [27, 0.34],
    ],
  },
  {
    after: 0.89,
    move: 'dig',
    player: 0,
    positions: [
      [-20, 0.85],
      [-8, -0.17],
      [16, -0.14],
      [31, 0.4],
    ],
  },
  {
    after: 1.31,
    move: 'set',
    player: 1,
    positions: [
      [-27, 0.67],
      [-11, -0.44],
      [7, 0.39],
      [39, -0.55],
    ],
  },
  {
    after: 0.98,
    move: 'spike',
    player: 0,
    block: 2,
    positions: [
      [-8, 0.58],
      [-23, -0.27],
      [5, 0.49],
      [44, -0.5],
    ],
  },
  {
    after: 0.71,
    move: 'dig',
    player: 3,
    positions: [
      [-12, 0.4],
      [-28, -0.36],
      [10, 0.27],
      [51, -0.82],
    ],
  },
  {
    after: 1.42,
    move: 'set',
    player: 2,
    positions: [
      [-10, -0.27],
      [-34, 0.36],
      [18, 0.33],
      [31, -0.64],
    ],
  },
  {
    after: 1.13,
    move: 'spike',
    player: 3,
    block: 0,
    positions: [
      [-5, -0.49],
      [-38, 0.5],
      [28, 0.35],
      [10, -0.76],
    ],
  },
  {
    after: 0.76,
    move: 'sand',
    player: -1,
    landing: [-51, -0.88],
    positions: [
      [-9, -0.37],
      [-44, -0.12],
      [23, 0.45],
      [13, -0.61],
    ],
  },
]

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

// Two different orders, each containing all six plays. Rotate the court only
// when the receiving pair wins, so the winner always takes the next serve.
const order = [
  counter,
  ace,
  onTwo,
  stuffBlock,
  scramble,
  sideOut,
  scramble,
  stuffBlock,
  ace,
  sideOut,
  counter,
  onTwo,
]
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
