import { width } from '../lib/skyline'
import { ridingGroups } from '../lib/traffic'
import { brush } from './brush'

const shirts = ['#bb3e16', '#276688', '#c79125', '#308072']
const poses = 12
const positions = [0, 24, 57, 79]

// One small sheet for every jersey and pedal position. Headlights share a single glow.
export function cyclists(ctx: CanvasRenderingContext2D, detail: number) {
  const sheet = document.createElement('canvas')
  const cellWidth = 20 * detail,
    cellHeight = 18 * detail
  sheet.width = poses * cellWidth
  sheet.height = (shirts.length + 1) * cellHeight
  const c = sheet.getContext('2d')!
  const { line, dot } = brush(c)
  c.scale(detail, detail)
  c.lineCap = c.lineJoin = 'round'
  const ink = '#10283f'
  for (let row = 0; row < shirts.length; row++) {
    for (let i = 0; i < poses; i++) {
      c.save()
      c.translate(i * 20 + 10, row * 18 + 15)
      const pedal = (i * Math.PI * 2) / poses
      for (const wheel of [-5, 5]) {
        c.beginPath()
        c.arc(wheel, -3, 3, 0, Math.PI * 2)
        c.lineWidth = 1.1
        c.strokeStyle = ink
        c.stroke()
      }
      line('#325572', 1, -5, -3, -1, -3, 3, -7, -2, -7, -5, -3)
      line(ink, 1, 5, -3, 3, -8, 5, -8)
      for (const side of [-1, 1]) {
        const sin = side * Math.sin(pedal),
          cos = side * Math.cos(pedal)
        line(ink, 1.1, -2, -7, 1 + cos, -5.8 + sin, -1 + 1.45 * cos, -3 + 1.45 * sin)
      }
      line(ink, 1.15, 1, -10, 3, -8)
      line(shirts[row], 2.6, -2, -7, 1, -10)
      dot(2, -12, 1.48, ink)
      c.restore()
    }
  }
  c.translate(10, shirts.length * 18 + 15)
  const beam = c.createLinearGradient(6, 0, 28, 0)
  beam.addColorStop(0, '#ffb937')
  beam.addColorStop(0.46, '#ffec8fc9')
  beam.addColorStop(1, '#ffed9300')
  c.fillStyle = beam
  c.beginPath()
  c.moveTo(6, -6.5)
  c.lineTo(28, -6.8)
  c.lineTo(28, 1)
  c.fill()
  dot(5.5, -6.6, 1.75, '#e68c1b')
  dot(5.5, -6.6, 1.1, '#fffbe0')
  dot(-5.4, -6, 1.52, '#ff3420')

  return (t: number, night: number) => {
    let visible = false
    for (const { count, left, travel, shirt } of ridingGroups(t)) {
      ctx.save()
      if (left) {
        ctx.translate(width, 0)
        ctx.scale(-1, 1)
      }
      for (let j = count - 1; j >= 0; j--) {
        const x = travel - 26 - positions[j] - j * 1.25 * Math.sin(t * 0.58 + j)
        if (x < -29 || x > width + 10) continue
        visible = true
        const pose = Math.floor(travel * 0.39 + j * 3) % poses
        const row = (shirt + j) % shirts.length
        // Cycle lane edges are 222 and 234. Position the wheels on either side of the centre line.
        const y = left ? 228 : 231.5
        const scale = 0.86
        ctx.drawImage(
          sheet,
          pose * cellWidth,
          row * cellHeight,
          cellWidth,
          cellHeight,
          x - 10 * scale,
          y - 15 * scale,
          20 * scale,
          18 * scale,
        )
        if (night > 0.22) {
          ctx.globalAlpha = night
          ctx.drawImage(
            sheet,
            0,
            shirts.length * cellHeight,
            2 * cellWidth,
            cellHeight,
            x - 10 * scale,
            y - 15 * scale,
            40 * scale,
            18 * scale,
          )
          ctx.globalAlpha = 1
        }
      }
      ctx.restore()
    }
    return visible
  }
}
