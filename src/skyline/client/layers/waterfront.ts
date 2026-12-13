import { smooth } from '../../scene/daylight'
import { shoreline } from '../../scene/geometry'
import { brush, typeBrush } from '../brush'

const anglers = [
  { x: 62, y: shoreline - 7, dir: 1, shirt: '#a33618' },
  { x: 244, y: shoreline - 10, dir: -1, shirt: '#216480' },
]
const navy = '#152e49'
const fishingAt = 0.68

function lanternLight(night: number) {
  return smooth((night - fishingAt) / (1 - fishingAt))
}

// Chairs, lanterns and beach rod holders only need painting when the light changes.
export function fishing(ctx: CanvasRenderingContext2D, night: number) {
  if (night < fishingAt) return
  const { line, dot } = brush(ctx)
  const light = lanternLight(night)
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  const part = typeBrush(ctx, navy)
  for (const { x, y, dir, shirt } of anglers) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(dir, 1)
    // Folding chair, seated figure and a small pool of light on the sand.
    const glow = ctx.createRadialGradient(8, -2, 0, 8, -2, 12)
    glow.addColorStop(0, '#ffb835')
    glow.addColorStop(0.46, '#ffcf7485')
    glow.addColorStop(1, '#ffcf7400')
    ctx.fillStyle = glow
    ctx.globalAlpha = light
    ctx.fillRect(-4, -14, 24, 24)
    ctx.globalAlpha = 1
    part('╲', -4, -7.5, 3.2, 6, '#506781')
    part('╳', 0, -2.5, 8, 5.6, '#506781')
    part('━', -0.3, -5, 7.4, 1.6)
    line(navy, 1.45, -1, -5, 3, -4.5, 5, 0)
    line(shirt, 3.4, -1, -5, -1.7, -9)
    line(navy, 1.2, -1, -8.5, 1, -6, 3, -6)
    dot(-1, -12, 1.85, navy)
    part('∩', 9, -5, 2.8, 2.4)
    part('■', 9, -2.4, 4, 4.8)
    part('▪', 9, -2.4, 2.5, 3.1, '#fff0a8')

    const tip = dir === 1 ? 32 : 27
    part('╱', 16, -2, 3.6, 5)
    part(
      '━',
      (16 + tip) / 2,
      -11.5,
      Math.hypot(tip - 16, 19),
      1.15,
      navy,
      Math.atan2(-19, tip - 16),
    )
    part('◉', 19, -4.6, 3.6, 3.6)
    // Keep the slack in the line by laying short dashes along a quadratic arc.
    let px = tip,
      py = -21
    for (let i = 1; i <= 12; i++) {
      const t = i / 12
      const x1 = tip + 12 * (1 - t) * t + (51 - tip) * t * t
      const y1 = -21 + 28 * (1 - t) * t + (shoreline - y + 28) * t * t
      const dx = x1 - px,
        dy = y1 - py
      part(
        '─',
        (px + x1) / 2,
        (py + y1) / 2,
        Math.hypot(dx, dy) * 0.84,
        0.74,
        '#395977c9',
        Math.atan2(dy, dx),
      )
      px = x1
      py = y1
    }
    dot(tip, -21, 3.7, '#88efaf45')
    part('●', tip, -21, 3.8, 3.8, '#116358')
    part('●', tip, -21, 2.4, 2.4, '#8effb4')
    ctx.restore()
  }
  ctx.restore()
}

export function seaLife(ctx: CanvasRenderingContext2D, t: number, night: number) {
  const light = lanternLight(night)
  if (night >= 0.27 && !light) return
  const { line, dot } = brush(ctx)
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  if (light) {
    for (const { x, y, dir } of anglers) {
      const phase = t * 1.6 + x
      ctx.globalAlpha = light * (0.8 + 0.16 * Math.sin(phase))
      dot(x + 9 * dir, y - 2.5, 1.05, '#fffcdc')
      for (let i = 0; i < 4; i++) {
        const drift = 3 * Math.sin(phase + i * 0.87)
        ctx.globalAlpha = light * (0.5 + 0.34 * Math.cos(phase + i))
        ctx.fillStyle = '#ed9b27'
        ctx.fillRect(x + 9 * dir + drift - 3, shoreline + 3 + 4 * i + drift * 0.22, 7 - i, 1.1)
      }
    }
  } else {
    // Two bathers tread water close to the surf.
    for (const side of [-1, 1]) {
      const phase = t * 1.65 + side * 2
      const x = 353 + side * 8 + 1.3 * Math.sin(phase * 0.46)
      const y = shoreline + 16 + side * 1.4 + Math.sin(phase)
      line(navy, 2.1, x - 2, y - 1, x + 2, y - 1)
      dot(x, y - 3.5 + 0.4 * Math.sin(phase), 1.85, navy)
      const wave = side === 1 ? smooth((Math.sin(t * 0.58) - 0.8) * 5) : 0
      line(navy, 1.35, x + 2, y - 1, x + 4.5, y - 0.4, x + 6, y - 1 - 5 * wave)
      line('#57849c', 1, x - 5, y + 0.5, x + 5, y + 0.5)
    }
    // Alternate arms in the recovery stroke and tread water briefly on each turn.
    const lap = (t + 8) % 84
    const direction = lap < 42 ? 1 : -1
    const along = Math.min(lap, 84 - lap)
    const reach = smooth(Math.min(along, 42 - along) / 1.35)
    const phase = t * 3.48 + 1.4
    const x = 69 + along * 5.5 - 0.45 * Math.sin(phase * 2) * reach
    const y = shoreline + 32 + Math.sin(t * 1.65) * 1.1
    ctx.translate(x, y)
    ctx.scale(direction * (0.45 + 0.55 * reach), 1)
    const lift = Math.abs(Math.sin(phase)) * reach
    line(navy, 1.6, -6, -0.6, 1, -1.1)
    const head = -3.9 + reach * (1.55 + 0.45 * Math.cos(phase))
    dot(3 * reach, head, 1.9, navy)
    line('#db4a1d', 1.8, 3 * reach - 1, head - 1.1, 3 * reach + 0.9, head - 1.1)
    const elbow = -4 * Math.cos(phase % Math.PI) * reach
    line(navy, 1.48, -1, -1, elbow, -0.7 - 5 * lift, elbow * 1.6 + 2, -0.2 - 2 * lift)
    line('#427d9d', 1, -11, 0, 6, 0.45)
    dot(-9, -1.4 - lift, 1, '#80a2b3')
    dot(-12, -1.25, 0.68, '#80a2b3')
  }
  ctx.restore()
}
