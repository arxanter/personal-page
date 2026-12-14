// The same seed and algorithm version always produce the same print.
// Only the seed is user-supplied. Its characters never enter the SVG.
export function printV1(seed: string) {
  let state = 2166136261
  for (const char of seed) state = Math.imul(state ^ char.codePointAt(0)!, 16777619) >>> 0
  const family = state % 8
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const { sin, cos, PI, round } = Math
  const tau = 2 * PI
  const paper = '#f2efe6',
    ink = '#193655',
    red = '#dc5028'
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480" viewBox="0 0 960 480">'
  svg += '<rect width="960" height="480" fill="' + paper + '"/>'
  function circle(x: number, y: number, r: number, color: string) {
    svg += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '"/>'
  }
  function line(a: number, b: number, c: number, d: number, stroke: string, weight: number) {
    svg +=
      '<path d="M' +
      [a, b] +
      'L' +
      [c, d] +
      '" fill="none" stroke="' +
      stroke +
      '" stroke-width="' +
      weight +
      '"/>'
  }
  function marks(x: number, y: number, w: number, h: number) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++) {
        const px = x + i * 15,
          py = y + j * 15
        if (random() < 0.18) {
          line(px - 4, py, px + 4, py, ink, 1.5)
          line(px, py - 4, px, py + 4, ink, 1.5)
        } else circle(px, py, 1.6, ink)
      }
  }
  function ring(x: number, y: number, r: number, color: string, width: number) {
    svg +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" stroke="' +
      color +
      '" stroke-width="' +
      width +
      '" fill="none"/>'
  }
  function stripes(x: number, y: number, r: number, color: string) {
    for (let h = -r + 2; h < r; h += 7) {
      const dx = round(Math.sqrt(r * r - h * h))
      line(x - dx, y + h, x + dx, y + h, color, 4)
    }
  }
  if (random() < 0.5) svg += '<g transform="translate(960 0) scale(-1 1)">'
  else svg += '<g>'
  const drift = round(random() * 70) - 35
  const f = random() * tau
  if (family === 0) {
    // Interference between two offset wave fronts.
    marks(62, 70, 10, 6)
    circle(692 + drift, 146, 87, red)
    for (let j = 0; j < 39; j++) {
      const y = 212 + j * 6
      const d = round(104 * sin(j * 0.065 + f))
      svg +=
        '<path d="M-25 ' +
        y +
        ' C165 ' +
        (y + 70 + d) +
        ' 215 ' +
        (y - 195) +
        ' 440 ' +
        (y - 56 + d) +
        ' S740 ' +
        (y + 140 - d) +
        ' 1000 ' +
        (y - 70) +
        '" fill="none" stroke="' +
        ink +
        '" stroke-width="2.6"/>'
    }
  } else if (family === 1) {
    // A slowly precessing orbit projected on paper.
    marks(672, 270, 16, 10)
    stripes(648, 173, 116 + drift, red)
    for (let j = 0; j < 43; j++) {
      const angle = round(j * (2.5 + 0.4 * cos(f)) + f * 10)
      svg +=
        '<ellipse rx="255" ry="' +
        (90 + round(22 * sin(j * 0.13 + f))) +
        '" transform="translate(' +
        (382 + drift + j * 2) +
        ' 240) rotate(' +
        angle +
        ')" fill="none" stroke="' +
        ink +
        '" stroke-width="2.3"/>'
    }
    circle(215, 350 + drift, 23, red)
  } else if (family === 2) {
    // Offsets accumulate like overlapping sheets in a print.
    marks(80, 305, 11, 8)
    circle(295 + drift, 154, 83, red)
    for (let j = 0; j < 36; j++) {
      const x = 246 + 6 * j,
        y = 113 + round(66 * cos(j * 0.096 + f))
      svg +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="338" height="265" rx="' +
        (22 + j * 2) +
        '" fill="none" stroke="' +
        ink +
        '" stroke-width="2.6" transform="rotate(' +
        (j - 18) +
        ' ' +
        (x + 169) +
        ' ' +
        (y + 132) +
        ')"/>'
    }
    stripes(791, 348, 68, ink)
  } else if (family === 3) {
    // Two sets of contours with a shared horizon.
    marks(700 + drift, 66, 11, 7)
    const cy = round(300 + 50 * sin(f))
    for (let j = 0; j < 33; j++) ring(322 + drift, cy, 18 + j * 7, ink, 3)
    circle(608, 246, 123 + drift, paper)
    stripes(608, 246, 121 + drift, red)
    for (let j = 0; j < 13; j++) line(391, cy + j * 9, 970, cy + j * 9, ink, 3)
    circle(322 + drift, cy, 15, red)
  } else if (family === 4) {
    // Radial traces with an uneven outer edge.
    marks(66, 330, 13, 6)
    circle(638 + drift, 210, 123, red)
    for (let j = 0; j < 155; j++) {
      const a = (j * tau) / 155
      const r = 195 + 37 * sin(a * 3 + f) + 18 * cos(a * 7)
      const x = 422 + drift,
        y = 228
      line(
        x + round(67 * cos(a)),
        y + round(67 * sin(a)),
        x + round(r * cos(a + 0.23)),
        y + round(r * sin(a + 0.23)),
        ink,
        2.7,
      )
    }
  } else if (family === 5) {
    // A fan of folded lines.
    stripes(270, 176 + drift, 124, red)
    marks(723, 319, 11, 7)
    for (let j = 0; j < 50; j++) {
      const x = 341 + round(68 * cos(f + j * 0.071))
      const y = 65 + j * 7
      svg +=
        '<path d="M75 ' +
        (y + 95) +
        ' L' +
        x +
        ' ' +
        (y - 20) +
        ' L596 ' +
        (423 - j * 7) +
        ' L965 ' +
        (y - 205) +
        '" fill="none" stroke="' +
        ink +
        '" stroke-width="2.6"/>'
    }
  } else if (family === 6) {
    // An archipelago on a type grid.
    const size = 23
    for (let j = 0; j < 37; j++)
      for (let k = 0; k < 16; k++) {
        const height = sin(j * 0.32 + f) + cos(k * 0.38 + f) + sin(0.23 * (j - k))
        const fill = (j - 24) ** 2 + (k - 7) ** 2 < 36 + drift * 0.45 ? red : ink
        circle(66 + j * size, 68 + k * size, round((5.5 + height * 1.55) * 10) / 10, fill)
      }
  } else {
    // Nested sails.
    marks(85, 62, 11, 7)
    circle(419 + drift, 212, 101, red)
    for (let j = 0; j < 42; j++) {
      const x = 620 + drift - j * 6
      const y = 35 + j * 9
      svg +=
        '<path d="M' +
        x +
        ' ' +
        y +
        ' Q' +
        (876 + drift) +
        ' ' +
        (286 + round(65 * sin(f))) +
        ' ' +
        (776 - j * 12) +
        ' 424 H' +
        (95 + j * 6) +
        ' Z" fill="none" stroke="' +
        ink +
        '" stroke-width="2.4"/>'
    }
  }
  return svg + '</g></svg>'
}
