import type { Glyph } from '../../scene/architecture'
import { hash, lightTop, lightHeight, width } from '../../scene/geometry'
import { font } from '../brush'

export function windowLayer(lights: CanvasRenderingContext2D, glyphs: Glyph[]) {
  const panes = document.createElement('canvas')
  const pane = panes.getContext('2d')!
  const paneSize = 6
  const openings = glyphs.filter((g) => g.window)
  const windowChars = [...new Set(openings.map((g) => g.char))]
  const windows = openings.map(({ x, y, char }, i) => ({
    x: x - paneSize / 2,
    y: y - paneSize / 2,
    index: windowChars.indexOf(char),
    frequency: (Math.PI * 2) / (12 + hash(i + 77) * 45),
    threshold: hash(i) * 1.3,
    phase: i * 13,
  }))

  function prepare(detail: number) {
    if (panes.height === paneSize * detail) return
    // Cache the illuminated version of each window glyph at the current resolution.
    panes.width = windowChars.length * paneSize * detail
    panes.height = paneSize * detail
    pane.scale(detail, detail)
    font(pane)
    pane.fillStyle = '#ffce68'
    for (const [i, char] of windowChars.entries())
      pane.fillText(char, (i + 0.5) * paneSize, paneSize / 2)
  }
  // Window fades last several seconds. Daylight only needs a single clear at dawn.
  function illuminate(t: number, night: number, refresh: boolean) {
    if (!refresh && night <= 0.03) return
    lights.clearRect(0, lightTop, width, lightHeight)
    if (night <= 0.03) return
    const side = panes.height
    for (const w of windows) {
      const glow = w.threshold + 0.23 * Math.sin(t * w.frequency + w.phase)
      const alpha = Math.min(1, (night * 0.76 - glow) * 8)
      if (alpha <= 0) continue
      lights.globalAlpha = alpha * night
      lights.drawImage(panes, w.index * side, 0, side, side, w.x, w.y, paneSize, paneSize)
    }
  }

  return { prepare, draw: illuminate }
}
