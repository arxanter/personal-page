import type { Light } from '../lib/daylight'
import {
  architecture,
  beachTop,
  lightTop,
  waterTop,
  type layers,
  birdTop,
  birdHeight,
  equipment,
  palmRim,
  promenade,
  bikeMarks,
  bikeSymbol,
  dayInk,
  nightInk,
  hash,
  disk,
  waves,
  waveRows,
  waveStep,
  washes,
  skyMargin,
  dx,
  dy,
  shoreline,
  width,
  height,
  type Letter,
  type Tone,
} from '../lib/skyline'
import { traffic } from '../lib/traffic'
import { beach } from './beach'
import { cyclists } from './cyclists'
import { fishing, seaLife } from './waterfront'

function tint(a: string, b: string, k: number) {
  const rgb = [1, 3, 5].map((i) => {
    const from = parseInt(a.slice(i, i + 2), 16)
    return Math.round(from + (parseInt(b.slice(i, i + 2), 16) - from) * k)
  })
  return 'rgb(' + rgb.join(',') + ')'
}
function font(c: CanvasRenderingContext2D) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 5.9px Menlo,monospace'
}

export type Contexts = Record<(typeof layers)[number]['id'], CanvasRenderingContext2D>

export function panorama({ skyline: base, movement: fx, lights, beach: sport, birds }: Contexts) {
  // Print the sea once per lighting change. Give each line its own padded strip.
  const phase = traffic()
  let detail = 0
  let ride: ReturnType<typeof cyclists>
  const sheet = document.createElement('canvas')
  const pitch = 9
  const sea = sheet.getContext('2d')!
  function prepareTextures() {
    const next = Math.min(4, Math.ceil(base.canvas.width / width))
    if (next === detail) return
    detail = next
    ride = cyclists(sport, detail)
    sheet.width = width * detail
    sheet.height = waveRows * pitch * detail
    sea.scale(detail, detail)
    font(sea)
  }
  const printWave: Letter = (ch, x, y, color, opacity = 1) => {
    const row = Math.round((y - shoreline - 3) / waveStep)
    sea.fillStyle = color
    sea.globalAlpha = opacity
    sea.fillText(ch, x, (row + 0.5) * pitch)
  }
  const paving = promenade.map((item) => ({ ...item, path: new Path2D(item.d) }))
  const stencil = new Path2D(bikeSymbol)
  const fixtures = equipment.map((item) => ({ ...item, path: new Path2D(item.d) }))
  const { city: glyphs, palms, skyOnly } = architecture()
  // The paired vertical strokes leave a narrow gap. Cover that too when
  // masking the promenade, so a moving jersey cannot show through the trunk.
  const trunks = new Path2D()
  for (const g of palms) {
    if (g.char === '|' && (g.tone === 'bark' || g.tone === 'shadow') && g.y >= beachTop - 2)
      trunks.rect(g.x - 0.85, g.y - 2, 1.7, 4)
  }
  const windows = glyphs
    .filter((g) => g.window)
    .map(({ x, y }, i) => ({
      x,
      y,
      frequency: (Math.PI * 2) / (12 + hash(i + 77) * 45),
      threshold: hash(i) * 1.3,
      phase: i * 13,
    }))
  // Mask celestial bodies at the edges of the printed buildings.
  const silhouette = new Path2D()
  const facades = Object.entries(washes).map(([name, color]) => {
    const path = new Path2D()
    for (const g of glyphs) {
      if (g.wash === name) path.rect(g.x - dx / 2, g.y - dy / 2, dx, dy)
    }
    return { path, color }
  })
  for (const g of glyphs) {
    if (g.y < 232 && !g.distant) silhouette.rect(g.x - dx / 2, g.y - dy / 2, dx, dy)
  }
  let night = 0,
    strength = 0,
    reflection = 0,
    accent = '',
    foreground = '',
    skyInk = ''
  const letter: Letter = (ch, x, y, color, opacity = 1) => {
    base.fillStyle = color
    base.globalAlpha = opacity
    base.fillText(ch, x, y)
  }

  const skyLetter = skyOnly(letter)
  // This layer is invalidated only by a time change or resize.
  function paint(light: Light) {
    prepareTextures()
    const { dusk, sunX, sunY, moonX, moonY } = light
    if (light.night >= 0.76 && night < 0.76) birds.clearRect(0, birdTop, width, birdHeight)
    night = light.night
    reflection = night > 0.5 ? moonX : sunX
    strength = Math.max(0, Math.abs(night - 0.5) * 2 - 0.1) / 0.9
    accent = tint('#e55324', '#ffd07c', night)
    foreground = tint('#13355a', '#202844', night)
    skyInk = tint('#183455', '#ffedc7', Math.max(0, (night - 0.6) / 0.4))
    const twilight = Math.max(0, (night - 0.5) * 2)
    const colors = { ...dayInk }
    for (const key of Object.keys(colors) as Tone[])
      colors[key] = tint(dayInk[key], nightInk[key], twilight)

    font(base)
    base.clearRect(0, -skyMargin, width, height)
    base.save()
    base.beginPath()
    base.moveTo(0, 230)
    base.lineTo(0, 162)
    base.bezierCurveTo(0, 52, 119, -11, 240, -11)
    base.bezierCurveTo(361, -11, 480, 52, 480, 162)
    base.lineTo(480, 230)
    base.closePath()
    base.clip()
    const sky = base.createLinearGradient(0, 0, 0, 230)
    sky.addColorStop(0, tint('#fcfaf5', '#0f2040', night))
    sky.addColorStop(0.63, tint('#fcfaf5', '#243d68', night))
    sky.addColorStop(1, tint('#fcfaf5', '#475d7e', night))
    base.fillStyle = sky
    base.fillRect(0, -skyMargin, width, 230 + skyMargin)
    if (dusk > 0) {
      const fade = base.createLinearGradient(0, 12, 0, 222)
      fade.addColorStop(0, '#ffb48c00')
      fade.addColorStop(0.78, '#ff9051')
      fade.addColorStop(1, '#ffd991')
      base.globalAlpha = dusk * 0.88
      base.fillStyle = fade
      base.fillRect(0, -skyMargin, width, 230 + skyMargin)
    }
    if (night > 0) {
      for (let i = 0; i < 96; i++) {
        const x = hash(i + 241) * width
        const y = hash(i + 975) * 170
        skyLetter(i % 8 === 0 ? '+' : '·', x, y, '#fff6d5', night * (0.4 + hash(i) * 0.6))
      }
    }
    const celestial: Letter = (ch, x, y, color) => skyLetter(ch, x, y, color, strength)
    if (night < 0.5) disk(celestial, sunX, sunY, 46, tint('#e95324', '#fcfaf5', night))
    else disk(celestial, moonX, moonY, 29, '#ffe5a0', true)
    base.restore()
    base.fillStyle = tint('#fcfaf5', '#142747', night ** 2)
    base.fill(silhouette)
    base.globalAlpha = (1 - night) * 0.93
    for (const { path, color } of facades) {
      base.fillStyle = color
      base.fill(path)
    }
    if (night > 0) {
      const road = base.createLinearGradient(0, 231, 0, shoreline)
      road.addColorStop(0, '#52719c')
      road.addColorStop(0.24, '#8ba4be')
      road.addColorStop(0.4, '#bec9d6')
      road.addColorStop(1, '#fcfaf5')
      base.globalAlpha = night * 0.86
      base.fillStyle = road
      base.fillRect(0, 231, width, shoreline - 231)
    }
    base.save()
    base.globalAlpha = 1
    for (const { path, day, night: evening, size, dash } of paving) {
      base.lineWidth = size
      base.strokeStyle = tint(day, evening, night)
      base.setLineDash(dash ?? [])
      base.stroke(path)
    }
    base.setLineDash([])
    base.fillStyle = tint(paving[0].day, paving[0].night, night)
    base.strokeStyle = tint('#365767', '#f7f5e1', night)
    base.lineWidth = 0.92
    for (const x of bikeMarks) {
      base.save()
      base.translate(x, 228)
      base.fillRect(-7, -4, 14, 8)
      base.stroke(stencil)
      base.restore()
    }
    base.restore()
    const ridgeOpacity = 1 - 0.35 * dusk
    for (const g of glyphs) {
      letter(g.char, g.x, g.y, colors[g.tone], g.tone === 'haze' ? ridgeOpacity : 1)
    }
    base.save()
    // Stroke all characters first so the outlines never cross the leaves.
    base.lineJoin = 'round'
    base.lineWidth = palmRim.width
    base.strokeStyle = tint(palmRim.day, palmRim.night, night ** 3)
    for (const g of palms) {
      if (g.tone === 'palm' || g.tone === 'bark') base.strokeText(g.char, g.x, g.y)
    }
    for (const g of palms) letter(g.char, g.x, g.y, colors[g.tone])
    base.globalAlpha = 1 - night * 0.36
    base.lineCap = 'round'
    for (const { path, stroke, size } of fixtures) {
      base.strokeStyle = stroke
      base.lineWidth = size
      base.stroke(path)
    }
    base.restore()
    fishing(base, night)
    sea.clearRect(0, 0, width, waveRows * pitch)
    waves(printWave, '#25466b', accent, reflection, strength)
    base.globalAlpha = 1
  }

  function flock(t: number) {
    if (night >= 0.76) return false
    birds.clearRect(0, birdTop, width, birdHeight)
    birds.globalAlpha = Math.min(1, (0.76 - night) * 3)
    const x = ((t * 18 + 73) % 600) - 30
    birds.strokeStyle = skyInk
    birds.lineWidth = 1.3
    for (let j = 0; j < 5; j++) {
      const bx = x - j * 16,
        y = 71 + Math.sin(j * 1.5) * 12 + 7 * Math.sin(t * 0.77 + j * 0.28)
      const wing = 1.7 + Math.sin(t * 6 - j * 1.7) * 2.8
      birds.beginPath()
      birds.moveTo(bx - 5, y - wing)
      birds.quadraticCurveTo(bx - 2, y - wing * 0.85 - 1, bx, y)
      birds.quadraticCurveTo(bx + 2, y - wing * 0.85 - 1, bx + 5, y - wing)
      birds.stroke()
    }
    return true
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

  // Window fades last several seconds. Daylight only needs a single clear at dawn.
  function illuminate(t: number, refresh: boolean) {
    if (!refresh && night <= 0.03) return
    lights.clearRect(0, lightTop, width, beachTop - lightTop)
    if (night <= 0.03) return
    lights.fillStyle = '#ffce68'
    for (const w of windows) {
      const glow = w.threshold + 0.23 * Math.sin(t * w.frequency + w.phase)
      const alpha = Math.min(1, (night * 0.76 - glow) * 8)
      if (alpha <= 0) continue
      lights.globalAlpha = alpha * night
      lights.fillRect(w.x - 1.15, w.y - 1.48, 2.3, 2.96)
    }
  }

  function animate(t: number) {
    fx.clearRect(0, waterTop, width, height - skyMargin - waterTop)
    surf(t)
    seaLife(fx, t, night)
  }
  function animateFast(t: number, showSky: boolean, showBeach: boolean) {
    const flying = showSky && flock(t)
    if (!showBeach) return flying
    sport.clearRect(0, beachTop, width, shoreline - beachTop)
    const cycling = ride(t + phase.ride, night)
    return beach(sport, t, night, foreground, phase, trunks) || cycling || flying
  }
  return { paint, illuminate, animate, animateFast }
}
