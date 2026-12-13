import { cycleDivider, laneWidth, width } from '../../scene/geometry'
import { ridingGroups } from '../../scene/traffic'
import { brush, typeBrush } from '../brush'

const shirts = ['#bb3e16', '#276688', '#c79125', '#308072']
const poses = 12
const positions = [0, 24, 57, 79]
const ink = '#10283f'
const scale = 0.86
const wheelRadius = 3.5
const hubY = -3

// Fit the printed parts to the wheel hubs and the rider's contact points.
function bicycle(detail: number) {
  const bike = document.createElement('canvas')
  bike.width = 20 * detail
  bike.height = 18 * detail
  const c = bike.getContext('2d')!
  c.scale(detail, detail)
  c.translate(10, 15)
  const part = typeBrush(c, ink)
  for (const x of [-5, 5]) part('○', x, hubY, 2 * wheelRadius, 2 * wheelRadius)
  const frame = '#325572'
  part('/', -3.5, -5, 3.8, 4.8, frame)
  part('━', -3, -3, 4.5, 1, frame)
  part('\\', -1.5, -5, 1.8, 4.8, frame)
  part('/', 1, -5, 4.8, 4.8, frame)
  part('━', 0.5, -7, 5.6, 1, frame)
  part('\\', 4, -5.5, 3, 5.6)
  part('━', 4, -8, 2.8, 1)
  return bike
}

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
  const bike = bicycle(detail)
  for (let row = 0; row < shirts.length; row++) {
    for (let i = 0; i < poses; i++) {
      c.save()
      c.translate(i * 20 + 10, row * 18 + 15)
      const pedal = (i * Math.PI * 2) / poses
      c.drawImage(bike, -10, -15, 20, 18)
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
      // Align the bottom of both tyres with the middle of this direction's lane.
      const laneCentre = cycleDivider + (left ? -laneWidth : laneWidth) / 2
      const y = laneCentre - (hubY + wheelRadius) * scale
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
