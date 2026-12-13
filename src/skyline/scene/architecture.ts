import { cols, dx, dy, hash, landmarks } from './geometry.ts'
import type { Tone, Wash, Letter } from './palette.ts'

export interface Glyph {
  wash?: Wash
  distant?: boolean
  x: number
  y: number
  char: string
  tone: Tone
  window: boolean
}

export function architecture() {
  const { sail, collserola, sagrada: center, glories } = landmarks
  const cells = new Map<number, Glyph>()
  let wash: Wash | undefined
  let distant = true
  function put(col: number, row: number, char: string, tone: Tone = 'ink', window = false) {
    if (col < 0 || col >= cols || row < 0) return
    cells.set(row * cols + col, {
      x: (col + 0.5) * dx,
      y: row * dy,
      char,
      tone,
      window,
      wash,
      distant,
    })
  }
  function stamp(x: number, y: number, text: string, tone: Tone = 'ink') {
    for (const ch of text) {
      if (ch !== ' ') put(x, y, ch, tone)
      x++
    }
  }
  // Collserola. The foothills have a denser texture down to the rooftops.
  const crest = [
    33, 32, 34, 36, 34, 33, 31, 29, 26, 28, 25, 24, 29, 31, 28, 27, 30, 31, 30, 31, 32, 30, 32, 34,
    33, 32, 30, 29, 32, 34, 33, 30, 31, 29, 28, 32, 34,
  ]
  function ridgeTop(x: number) {
    const position = (x / cols) * (crest.length - 1)
    const i = Math.floor(position)
    const ridge = crest[i] + (crest[i + 1] - crest[i]) * (position - i)
    return Math.round(ridge + hash(x) - 0.5)
  }
  for (let x = 0; x < cols; x++) {
    const top = ridgeTop(x)
    const foothills = 34 + 2.4 * Math.sin(x * 0.24) + 1.2 * Math.cos(x * 0.43)
    for (let y = top; y < 48; y++) {
      const near = y >= foothills
      const dense = hash(y * cols + x) > (near ? 0.62 : 0.8)
      put(x, y, dense || y === top ? '+' : '·', near ? 'foothills' : 'haze')
    }
  }
  // Torre de Collserola sits on Turó de la Vilana, behind the rooftops.
  const towerBase = ridgeTop(collserola) + 1
  const aerial = towerBase - 11
  put(collserola, aerial, '+', 'terra')
  put(collserola, aerial + 1, '|', 'block')
  put(collserola, aerial + 2, '|', 'block')
  stamp(collserola - 1, aerial + 3, '[=]', 'block')
  stamp(collserola - 1, aerial + 4, '|#|', 'terrace')
  stamp(collserola - 1, aerial + 5, '[=]', 'block')
  for (let y = aerial + 6; y < towerBase; y++) put(collserola, y, '|', 'terrace')
  stamp(collserola - 1, towerBase, '─┴─', 'foothills')

  distant = false
  function district(
    from: number,
    to: number,
    base: number,
    min: number,
    span: number,
    back: boolean,
  ) {
    for (let x = from; x < to;) {
      const size = 3 + Math.floor(hash(x + base) * 5)
      const roof = base - min - Math.floor(hash(2 * x + base) * span)
      if (hash(x * 5) > 0.5) put(x + 1, roof - 1, 'i', back ? 'ridge' : 'stone')
      for (let j = 0; j < size && x + j < to; j++) {
        for (let y = roof; y <= base; y++) {
          const edge = j === size - 1
          const pane = !edge && j % 2 === 1 && y % 2 === 0 && y !== roof
          const color = back ? 'far' : edge || pane ? 'terrace' : 'block'
          put(
            x + j,
            y,
            y === roof ? '=' : edge ? '|' : pane ? '▪' : j % 2 ? ':' : back ? '·' : 'I',
            color,
            pane && !back,
          )
        }
      }
      x += size
    }
  }
  district(0, cols, 47, 6, 5, true)
  district(0, cols, 48, 3, 7, false)

  // Sagrada Família. Six tapering bell towers, central lantern and a stepped façade.
  function spire(x: number, top: number, main: boolean, back: boolean) {
    wash = undefined
    const dark = back ? 'stone' : 'ink'
    const lit = back ? 'stone' : 'shadow'
    const start = top + 4
    if (main) {
      stamp(x, top, '|')
      stamp(x - 1, top + 1, '+#+')
      put(x, top + 2, '#')
      stamp(x - 1, top + 3, '/M\\', 'shadow')
    } else {
      put(x, top, '*', back ? 'stone' : 'terra')
      stamp(x - 1, top + 1, '(O)', back ? 'ridge' : 'terra')
      put(x, top + 2, '#', dark)
      stamp(x - 1, top + 3, '/M\\', dark)
    }
    for (let y = start; y <= 45; y++) {
      const v = (y - start) / (45 - start)
      const half = Math.floor(1.06 + Math.sqrt(v) * (main ? 3.5 : 1.9))
      for (let j = -half; j <= half; j++) {
        const edge = Math.abs(j) === half
        const pane = j % 2 === 0 && v > 0.25 && y % 3 !== 0
        const ch = edge ? (j < 0 ? '/' : '\\') : pane ? 'o' : y % 4 === 0 ? '=' : '#'
        wash = j > 0 ? 'stoneShade' : 'stoneLight'
        put(x + j, y, ch, pane ? lit : j < 0 && !edge ? 'shadow' : dark, pane && !back && !edge)
      }
    }
  }
  spire(center, 7, true, false)
  for (const sign of [-1, 1]) {
    spire(center + sign * 5, 15, false, true)
    spire(center + sign * 10, 19, false, false)
    spire(center + sign * 17, 23, false, false)
  }
  for (let y = 29; y <= 47; y++) {
    const half = Math.min(19, Math.floor((y - 29) * 1.19))
    for (let j = -half; j <= half; j++) {
      const edge = Math.abs(j) === half
      const rib = Math.abs(j) % 5 === 0
      wash = j > 0 ? 'stoneShade' : 'stoneLight'
      put(
        center + j,
        y,
        edge ? (j < 0 ? '/' : '\\') : rib ? 'H' : (y + j) % 3 ? '#' : ':',
        edge || rib ? 'ink' : j < 0 ? 'stone' : 'shadow',
      )
    }
  }
  wash = 'stoneLight'
  stamp(center - 1, 34, '/O\\', 'terra')
  stamp(center - 2, 35, '(o#o)', 'stone')
  stamp(center - 1, 36, '\\O/', 'terra')
  for (const x of [center - 10, center - 3, center + 4]) {
    stamp(x + 1, 40, '/M\\', 'stone')
    stamp(x, 41, '/###\\')
    for (let y = 42; y <= 46; y++) stamp(x, y, 'H|||H')
    stamp(x, 42, 'H/M\\H', 'sandstone')
  }

  // Keep Torre Glòries below the inner spires of the Sagrada Família.
  // Sample just inside the dome so the top of Torre Glòries is round.
  const towerTop = 18
  for (let y = towerTop; y <= 46; y++) {
    const v = (y - towerTop + 0.25) / (46 - towerTop + 0.25)
    const radius = 6.2 * Math.sqrt(1 - (1 - v) ** 4)
    for (let j = -Math.round(radius); j <= Math.round(radius); j++) {
      const u = j / radius
      const edge = Math.abs(u) > 0.86
      const pane = !edge && hash(y * 37 + j) > 0.72
      const tone = edge
        ? 'ink'
        : u > 0.32
          ? 'shadow'
          : u < -0.61
            ? 'stone'
            : u < -0.15
              ? 'glint'
              : 'glass'
      const ch = edge ? '#' : pane ? '▪' : y % 3 === 0 ? '=' : j % 2 ? ':' : 'H'
      wash = u > 0.3 ? 'glassShade' : 'glassLight'
      put(glories + j, y, ch, pane && y > 25 && y < 42 && hash(y + j) > 0.37 ? 'terra' : tone, pane)
    }
  }

  // W Barcelona. The curved edge faces the basilica.
  const sailTop = 25
  const sailBase = 45
  const left = sail - 10
  for (let y = sailTop; y < sailBase; y++) {
    const v = (y - sailTop) / (sailBase - sailTop)
    const right = sail - 8 + Math.round(18 * Math.sqrt(v * (2 - v)))
    for (let x = left; x <= right; x++) {
      wash = x <= left + 2 ? 'glassShade' : 'glassLight'
      put(
        x,
        y,
        x === right ? '\\' : x === left ? '|' : y % 2 ? '=' : '+',
        x === right || x <= left + 2 ? 'ink' : 'glass',
        x > left + 2 && x < right && y % 3 === 0 && x % 3 === 0,
      )
    }
  }
  // The hotel terrace opens directly onto the promenade.
  const terraceEnd = sail + 14
  wash = 'glassLight'
  for (let x = 0; x < terraceEnd; x++) {
    put(x, sailBase, '=', 'terrace')
    put(x, sailBase + 1, x % 3 === 0 ? '|' : '·', 'glass')
    put(x, sailBase + 2, '─', 'block')
  }
  wash = undefined
  // The waterfront steps down in front of the basilica. Each pair gives a
  // building's right edge (exclusive) and the number of rows below its roof.
  const waterfront = [
    [37, 6],
    [44, 4],
    [50, 5],
    [58, 4],
    [65, 5],
    [76, 4],
    [85, 3],
    [91, 4],
    [99, 5],
    [108, 4],
    [114, 5],
    [121, 6],
    [129, 5],
    [137, 4],
    [144, 5],
  ]
  let start = terraceEnd
  for (const [end, rows] of waterfront) {
    const roof = 47 - rows
    const pale = rows % 2 === 1
    for (let x = start; x < end; x++) {
      const edge = x === end - 1
      const opening = (x - start) % 2 === 1
      put(x, roof, '=', rows > 3 ? 'terrace' : 'block')
      for (let y = roof + 1; y <= 47; y++) {
        if (edge) put(x, y, '|', 'terrace')
        else if (opening && y % 2 === 0) put(x, y, '▪', 'terrace', true)
        else {
          const wall = pale ? 'I' : '·'
          put(x, y, opening ? (y === 47 ? 'I' : ':') : wall, pale ? 'far' : 'block')
        }
      }
    }
    if (rows >= 4) put(start + 1, roof - 1, 'i', 'stone')
    start = end
  }
  for (let x = 0; x < cols; x++) {
    put(x, 48, '=', 'ink')
    for (let y = 54; y <= 61; y++) {
      const noise = hash(x + y * cols)
      if (noise > (x > 87 && y < 60 ? 0.82 : 0.64)) put(x, y, noise > 0.92 ? '-' : '·', 'sand')
    }
    put(x, 61, x % 4 ? '~' : '=', 'foam')
  }

  // The leaves use the same type as the city, with tighter spacing along each frond.
  const palms: Glyph[] = []
  function palm(x: number, sand: number, height: number, lean: number) {
    const top = sand - height
    const scale = height / 62
    function mark(px: number, py: number, char: string, tone: Tone) {
      // The window layer sits above the palms. Keep the facade but switch off hidden lights.
      for (let row = Math.ceil((py - 3.8) / dy); row <= (py + 3.8) / dy; row++) {
        for (let col = Math.ceil((px - 2.8) / dx - 0.5); col <= (px + 2.8) / dx - 0.5; col++) {
          const behind = cells.get(row * cols + col)
          if (behind) behind.window = false
        }
      }
      palms.push({ x: px, y: py, char, tone, window: false })
    }
    for (let d = 2; d < height; d += 4) {
      const cx = x + lean * Math.sin(((d / height) * Math.PI) / 2)
      const tone = top + d < 233 ? 'bark' : 'shadow'
      mark(cx - 0.8, top + d, '|', tone)
      mark(cx + 0.8, top + d, '|', tone)
      if (d % 8 === 2) mark(cx, top + d, '-', tone)
    }
    for (let i = -2; i <= 2; i++) mark(x + lean + i * 3, sand - 1, i ? '_' : '=', 'sand')
    function frond(...marks: [number, number, string][]) {
      for (const dir of [-1, 1]) {
        const falling = dir > 0 ? '\\' : '/'
        const rising = dir > 0 ? '/' : '\\'
        for (const [u, v, char] of marks) {
          const leaf = char === '/' ? rising : char === '\\' ? falling : char
          const px = x + dir * u * scale
          const py = top + (v + (dir * u) / 12) * scale
          mark(px, py, leaf, 'palm')
          if (char === '=') mark(px + dir, py + 1.5 * scale, falling, 'palm')
          else if (char === '/' || char === '\\') mark(px + dir * 1.3 * scale, py, leaf, 'palm')
        }
      }
    }
    frond([1, -3, '|'], [2, -6, '/'], [3, -9, '/'], [5, -12, '/'], [8, -14, '-'])
    frond(
      [4, -3, '/'],
      [6, -5, '/'],
      [8, -7, '/'],
      [10, -8, '='],
      [13, -9, '='],
      [16, -9, '-'],
      [19, -8, '·'],
    )
    frond(
      [4, -1, '='],
      [7, -2, '='],
      [10, -3, '='],
      [13, -3, '='],
      [16, -2, '='],
      [19, 0, '\\'],
      [21, 3, '\\'],
    )
    frond([3, 1, '='], [6, 1, '='], [9, 2, '='], [12, 4, '\\'], [14, 7, '\\'], [15, 10, '|'])
    frond([2, 3, '\\'], [4, 5, '\\'], [6, 8, '\\'], [7, 11, '|'], [7, 14, '|'])
    mark(x, top, '#', 'palm')
  }
  palm(26, 257, 64, -5)
  palm(68, 252, 49, 5)
  palm(263, 255, 58, -5)
  palm(458, 257, 55, 5)
  // A sky glyph can straddle four cells. Skip it whole if any of them contains
  // a mountain, mast or building, keeping the type intact along the horizon.
  const occupied = new Uint8Array(cols * 49)
  for (const index of cells.keys()) {
    if (index < occupied.length) occupied[index] = 1
  }
  function skyOnly(draw: Letter): Letter {
    return (ch, x, y, color, opacity) => {
      const col = Math.max(0, Math.min(cols - 2, Math.floor(x / dx - 0.5)))
      const i = Math.floor(y / dy) * cols + col
      if (occupied[i] || occupied[i + 1] || occupied[i + cols] || occupied[i + cols + 1]) return
      draw(ch, x, y, color, opacity)
    }
  }
  return { city: Array.from(cells.values()), palms, skyOnly }
}

export type Architecture = ReturnType<typeof architecture>
