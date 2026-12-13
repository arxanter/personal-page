import type { Architecture } from '../../scene/architecture'
import type { Light } from '../../scene/daylight'
import {
  court,
  netTransform,
  moonRadius,
  hash,
  dx,
  dy,
  width,
  height,
  skyMargin,
  skyOutline,
  shoreline,
} from '../../scene/geometry'
import { palmRim, washes, dayInk, nightInk, type Letter, type Tone } from '../../scene/palette'
import { promenade, pavingDetails, gym, volleyballNet } from '../../scene/promenade'
import { disk } from '../../scene/sky'
import { font, tint } from '../brush'
import { fishing } from './waterfront'

export function cityLayer(
  base: CanvasRenderingContext2D,
  { city: glyphs, palms, skyOnly }: Architecture,
) {
  const paving = promenade.map((item) => ({ ...item, path: new Path2D(item.d) }))
  const skyClip = new Path2D(skyOutline)
  const courtLines = new Path2D(court.d)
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
  function letters(ctx: CanvasRenderingContext2D): Letter {
    return (ch, x, y, color, opacity = 1) => {
      ctx.fillStyle = color
      ctx.globalAlpha = opacity
      ctx.fillText(ch, x, y)
    }
  }

  const skyLetter = skyOnly(letters(base))
  let city: { ctx: CanvasRenderingContext2D; night?: number } | undefined
  function releaseCity() {
    if (city) city.ctx.canvas.width = 0
    city = undefined
  }

  function paint(light: Light, strength: number, preview: boolean) {
    const { night, dusk, sunX, sunY, moonX, moonY } = light
    font(base)
    base.clearRect(0, -skyMargin, width, height)
    base.save()
    base.clip(skyClip)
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
    else disk(celestial, moonX, moonY, moonRadius, '#ffe5a0', true)
    base.restore()

    // Only the sky and reflections move between minutes of full day or night.
    if (preview && dusk === 0 && (night === 0 || night === 1)) {
      if (city?.ctx.canvas.width !== base.canvas.width) {
        releaseCity()
        const canvas = document.createElement('canvas')
        canvas.width = base.canvas.width
        canvas.height = base.canvas.height
        const ctx = canvas.getContext('2d')!
        ctx.setTransform(base.getTransform())
        font(ctx)
        city = { ctx }
      }
      if (city.night !== night) {
        city.ctx.clearRect(0, -skyMargin, width, height)
        paintCity(city.ctx, night, dusk)
        city.night = night
      }
      base.drawImage(city.ctx.canvas, 0, -skyMargin, width, height)
    } else {
      paintCity(base, night, dusk)
    }
  }
  function paintCity(ctx: CanvasRenderingContext2D, night: number, dusk: number) {
    const letter = letters(ctx)
    const twilight = Math.max(0, (night - 0.5) * 2)
    const colors = { ...dayInk }
    for (const key of Object.keys(colors) as Tone[])
      colors[key] = tint(dayInk[key], nightInk[key], twilight)

    ctx.fillStyle = tint('#fcfaf5', '#142747', night ** 2)
    ctx.fill(silhouette)
    ctx.globalAlpha = (1 - night) * 0.93
    for (const { path, color } of facades) {
      ctx.fillStyle = color
      ctx.fill(path)
    }
    if (night > 0) {
      const road = ctx.createLinearGradient(0, 231, 0, shoreline)
      road.addColorStop(0, '#52719c')
      road.addColorStop(0.24, '#8ba4be')
      road.addColorStop(0.4, '#bec9d6')
      road.addColorStop(1, '#fcfaf5')
      ctx.globalAlpha = night * 0.86
      ctx.fillStyle = road
      ctx.fillRect(0, 231, width, shoreline - 231)
    }
    ctx.save()
    ctx.globalAlpha = 1
    for (const { path, day, night: evening, size } of paving) {
      ctx.lineWidth = size
      ctx.strokeStyle = tint(day, evening, night)
      ctx.stroke(path)
    }
    pavingDetails(
      letter,
      (x, y, skew, color) => {
        ctx.save()
        ctx.transform(1, 0, skew, 1, x, y)
        letter('│', 0, 0, color)
        ctx.restore()
      },
      (day, evening) => tint(day, evening, night),
    )
    ctx.restore()
    const ridgeOpacity = 1 - 0.35 * dusk
    // Keep the original overlap order while sharing the ink of consecutive glyphs.
    let tone: Tone | undefined
    for (const g of glyphs) {
      if (tone !== g.tone) {
        tone = g.tone
        ctx.fillStyle = colors[tone]
        ctx.globalAlpha = tone === 'haze' ? ridgeOpacity : 1
      }
      ctx.fillText(g.char, g.x, g.y)
    }
    ctx.save()
    // Stroke all characters first so the outlines never cross the leaves.
    ctx.lineJoin = 'round'
    ctx.lineWidth = palmRim.width
    ctx.strokeStyle = tint(palmRim.day, palmRim.night, night ** 3)
    for (const g of palms) {
      if (g.tone === 'palm' || g.tone === 'bark') ctx.strokeText(g.char, g.x, g.y)
    }
    for (const g of palms) letter(g.char, g.x, g.y, colors[g.tone])
    const opacity = 1 - night * 0.36
    gym(letter, opacity)
    ctx.globalAlpha = opacity
    ctx.strokeStyle = court.stroke
    ctx.lineWidth = court.size
    ctx.stroke(courtLines)
    ctx.transform(...netTransform)
    volleyballNet(letter, opacity)
    ctx.restore()
    fishing(ctx, night)
    ctx.globalAlpha = 1
  }

  return { paint, release: releaseCity }
}
