import { architecture } from '../skyline/scene/architecture'
import { court, netTransform, dx, dy, width, height, skyMargin } from '../skyline/scene/geometry'
import { palmRim, washes, dayInk, type Letter } from '../skyline/scene/palette'
import { promenade, pavingDetails, gym, volleyballNet } from '../skyline/scene/promenade'
import { disk, waves } from '../skyline/scene/sky'

export function GET() {
  // Group glyphs on each baseline so the no-script illustration needs few SVG nodes.
  const rows = new Map<string, { xs: string[]; chars: string }>()
  const letter: Letter = (ch, x, y, color, opacity = 1) => {
    const attrs =
      'y="' + y.toFixed(1) + '" fill="' + color + '" opacity="' + opacity.toFixed(2) + '"'
    const row = rows.get(attrs) ?? { xs: [], chars: '' }
    row.xs.push((x - 1.6).toFixed(1))
    row.chars += ch
    rows.set(attrs, row)
  }
  function printRows() {
    let text = ''
    for (const [attrs, row] of rows) {
      text += '<text ' + attrs + ' x="' + row.xs.join(' ') + '">' + row.chars + '</text>'
    }
    rows.clear()
    return text
  }
  const { city, palms, skyOnly } = architecture()
  // Keep the static sun in the open sky so the building tint can sit behind the type.
  const sunX = 206
  disk(skyOnly(letter), sunX, 43, 42, dayInk.terra)
  for (const glyph of city) letter(glyph.char, glyph.x, glyph.y, dayInk[glyph.tone])
  waves(letter, dayInk.ink, dayInk.terra, sunX)
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -' +
    skyMargin +
    ' ' +
    width +
    ' ' +
    height +
    '" font-family="Menlo,monospace" font-size="5.9" font-weight="bold" dominant-baseline="central">'
  svg += `<g transform="translate(0 ${-dy / 2}) scale(${dx} ${dy})" opacity=".93">`
  for (const [name, color] of Object.entries(washes)) {
    const cells = city
      .filter((g) => g.wash === name)
      .map((g) => `M${Math.round(g.x / dx - 0.5)} ${Math.round(g.y / dy)}h1v1h-1Z`)
      .join('')
    svg += `<path fill="${color}" d="${cells}"/>`
  }
  svg += '</g>'
  for (const { day, size, d } of promenade)
    svg += `<path fill="none" stroke="${day}" stroke-width="${size}" d="${d}"/>`
  pavingDetails(letter, (x, y, skew, color) => {
    svg += `<text fill="${color}" text-anchor="middle" transform="matrix(1 0 ${skew.toFixed(3)} 1 ${x.toFixed(1)} ${y})">│</text>`
  })
  gym(letter)
  svg += printRows()
  for (const g of palms) letter(g.char, g.x, g.y, dayInk[g.tone])
  svg += `<defs><g id="palms">${printRows()}</g></defs><use href="#palms" stroke="${palmRim.day}" stroke-width="${palmRim.width}" stroke-linejoin="round"/><use href="#palms"/>`
  svg += `<path fill="none" stroke="${court.stroke}" stroke-width="${court.size}" stroke-linejoin="round" d="${court.d}"/>`
  volleyballNet(letter)
  svg += `<g transform="matrix(${netTransform.join(' ')})">${printRows()}</g>`
  return new Response(svg + '</svg>', { headers: { 'Content-Type': 'image/svg+xml' } })
}
