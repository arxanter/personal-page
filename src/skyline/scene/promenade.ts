import { cols, dx, width, cycleDivider, laneWidth, walkwayY } from './geometry.ts'
import type { Letter } from './palette.ts'

// Day and night inks for paths shared with the static SVG.
export const promenade = [
  { d: `M0 ${cycleDivider}H480`, size: 2 * laneWidth, day: '#b5ced0', night: '#456783' },
  { d: `M0 ${walkwayY}H480`, size: 12, day: '#eee4d3', night: '#a8b8c5' },
  { d: 'M0 234H480M0 246H480', size: 0.95, day: '#b69f83', night: '#758da3' },
  { d: 'M0 233H480', size: 0.8, day: '#fcfaf5', night: '#cbdee0' },
]

export function pavingDetails(
  letter: Letter,
  joint: (x: number, y: number, skew: number, color: string) => void,
  mix: (day: string, night: string) => string = (day) => day,
) {
  const paint = mix('#fdfbf4', '#92b6c4')
  const grout = mix('#d1c2a9', '#93a7b7')
  for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) * dx
    if (i % 4 < 2) letter('━', x, cycleDivider, paint)
    letter('─', x, walkwayY, grout)
  }
  // Stagger the two rows of slabs. Project each joint from the centre of the skyline.
  for (let i = 0; i <= cols; i += 3) {
    const x = i * dx
    const offset = i % 6 === 0 ? -3 : 3
    const skew = (x - width / 2) / 170
    joint(x + offset * skew, walkwayY + offset, skew, grout)
  }
}

export function gym(letter: Letter, opacity = 1) {
  function steel(ch: string, x: number, y: number) {
    letter(ch, x, y, '#47617b', opacity)
  }
  // Match the hand grips and pedal positions in beach.ts.
  const bar = '#c94a25'
  for (const x of [106, 114, 126]) {
    steel('|', x, 257.5)
    steel('|', x, 252)
    if (x !== 106) steel('|', x, 247)
  }
  for (let x = 107.5; x < 114; x += 2.5) letter('═', x, 249, bar, opacity)
  for (let x = 115.5; x < 126; x += 3) letter('═', x, 244, bar, opacity)
  for (let x = 138; x <= 150; x += 3) steel('━', x, 260)
  steel('━', 140, 252)
  steel('\\', 141.5, 254)
  steel('/', 141.5, 258)
  steel('─', 144.4, 256)
  steel('O', 147.6, 256.7)
  steel('/', 149, 252.5)
  steel('━', 149, 250)
}

export function volleyballNet(letter: Letter, opacity = 1) {
  for (const x of [1.75, 5.25, 8.75, 12.25]) {
    letter('┼', x, 3.8, '#53748b', opacity)
    letter('─', x, 6.5, '#53748b', opacity)
    letter('═', x, 0, '#cf4a20', opacity)
  }
  for (const x of [0, 14]) {
    for (let y = 1; y <= 14.5; y += 4.5) letter('|', x, y, '#244968', opacity)
  }
}
