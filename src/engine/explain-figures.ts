import { arrow, BLUE, INK, label, RED, type Scene } from './scene'

/* שרטוטים קבועים לפיתוח של התאוצה הצנטריפטלית: שתי נקודות על המעגל, ואז שני חצי המהירות מאותה נקודה. */

type C = CanvasRenderingContext2D
const PURPLE = '#6d2fa8'
/** לא מוחלף בסימון של הכיתה: באותו נושא α היא תאוצה זוויתית */
const THETA = 'θ\u2060'
/** שתי הנקודות, משני צידי ראש המעגל */
const A = (65 * Math.PI) / 180
const B = (115 * Math.PI) / 180

const still = (name: string, draw: (c: C, w: number, h: number) => void): Scene => ({
  still: true,
  duration: 1,
  revealUntil: 1,
  label: name,
  draw: (c, { w, h }) => {
    c.fillStyle = '#f4f8fb'
    c.fillRect(0, 0, w, h)
    draw(c, w, h)
  },
})

function arc(c: C, x: number, y: number, r: number, from: number, to: number, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  // הזוויות נמדדות נגד כיוון השעון, ובציור ציר y יורד
  c.arc(x, y, r, -from, -to, true)
  c.stroke()
}

function segment(c: C, x1: number, y1: number, x2: number, y2: number) {
  c.strokeStyle = INK
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.stroke()
}

export const twoPoints = () =>
  still('שתי נקודות על המעגל, והמהירות בכל אחת מהן', (c, w, h) => {
    const r = h - 92
    const [cx, cy] = [w / 2, h - 18]
    const at = (angle: number, radius = r): [number, number] => [cx + radius * Math.cos(angle), cy - radius * Math.sin(angle)]
    c.setLineDash([6, 5])
    arc(c, cx, cy, r, 0, Math.PI, INK, 1.5)
    c.setLineDash([])
    arc(c, cx, cy, r, A, B, BLUE, 5)
    for (const angle of [A, B]) segment(c, cx, cy, ...at(angle))
    arc(c, cx, cy, 34, A, B, INK, 1.5)
    label(c, THETA, cx, cy - 42)
    label(c, 'Δs', cx, cy - r - 10, BLUE)
    for (const [angle, name, side] of [
      [A, 'א׳', 1],
      [B, 'ב׳', -1],
    ] as const) {
      const [x, y] = at(angle)
      arrow(c, x, y, x - 62 * Math.sin(angle), y - 62 * Math.cos(angle), RED)
      c.fillStyle = INK
      c.beginPath()
      c.arc(x, y, 5, 0, Math.PI * 2)
      c.fill()
      label(c, name, x + side * 18, y + 6)
      label(c, side > 0 ? 'v₁' : 'v₂', x - 62 * Math.sin(angle) - (side > 0 ? -4 : 14), y - 62 * Math.cos(angle) - 6, RED)
      label(c, 'R', ...at(angle + side * 0.09, r * 0.6))
    }
  })

export const velocityChange = () =>
  still('שני חצי המהירות מאותה נקודה, והשינוי ביניהם', (c, w, h) => {
    const long = Math.min(w * 0.6, (h - 50) / 0.85)
    const [px, py] = [w / 2 + long * 0.45, h / 2]
    const end = (angle: number): [number, number] => [px - long * Math.sin(angle), py - long * Math.cos(angle)]
    const [one, two] = [end(A), end(B)]
    arrow(c, px, py, ...one, RED)
    arrow(c, px, py, ...two, RED)
    arrow(c, ...one, ...two, PURPLE)
    arc(c, px, py, 40, Math.PI - (25 * Math.PI) / 180, Math.PI + (25 * Math.PI) / 180, INK, 1.5)
    label(c, THETA, px - 54, py + 5)
    label(c, 'v₁', (px + one[0]) / 2, (py + one[1]) / 2 - 10, RED)
    label(c, 'v₂', (px + two[0]) / 2, (py + two[1]) / 2 + 20, RED)
    label(c, 'Δv', one[0] - 10, py + 5, PURPLE, 'right')
  })
