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

/** מלבן של שני רכיבים והחץ שהם מרכיבים. at: נקודת ההתחלה, dx ו־dy בפיקסלים */
function parts(c: C, x: number, y: number, dx: number, dy: number, names: [whole: string, across: string, up: string]) {
  c.setLineDash([5, 4])
  segment(c, x + dx, y, x + dx, y + dy)
  segment(c, x, y + dy, x + dx, y + dy)
  c.setLineDash([])
  arrow(c, x, y, x + dx, y, BLUE)
  arrow(c, x, y, x, y + dy, BLUE)
  arrow(c, x, y, x + dx, y + dy, RED)
  label(c, names[1], x + dx / 2, y + (dy < 0 ? 22 : -10), BLUE)
  label(c, names[2], x + (dx > 0 ? -8 : 8), y + dy / 2, BLUE, dx > 0 ? 'right' : 'left')
  label(c, names[0], x + dx / 2 - Math.sign(dx) * 12, y + dy / 2 - 12, RED)
}

/** מהירות הזריקה ושני הרכיבים שלה */
export const throwParts = () =>
  still('מהירות הזריקה והרכיבים שלה', (c, w, h) => {
    const up = h - 84
    const across = up * 1.6
    const [x, y] = [w / 2 - across / 2, h - 40]
    parts(c, x, y, across, -up, ['v₀', 'vₓ', 'v₀ᵧ'])
    const angle = Math.atan2(up, across)
    arc(c, x, y, 44, 0, angle, INK, 1.5)
    label(c, 'θ', x + 58 * Math.cos(angle / 2), y - 58 * Math.sin(angle / 2) + 5)
  })

/** מסלול הזריקה: השיא באמצע הזמן, והנחיתה בסופו */
export const throwTimes = () =>
  still('מסלול הזריקה, עם הזמן עד השיא והזמן עד הנחיתה', (c, w, h) => {
    const [left, right, ground, top] = [50, w - 50, h - 40, 48]
    segment(c, 16, ground, w - 16, ground)
    c.strokeStyle = RED
    c.lineWidth = 2.5
    c.beginPath()
    for (let i = 0; i <= 40; i++) c.lineTo(left + ((right - left) * i) / 40, ground - (ground - top) * 4 * (i / 40) * (1 - i / 40))
    c.stroke()
    const middle = (left + right) / 2
    c.setLineDash([5, 4])
    segment(c, middle, ground, middle, top)
    c.setLineDash([])
    label(c, 'h', middle + 14, (top + ground) / 2, BLUE)
    for (const [x, y, name] of [
      [left, ground, 't = 0'],
      [middle, top, 't₁'],
      [right, ground, 't₂'],
    ] as const) {
      c.fillStyle = INK
      c.beginPath()
      c.arc(x, y, 5, 0, Math.PI * 2)
      c.fill()
      label(c, name, x, y === top ? y - 12 : y + 24)
    }
  })

/** מטוטלת קונית מהצד: המתיחות, שני הרכיבים שלה והמשקל */
export const coneParts = () =>
  still('הכוחות על משקולת שמסתובבת על חוט', (c, w, h) => {
    const angle = (35 * Math.PI) / 180
    const [px, py] = [w / 2 - 40, 14]
    const long = (h - 78) / Math.cos(angle)
    const [x, y] = [px + long * Math.sin(angle), py + long * Math.cos(angle)]
    c.setLineDash([5, 4])
    segment(c, px, py, px, y)
    c.setLineDash([])
    segment(c, px, py, x, y)
    arc(c, px, py, 34, -Math.PI / 2, -Math.PI / 2 + angle, INK, 1.5)
    label(c, 'θ', px + 15, py + 52)
    const pull = long * 0.62
    const [dx, dy] = [-pull * Math.sin(angle), -pull * Math.cos(angle)]
    c.setLineDash([5, 4])
    segment(c, x, y + dy, x + dx, y + dy)
    c.setLineDash([])
    arrow(c, x, y, x, y + dy, BLUE)
    arrow(c, x, y, x + dx, y, BLUE)
    arrow(c, x, y, x + dx, y + dy, RED)
    arrow(c, x, y, x, y + 46, PURPLE)
    c.fillStyle = INK
    c.beginPath()
    c.arc(x, y, 8, 0, Math.PI * 2)
    c.fill()
    label(c, 'T', x + dx + 26, y + dy + 14, RED)
    label(c, 'T cosθ', x + 8, y + dy * 0.6, BLUE, 'left')
    label(c, 'T sinθ', x + dx / 2 - 10, y + 24, BLUE)
    label(c, 'mg', x + 10, y + 42, PURPLE, 'left')
  })

/** גוף במעגל אנכי בזווית θ מהתחתית: המתיחות, והמשקל מפורק לרדיוס ולמשיק */
export const weightParts = () =>
  still('המשקל מפורק לרכיב לאורך הרדיוס ולרכיב לאורך המשיק', (c, w, h) => {
    const angle = (40 * Math.PI) / 180
    const r = h * 0.55
    const [cx, cy] = [w / 2 - 50, 16]
    const [x, y] = [cx + r * Math.sin(angle), cy + r * Math.cos(angle)]
    c.setLineDash([5, 4])
    arc(c, cx, cy, r, -Math.PI, 0, INK, 1.5)
    segment(c, cx, cy, cx, cy + r)
    c.setLineDash([])
    segment(c, cx, cy, x, y)
    arc(c, cx, cy, 32, -Math.PI / 2, -Math.PI / 2 + angle, INK, 1.5)
    label(c, 'θ', cx + 17, cy + 50)
    const mg = h * 0.34
    const out = mg * Math.cos(angle)
    const along = mg * Math.sin(angle)
    const [ox, oy] = [x + out * Math.sin(angle), y + out * Math.cos(angle)]
    const [ax, ay] = [x - along * Math.cos(angle), y + along * Math.sin(angle)]
    c.setLineDash([5, 4])
    segment(c, ox, oy, x, y + mg)
    segment(c, ax, ay, x, y + mg)
    c.setLineDash([])
    arrow(c, x, y, ox, oy, BLUE)
    arrow(c, x, y, ax, ay, BLUE)
    arrow(c, x, y, x, y + mg, PURPLE)
    arrow(c, x, y, x - mg * 0.9 * Math.sin(angle), y - mg * 0.9 * Math.cos(angle), RED)
    c.fillStyle = INK
    c.beginPath()
    c.arc(x, y, 7, 0, Math.PI * 2)
    c.fill()
    label(c, 'mg cosθ', ox + 8, oy, BLUE, 'left')
    label(c, 'mg sinθ', ax - 6, ay + 20, BLUE, 'right')
    label(c, 'mg', x + 8, y + mg + 6, PURPLE, 'left')
    label(c, 'T', x - mg * 0.45 * Math.sin(angle) + 16, y - mg * 0.45 * Math.cos(angle) + 4, RED)
  })
