import { height, skyMargin, waterTop, shoreline, width } from '../../scene/geometry'
import type { Letter } from '../../scene/palette'
import { waves, waveRows, waveStep, maxGlint } from '../../scene/sky'
import { font, tint } from '../brush'
import { seaLife } from './waterfront'

export function waterLayer(fx: CanvasRenderingContext2D) {
  let detail = 0,
    accent = '',
    strength = 0,
    reflection = 0
  const sheet = document.createElement('canvas')
  const pitch = 9
  const sea = sheet.getContext('2d')!
  const printWave: Letter = (ch, x, y, color, opacity = 1) => {
    const row = Math.round((y - shoreline - 3) / waveStep)
    sea.fillStyle = color
    sea.globalAlpha = opacity
    sea.fillText(ch, x, (row + 0.5) * pitch)
  }

  function prepare(
    next: number,
    night: number,
    lightX: number,
    intensity: number,
    preview: boolean,
  ) {
    const partial = preview && next === detail
    if (next !== detail) {
      detail = next
      sheet.width = width * detail
      sheet.height = waveRows * pitch * detail
      sea.scale(detail, detail)
      font(sea)
    }
    accent = tint('#e55324', '#ffd07c', night)
    strength = intensity
    // Only the reflection changes. Reprint both its old and new positions,
    // with padding for the width of a glyph. Release always restores the full sheet.
    const padding = maxGlint + 3
    const left = partial ? Math.floor(Math.min(reflection, lightX) - padding) : 0
    const right = partial ? Math.ceil(Math.max(reflection, lightX) + padding) : width
    reflection = lightX
    if (partial) {
      sea.save()
      sea.beginPath()
      sea.rect(left, 0, right - left, waveRows * pitch)
      sea.clip()
    }
    sea.clearRect(left, 0, right - left, waveRows * pitch)
    waves(printWave, '#25466b', accent, reflection, strength, left, right)
    if (partial) sea.restore()
  }
  function surf(t: number) {
    for (let row = 0; row < waveRows; row++) {
      // The swell travels toward the shore. Nearby crests drift further than distant ones.
      const phase = t * 1.65 + row * 0.79
      const lift = Math.sin(phase)
      const drift = (4 + row * 0.49) * Math.sin(phase * 0.67) + 3 * Math.sin(t * 1.07 - row * 0.36)
      const y = shoreline + 3 + row * waveStep + lift * 1.05
      fx.globalAlpha = 0.78 + 0.21 * Math.cos(phase)
      fx.drawImage(
        sheet,
        0,
        row * pitch * detail,
        sheet.width,
        pitch * detail,
        drift,
        y - pitch / 2,
        width,
        pitch,
      )
      fx.fillStyle = accent
      for (let j = 0; j < 3; j++) {
        const angle = phase + j * 2.1
        fx.globalAlpha = strength * (0.5 + 0.47 * Math.sin(angle)) * (1 - row * 0.048)
        fx.fillRect(
          reflection + drift + Math.cos(angle * 1.3) * (12 + row),
          y,
          5 + 3 * Math.sin(angle),
          1.3,
        )
      }
    }
    // A broken wash curls along the beach, with the ends arriving at different times.
    fx.strokeStyle = '#447795'
    fx.lineWidth = 1.1
    fx.setLineDash([5, 2, 2, 4, 10, 3])
    fx.lineDashOffset = -t * 6
    fx.globalAlpha = 0.57
    fx.beginPath()
    for (let x = 0; x <= width; x += 4) {
      const phase = t * 1.65 + x * 0.036 + Math.sin(x * 0.044)
      fx.lineTo(x, shoreline + 0.7 + 1.6 * Math.sin(phase) + 0.6 * Math.sin(x * 0.17 - t * 2))
    }
    fx.stroke()
    fx.setLineDash([])
    fx.globalAlpha = 1
  }

  function animate(t: number, night: number) {
    fx.clearRect(0, waterTop, width, height - skyMargin - waterTop)
    surf(t)
    seaLife(fx, t, night)
  }

  return { prepare, draw: animate }
}
