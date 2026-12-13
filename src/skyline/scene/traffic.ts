// Pick a starting point once per page. Motion remains continuous through clock
// changes, pauses and resizing. No random calls in the render loop.
export function traffic() {
  return {
    ride: Math.floor(Math.random() * 8) * 29 + 4 + Math.random() * 3,
    outward: Math.random() * 324,
    returning: Math.random() * 417,
    late: Math.random() * 720,
  }
}
export type Traffic = ReturnType<typeof traffic>

const sizes = [1, 3, 2, 1, 4, 2, 3, 1]
const opposite = [2, 0, 1, 1, 0, 2, 1, 0]
const speeds = [33, 38, 31, 35]

export function ridingGroups(seconds: number) {
  const trip = Math.floor(seconds / 29)
  const slot = trip % sizes.length
  const phase = seconds % 29
  const left = trip % 2 === 1
  const groups = [
    { count: sizes[slot], left, travel: phase * speeds[trip % speeds.length], shirt: trip % 4 },
  ]
  if (opposite[slot] && phase >= 7) {
    groups.push({
      count: opposite[slot],
      left: !left,
      travel: (phase - 7) * 34,
      shirt: (trip + 2) % 4,
    })
  }
  return groups
}

// Paths have unequal periods so groups can meet, pass and leave quiet gaps.
// At night a single crossing takes about a minute out of every four.
export function strollingGroups(seconds: number, phase: Traffic) {
  const out = seconds + phase.outward,
    back = seconds + phase.returning,
    late = seconds + phase.late
  return [
    {
      time: out % 108,
      dir: 1,
      pair: Math.floor(out / 108) % 3 !== 1,
      dog: Math.floor(out / 108) % 3 === 0,
      night: false,
    },
    {
      time: back % 139,
      dir: -1,
      pair: Math.floor(back / 139) % 3 === 1,
      dog: Math.floor(back / 139) % 3 === 2,
      night: false,
    },
    {
      time: late % 240,
      dir: Math.floor(late / 240) % 2 === 0 ? -1 : 1,
      pair: false,
      dog: Math.floor(late / 240) % 3 === 1,
      night: true,
    },
  ].filter((g) => g.time < (g.night ? 64 : 88))
}
