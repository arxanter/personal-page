import { match, ballRadius } from '../lib/volleyball'
import { brush } from './brush'

// Keep a solid rim and broad panels readable at the scale of a player's head.
const goldPanel = new Path2D('M-.68 0 A.68 .68 0 0 1 .68 0 Q.14 -.22 -.42 .46 Z')
const orangePanel = new Path2D('M-.32 .6 Q.1 -.06 .68 .12 A.68 .68 0 0 1 -.32 .6 Z')

// The sideline recedes toward the left. Project height separately from court depth.
function project(x: number, z: number) {
  return [361 + 7 * z + x * (1 + 0.04 * z), 262 + 9 * z]
}

export function volleyball(ctx: CanvasRenderingContext2D, t: number, ink: string) {
  const { players, ball } = match(t)
  const alpha = ctx.globalAlpha
  const { line, dot } = brush(ctx)
  for (const p of players.sort((a, b) => a.z - b.z)) {
    const [x, y] = project(p.x, p.z)
    const { action, effort: e, lift, stride } = p
    const dig = action === 'dig' ? e : 0
    const pass = action === 'pass' ? e : 0
    const hit = action === 'spike' || action === 'serve' || action === 'cut'
    const up = hit || action === 'block'
    const crouch = (up ? Math.max(0, 1 - Math.abs(p.since + 0.32) * 7) : 0) + pass * 1.3 + dig * 2
    const shirt = p.id < 2 ? '#007295' : '#d44519'
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(p.id < 2 ? 1 : -1, 1)
    ctx.globalAlpha = alpha * 0.17
    line('#654523', 1.45, -4, 0.3, 4, 0.3)
    ctx.globalAlpha = alpha
    ctx.translate(0, -lift)
    const hip = -5.4 + crouch + 0.48 * Math.abs(stride)
    const lean = 0.7 + dig * 2.7 + pass * 0.8 - (up ? e : 0)
    const shoulder = hip - 4.3 + dig * 1.7
    for (const side of [-1, 1]) {
      const lead = side > 0
      const footX = side * (2.45 + stride * 2.4 + dig * 2.8) - lift * 0.4
      line(
        ink,
        1.43,
        0,
        hip,
        side * 1.35 + crouch + stride * side,
        hip * 0.53 - 1,
        footX,
        -lift * (lead ? 0.1 : 0.4),
      )
      let handX = 3.2 + side * 1.3,
        handY = shoulder + 3.4 + side * 0.65
      let elbowX = 2.3,
        elbowY = shoulder + 2.6
      if (action === 'set' || action === 'block') {
        handX += ((action === 'set' ? 1 + side * 1.5 : 1.2 + side * 1.8) - handX) * e
        handY += ((action === 'set' ? -15.5 : -13.6) - handY) * e
        elbowX += (side * 2.7 + 1 - elbowX) * e
        elbowY -= 5 * e
      } else if (hit) {
        // Draw the hitting arm back, then swing through contact.
        const swing = Math.max(-1, Math.min(1, p.since * 5))
        handX += ((lead ? 3 + swing * 5 : -3) - handX) * e
        handY += ((lead ? -14.4 + Math.abs(swing) * 4 : -7) - handY) * e
        elbowX += ((lead ? 0.6 + swing * 4 : -2) - elbowX) * e
        elbowY -= (lead ? 5.8 : 1.2) * e
      } else if (dig || pass) {
        handX += ((dig ? 5.4 : 3.6) - handX) * e
        handY += ((dig ? -3.8 : -6.7) - handY) * e
        elbowX += (handX - elbowX) * e * 0.56
        elbowY += (handY - elbowY) * e * 0.65
      }
      handX += (3 - handX) * p.hold
      handY += (-7.45 - handY) * p.hold
      line(ink, 1.28, lean, shoulder, elbowX, elbowY, handX, handY)
    }
    line(shirt, 3.35, 0, hip, lean, shoulder)
    dot(lean + 0.35, shoulder - 2.85, 1.8, ink)
    ctx.restore()
  }
  const [x, y] = project(ball.x, ball.z)
  ctx.globalAlpha = alpha * ball.alpha
  ctx.save()
  ctx.translate(x, y - ball.h)
  // Separate the ball from the net and players without changing its silhouette.
  dot(0, 0, ballRadius + 0.32, '#fffdf5')
  dot(0, 0, ballRadius, '#061832')
  ctx.rotate(ball.x * 0.095 + ball.z * 0.4)
  ctx.scale(ballRadius, ballRadius)
  ctx.fillStyle = '#ffdc35'
  ctx.fill(goldPanel)
  ctx.fillStyle = '#f24b16'
  ctx.fill(orangePanel)
  ctx.restore()
  ctx.globalAlpha = alpha
}
