import { cols, dx, hash, landmarks, width, shoreline } from './geometry.ts'
import type { Letter } from './palette.ts'

// Negative space on the upper right turns the same disk into a crescent.
export function disk(letter: Letter, x: number, y: number, r: number, color: string, moon = false) {
  for (let dy = -r; dy <= r; dy += 4.5) {
    for (let dx = -r; dx <= r; dx += 3.25) {
      if (dx * dx + dy * dy > r * r) continue
      if (moon && (dx - r * 0.39) ** 2 + (dy + r * 0.26) ** 2 < (r * 0.92) ** 2) continue
      letter(dy < r * 0.08 ? '@' : dy < r * 0.44 ? '=' : '+', x + dx, y + dy, color)
    }
  }
}

export const waveRows = 14
export const waveStep = 3.9
const minGlint = 9
export const maxGlint = 34
export function waves(
  letter: Letter,
  ink: string,
  accent: string,
  reflection: number,
  strength = 1,
  left = 0,
  right = width,
) {
  const { sagrada, glories, sail } = landmarks
  // Include adjacent glyphs that cross a clipped edge.
  const start = Math.max(0, Math.floor(left / dx) - 1)
  const end = Math.min(cols, Math.ceil(right / dx) + 1)
  for (let k = 0; k < waveRows; k++) {
    const edge = k ** 1.5 * 1.52 + 12 * hash(k)
    const radius = minGlint + hash(k) * (maxGlint - minGlint)
    for (let n = start; n < end; n++) {
      const x = n * dx + dx * 0.5
      if (x < edge || x > width - edge) continue
      const value = Math.sin(x * 0.115 + k * 12) + 0.55 * Math.cos(x * 0.047 + k * 0.61)
      if (value < -0.65 + k * 0.078) continue
      const bright = Math.abs(x - reflection) < radius
      const tower =
        Math.abs(n - sagrada) <= 10 || Math.abs(n - glories) <= 6 || Math.abs(n - sail) <= 5
      const ch = value > 0.7 ? '=' : value > 0.16 ? '~' : '-'
      const fade = 1 - k * 0.047
      letter(ch, x, shoreline + 3 + k * waveStep, ink, (tower ? 0.76 : 0.53) * fade)
      if (bright && strength > 0)
        letter(ch, x, shoreline + 3 + k * waveStep, accent, strength * fade)
    }
  }
}
