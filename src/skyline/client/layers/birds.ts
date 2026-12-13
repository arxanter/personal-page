import { birdTop, birdHeight, width } from '../../scene/geometry'
import { tint } from '../brush'

export function birdLayer(birds: CanvasRenderingContext2D) {
  // A sideways parenthesis makes one wing. Cache it so each frame only rotates the pair.
  const wing = document.createElement('canvas')
  const feather = wing.getContext('2d')!
  let wingInk = ''
  function prepare(night: number, detail: number) {
    if (night >= 0.76) return
    const ink = tint('#183455', '#ffedc7', Math.max(0, (night - 0.6) / 0.4))
    if (wingInk === ink && wing.width === 8 * detail) return
    wingInk = ink
    wing.width = 8 * detail
    wing.height = 5 * detail
    feather.scale(detail, detail)
    feather.translate(4, 2.5)
    feather.rotate(Math.PI / 2)
    feather.font = 'bold 7px Menlo,monospace'
    feather.fillStyle = ink
    const bounds = feather.measureText('(')
    feather.fillText(
      '(',
      (bounds.actualBoundingBoxLeft - bounds.actualBoundingBoxRight) / 2,
      (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2,
    )
  }

  let flockVisible = false
  function flock(t: number, night: number) {
    // Clearing the entire narrow strip measured faster than tracking the flock's bounds.
    if (flockVisible) birds.clearRect(0, birdTop, width, birdHeight)
    flockVisible = night < 0.76
    if (!flockVisible) return false
    birds.globalAlpha = Math.min(1, (0.76 - night) * 3)
    const lead = width + 30 - ((t * 18 + 73) % (width + 120))
    for (let j = 0; j < 5; j++) {
      const bx = lead + j * 16,
        y = 71 + Math.sin(j * 1.5) * 12 + 7 * Math.sin(t * 0.77 + j * 0.28)
      const angle = 0.3 + Math.sin(t * 6 - j * 1.7) * 0.5
      birds.save()
      birds.translate(bx, y)
      birds.rotate(-angle)
      birds.drawImage(wing, -1, -3.4, 8, 5)
      birds.rotate(2 * angle)
      birds.drawImage(wing, -7, -3.4, 8, 5)
      birds.restore()
    }
    return true
  }

  return { prepare, draw: flock }
}
