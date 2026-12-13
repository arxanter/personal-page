export function brush(ctx: CanvasRenderingContext2D) {
  function line(color: string, size: number, ...points: number[]) {
    ctx.strokeStyle = color
    ctx.lineWidth = size
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.stroke()
  }
  function dot(x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  return { line, dot }
}

// Fit the ink of each glyph to a box centred at (x, y). The caller owns the font state.
export function typeBrush(c: CanvasRenderingContext2D, ink: string) {
  const metrics = new Map<string, TextMetrics>()
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  c.font = 'bold 64px Menlo,monospace'
  function part(char: string, x: number, y: number, w: number, h: number, color = ink, angle = 0) {
    let m = metrics.get(char)
    if (!m) {
      m = c.measureText(char)
      metrics.set(char, m)
    }
    const glyphWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
    const glyphHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    if (!glyphWidth || !glyphHeight) return
    c.save()
    c.translate(x, y)
    if (angle) c.rotate(angle)
    c.translate(-w / 2, -h / 2)
    c.scale(w / glyphWidth, h / glyphHeight)
    c.fillStyle = color
    c.fillText(char, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent)
    c.restore()
  }
  return part
}

export function tint(a: string, b: string, k: number) {
  const rgb = [1, 3, 5].map((i) => {
    const from = parseInt(a.slice(i, i + 2), 16)
    return Math.round(from + (parseInt(b.slice(i, i + 2), 16) - from) * k)
  })
  return 'rgb(' + rgb.join(',') + ')'
}
export function font(c: CanvasRenderingContext2D) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 5.9px Menlo,monospace'
}
