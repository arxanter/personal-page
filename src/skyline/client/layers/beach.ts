import type { Glyph } from '../../scene/architecture'
import { smooth } from '../../scene/daylight'
import { beachTop, shoreline, width, walkwayY } from '../../scene/geometry'
import { traffic, strollingGroups } from '../../scene/traffic'
import { volleyball } from '../../volleyball/renderer'
import { brush, tint } from '../brush'
import { cyclists } from './cyclists'

export function beachLayer(sport: CanvasRenderingContext2D, palms: Glyph[]) {
  const phase = traffic()
  let beachOccupied = false
  let ride: ReturnType<typeof cyclists>
  let detail = 0,
    foreground = ''
  // The paired vertical strokes leave a narrow gap. Cover that too when
  // masking the promenade, so a moving jersey cannot show through the trunk.
  const trunks = new Path2D()
  for (const g of palms) {
    if (g.char === '|' && (g.tone === 'bark' || g.tone === 'shadow') && g.y >= beachTop - 2)
      trunks.rect(g.x - 0.85, g.y - 2, 1.7, 4)
  }

  function prepare(next: number, night: number) {
    foreground = tint('#13355a', '#202844', night)
    if (next === detail) return
    detail = next
    ride = cyclists(sport, detail)
  }

  function draw(t: number, night: number) {
    if (beachOccupied) sport.clearRect(0, beachTop, width, shoreline - beachTop)
    const cycling = ride(t + phase.ride, night)
    const late = night >= 0.76
    const walkers = strollingGroups(t, phase).filter((group) => group.night === late)
    // The last group clears once on departure. Keep checking for arrivals at the water cadence.
    beachOccupied = !late || cycling || walkers.length > 0
    if (!beachOccupied) return false
    return beach(sport, t, night, foreground, walkers, trunks) || cycling
  }

  return { prepare, draw }
}

// Keep the walking route behind the high bar. Figures recede a little as the path bends.
function behindBars(x: number) {
  return smooth((x - 86) / 20) * smooth((158 - x) / 26)
}

function pathY(y: number, depth: number) {
  return y + (walkwayY - 1 - y) * depth
}

// A short ease at each end keeps most of a long walk at a steady pace.
function walk(t: number, duration: number) {
  const x = Math.max(0, Math.min(t, duration))
  if (x < 1) return x * x * 0.5
  if (x > duration - 1) return duration - 1 - (duration - x) ** 2 * 0.5
  return x - 0.5
}

