import {
  architecture,
  equipment,
  palmRim,
  promenade,
  bikeMarks,
  bikeSymbol,
  washes,
  dx,
  dy,
  dayInk,
  disk,
  waves,
  width,
  skyMargin,
  height,
  type Letter,
} from '../lib/skyline'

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
  disk(skyOnly(letter), 269, 43, 42, dayInk.terra)
  for (const glyph of city) letter(glyph.char, glyph.x, glyph.y, dayInk[glyph.tone])
  waves(letter, dayInk.ink, dayInk.terra, 269)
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
  for (const { day, size, d, dash } of promenade)
    svg += `<path fill="none" stroke="${day}" stroke-width="${size}" stroke-dasharray="${dash?.join(' ') ?? 'none'}" d="${d}"/>`
  for (const x of bikeMarks)
    svg += `<g transform="translate(${x} 228)"><path d="M-7 0H7" stroke="${promenade[0].day}" stroke-width="8"/><path fill="none" stroke="#365767" stroke-width=".92" d="${bikeSymbol}"/></g>`
  svg += printRows()
  for (const g of palms) letter(g.char, g.x, g.y, dayInk[g.tone])
  svg += `<defs><g id="palms">${printRows()}</g></defs><use href="#palms" stroke="${palmRim.day}" stroke-width="${palmRim.width}" stroke-linejoin="round"/><use href="#palms"/>`
  for (const { stroke, size, d } of equipment) {
    svg += `<path fill="none" stroke="${stroke}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`
  }
  return new Response(svg + '</svg>', { headers: { 'Content-Type': 'image/svg+xml' } })
}