function beach(
  ctx: CanvasRenderingContext2D,
  t: number,
  night: number,
  ink: string,
  walkers: ReturnType<typeof strollingGroups>,
  trunks: Path2D,
) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const { line, dot } = brush(ctx)
  const orange = '#c64420'

  function person(
    x: number,
    y: number,
    direction: number,
    distance: number,
    shirt: string,
    sit = 0,
    lie = 0,
    pace = 1,
    depth = 0,
    withDog = false,
  ) {
    ctx.save()
    const scale = 1 - 0.19 * depth
    const ground = pathY(y, depth)
    ctx.translate(x, ground)
    ctx.scale(direction * scale, scale)
    // Anchor the stride to distance so feet come to rest when the walker stops.
    const step = distance * 0.7
    const stride = Math.sin(step) * (1 - sit) * pace
    const hip = -5 + sit * 4 + Math.abs(stride) * 0.45
    const lean = sit * 0.24 + lie * 1.27
    const shoulderX = -Math.sin(lean) * 4
    const shoulderY = hip - Math.cos(lean) * 4
    const armSwing = stride * 2.3 - sit * 3
    const armY = shoulderY + 3.6 - lie * 3.5
    for (const side of [-1, 1]) {
      const knee = hip * 0.5 - 2.25 * sit + lie * (1.9 + side * 0.4)
      line(
        ink,
        1.3,
        0,
        hip,
        stride * side * 1.4 + 3.1 * sit,
        knee,
        stride * side * 2.7 + (6.6 + side * 0.6) * sit,
        -Math.max(0, side * Math.cos(step)) * (1 - sit) * pace,
      )
    }
    // Keep the leash hand ahead of the torso even when the stride stops.
    const handX = withDog ? 2.8 + stride * 0.4 : shoulderX + armSwing
    const handY = withDog ? shoulderY + 3 - stride * 0.3 : armY
    line(ink, 1.2, shoulderX, shoulderY, shoulderX - armSwing, armY)
    line(ink, 1.2, shoulderX, shoulderY, handX, handY)
    line(shirt, 2.9, 0, hip - 0.4, shoulderX, shoulderY)
    dot(
      shoulderX - Math.sin(lean) * 2.65 + 0.35,
      shoulderY - Math.cos(lean) * 2.65 - 0.15,
      1.6,
      ink,
    )
    ctx.restore()
    if (withDog) dog(x, ground, direction, 1 - pace, handX * scale, handY * scale)
  }

  function dog(owner: number, y: number, dir: number, rest: number, handX: number, handY: number) {
    const coat = dir > 0 ? '#84441e' : '#374f6a'
    const trot = 1 - rest
    const gap = 12 + 1.6 * Math.sin(t * 1.45) * trot
    const step = Math.sin(t * 10 + owner * 0.24) * trot
    const sniff = smooth((Math.cos(t * 1.3) - 0.45) * 2)
    const x = owner + dir * gap
    const offsetY = 1.25 - 0.44 * Math.abs(step)
    const head = -5.4 + 2.6 * sniff
    const collarX = 1.55
    const collarY = head + 1.3
    ctx.save()
    ctx.translate(x, y + offsetY)
    ctx.scale(dir, 1)
    for (const side of [-1, 1]) {
      line(coat, 1.2, -2.2, -2.9, -2.3 + step * side * 1.35 - rest, 0)
      line(coat, 1.2, 2, -3, 2 - step * side * 1.45, 0)
    }
    line(coat, 1.2, -2, -3, -4.6, -4.3, -5.1 + Math.sin(t * 6) * 0.8, -6 + rest)
    line(coat, 2.8, -2.1, -3 + rest * 1.6, 2, -3, 3, -5 + sniff * 2)
    dot(3.55, head, 1.73, coat)
    line(ink, 1.5, 4.2, head + 0.48, 5.55, head + 0.48)
    line(ink, 1.45, 2.45, head - 0.7, 2.2, head + 1)
    ctx.strokeStyle = '#52667c'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(handX - gap, handY - offsetY)
    ctx.quadraticCurveTo(-gap * 0.36, -1.5, collarX, collarY)
    ctx.stroke()
    line('#cf4b22', 1.05, collarX, collarY, 3.3, head + 2)
    ctx.restore()
  }

  // One visitor walks from the promenade to the high bar, then rides the bike.
  function workout(time: number) {
    if (time >= 40) return
    ctx.globalAlpha = smooth(time / 2) * smooth((40 - time) / 2)
    if (time < 5) {
      const progress = walk(time, 5) / 4
      person(94 + 26 * progress, walkwayY + (260 - walkwayY) * progress, 1, 26 * progress, orange)
    } else if (time < 19) {
      const grip = smooth(time - 5) * smooth(19 - time)
      const rep = Math.min(12, Math.max(0, time - 6))
      const pull = (1 - Math.cos((rep * Math.PI * 2) / 3)) * 0.5
      const shoulder = 251 - 2 * grip - 4.3 * pull
      for (const side of [-1, 1]) {
        const hand = 254 - 10 * grip
        line(
          ink,
          1.3,
          120,
          shoulder,
          120 + side * (2.5 + pull * 1.6),
          shoulder + 1.6 - 3 * grip + 4 * pull,
          120 + side * 2.7,
          hand,
        )
        line(
          ink,
          1.3,
          120,
          shoulder + 4,
          120 + side * 1.1,
          shoulder + 6.6,
          120 + side * (1.6 - pull),
          shoulder + 9,
        )
      }
      line(orange, 2.9, 120, shoulder, 120, shoulder + 4)
      dot(120, shoulder - 2.6, 1.6, ink)
    } else if (time < 23) {
      const distance = (walk(time - 19, 4) * 20) / 3
      person(120 + distance, 260, 1, distance, orange)
    } else if (time < 35) {
      const mount = smooth(time - 23) * smooth(35 - time)
      const phase = walk(time - 23, 12) * 4.4
      const hip = 255 - 3 * mount
      const shoulder = 140 + 2.7 * mount
      for (const side of [-1, 1]) {
        const foot = 140 + mount * (3 + side * 1.65 * Math.cos(phase))
        const ankle = 260 + mount * (-4 + side * 1.65 * Math.sin(phase))
        line(
          ink,
          1.25,
          140,
          hip,
          140 + mount * (3.4 + side * Math.cos(phase)),
          (hip + ankle) / 2 - 2 * mount,
          foot,
          ankle,
        )
      }
      line(ink, 1.35, shoulder, hip - 4, shoulder + 2.4, hip - 2, 140 + mount * 8, hip - 1 - mount)
      line(orange, 2.9, 140, hip, shoulder, hip - 4)
      dot(shoulder + 0.9, hip - 6.5, 1.6, ink)
    } else {
      const progress = walk(time - 35, 5) / 4
      person(140 + 30 * progress, 260 - (260 - walkwayY) * progress, 1, 30 * progress, orange)
    }
  }

  // Twilight changes who is on the beach, never the opacity of a person.
  for (const group of walkers) {
    const { dir, time, pair } = group
    const path = group.night ? walk(time, 64) : walk(time, 35) + walk(time - 43, 45)
    const distance = path * (group.night ? 8.5 : 6.84)
    const x = dir > 0 ? distance - 24 : 504 - distance
    const y = walkwayY + dir * 1.2 + 0.75 * Math.sin(path * (dir > 0 ? 0.14 : 0.19))
    const depth = behindBars(x)
    const pace = group.night ? 1 : 1 - smooth(time - 34) + smooth(time - 43)
    person(x, y, dir, distance, dir > 0 ? ink : '#196176', 0, 0, pace, depth, group.dog)
    if (pair) {
      const other = x - dir * (9 - 1.4 * Math.cos(path * 0.23))
      person(other, y + 1, dir, distance - 1, orange, 0, 0, pace, behindBars(other))
    }
  }

  // Two independent visits. One sunbather stretches out, the other stays seated.
  if (night < 0.26) {
    function visit(
      time: number,
      spot: number,
      dir: number,
      rest: number,
      shirt: string,
      sunbathe: boolean,
    ) {
      const start = dir === 1 ? -14 : 494
      const speed = dir * 8
      const arrive = (spot - start) / speed + 1
      const fromSeat = time - arrive
      const sit = smooth(fromSeat / 1.5) - smooth((fromSeat - rest) / 1.5)
      const lie = sunbathe ? smooth((fromSeat - 5) / 2) - smooth((fromSeat - rest + 5) / 2) : 0
      const distance = 8 * (walk(time, arrive) + walk(fromSeat - rest - 1.5, 65))
      const x = start + dir * distance
      // The visitor from the right turns onto the sand after passing the palm.
      const turn = dir === 1 ? 6 : 4
      const onSand = smooth((fromSeat + turn) / turn) - smooth((fromSeat - rest - 1.5) / 8)
      const y = walkwayY + (264 - walkwayY) * onSand
      if (sunbathe && sit > 0) {
        ctx.fillStyle = '#d75d36'
        ctx.fillRect(spot - 10, 264, 20 * sit, 1.4)
      }
      person(x, y, dir, distance, shirt, sit, lie, 1, behindBars(x))
    }
    visit((t + 27) % 110, 178, 1, 29, '#c64420', true)
    visit((t + 39) % 125, 242, -1, 42, '#336e87', false)
  }
  // Reveal the static trunks through the traffic layer, including bike lights and leashes.
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = '#000'
  ctx.fill(trunks)
  ctx.globalCompositeOperation = 'source-over'
  const sports = night < 0.55
  if (sports) {
    volleyball(ctx, t + 3.57, ink)
    workout((t + 7.5) % 68)
  }
  ctx.restore()
  return sports
}
