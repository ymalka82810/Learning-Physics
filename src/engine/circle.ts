import { arrow, BLUE, drawLandscape, INK, label, RED, type Scene } from './scene'
import { drawThing, SIZE, type ThingName } from './things'
import type { Skins } from './vehicles'

/*
 * תנועה מעגלית. אופקית: רואים מלמעלה. אנכית: מהצד, עם הקרקע.
 * הדרך לאורך המעגל היא s(t), והמקום מחושב ממנה. כך אותו ציור מתאר מהירות קבועה וגם תאוצה משיקית.
 */

export interface Circle {
  /** רדיוס המסלול, במטרים */
  R: number
  /** הדרך לאורך המעגל עד הרגע t, במטרים */
  s: (t: number) => number
  /** מעגל אנכי. בלעדיו אופקי, במבט מלמעלה */
  vertical?: boolean
  /** מאיפה מתחילים, ברדיאנים, נגד כיוון השעון מהנקודה הימנית. בלעדיו מהתחתית */
  from?: number
  who?: ThingName
  /** מה מחבר את הגוף למרכז */
  link?: 'rope' | 'arm' | 'road'
  /** מה כתוב ליד הרדיוס. בלעדיו R ואורכו */
  radius?: string
  /** מה כתוב מתחת לציור */
  note?: string
  /** גוף שני על אותו מסלול, עם הדרך שלו. דרך שלילית היא לכיוון ההפוך */
  second?: (t: number) => number
}

type C = CanvasRenderingContext2D

export function layout(w: number, h: number, vertical: boolean) {
  const ground = h - 22
  const radius = Math.max(30, Math.min(w * 0.3, (vertical ? h - 74 : h - 60) / 2))
  return { x: w / 2, y: vertical ? ground - radius - 8 : h / 2 + 4, radius, ground }
}

export function backdrop(c: C, w: number, h: number, vertical: boolean) {
  if (vertical) return drawLandscape(c, w, h, h - 22)
  c.fillStyle = '#e8f0e2'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d3e0cb'
  c.lineWidth = 1
  for (let x = 20; x < w; x += 28) for (let y = 16; y < h; y += 28) c.strokeRect(x, y, 3, 3)
}

/** המסלול עצמו, עם המרכז */
export function track(c: C, at: { x: number; y: number; radius: number }, link: Circle['link'] = 'road', dashed = false) {
  c.save()
  if (link === 'road' && !dashed) {
    c.strokeStyle = '#9aa0a8'
    c.lineWidth = 14
    c.beginPath()
    c.arc(at.x, at.y, at.radius, 0, Math.PI * 2)
    c.stroke()
  }
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.setLineDash([6, 5])
  c.beginPath()
  c.arc(at.x, at.y, at.radius, 0, Math.PI * 2)
  c.stroke()
  c.setLineDash([])
  c.fillStyle = INK
  c.beginPath()
  c.arc(at.x, at.y, 3.5, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

/** הגוף על המעגל. angle נמדד נגד כיוון השעון, וכלי רכב מסתובב עם המסלול */
export function body(c: C, who: ThingName, x: number, y: number, angle: number, skins: Skins) {
  const [width, height] = SIZE[who]
  const scale = Math.min(1, 34 / Math.max(width, height))
  c.save()
  c.translate(x, y)
  if (width > height) c.rotate(-angle - Math.PI / 2)
  drawThing(c, who, 0, (height * scale) / 2, skins, scale)
  c.restore()
}

export function drawCircle(c: C, view: { w: number; h: number; t: number; skins: Skins }, o: Circle) {
  const { w, h, t, skins } = view
  const vertical = o.vertical ?? false
  backdrop(c, w, h, vertical)
  const at = layout(w, h, vertical)
  track(c, at, o.link)
  const angle = (o.from ?? -Math.PI / 2) + o.s(t) / o.R
  const [x, y] = [at.x + at.radius * Math.cos(angle), at.y - at.radius * Math.sin(angle)]
  if (o.link === 'rope' || o.link === 'arm') {
    c.strokeStyle = INK
    c.lineWidth = o.link === 'arm' ? 3 : 1.8
    c.beginPath()
    c.moveTo(at.x, at.y)
    c.lineTo(x, y)
    c.stroke()
  }
  // הרדיוס, קבוע בצד, כדי שהכיתוב לא ירוץ עם הגוף
  c.strokeStyle = BLUE
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(at.x, at.y)
  c.lineTo(at.x + at.radius, at.y)
  c.stroke()
  label(c, o.radius ?? `R = ${o.R} m`, at.x + at.radius / 2, at.y - 6, BLUE)
  body(c, o.who ?? 'ball', x, y, angle, skins)
  if (o.second) {
    const other = (o.from ?? -Math.PI / 2) + o.second(t) / o.R
    body(c, o.who ?? 'ball', at.x + at.radius * Math.cos(other), at.y - at.radius * Math.sin(other), other, skins)
  }
  // המהירות משיקה למעגל
  const speed = o.s(t + 0.01) - o.s(t)
  if (speed > 1e-9) arrow(c, x, y, x - 34 * Math.sin(angle), y - 34 * Math.cos(angle), RED)
  label(c, 'v', x - 44 * Math.sin(angle), y - 44 * Math.cos(angle) + 5, RED)
  if (o.note) label(c, o.note, w / 2, 16)
}

/** מהירות קבועה v, או תאוצה משיקית a מתוך מנוחה */
export const around = (v: number) => (t: number) => v * t
export const speeding = (a: number) => (t: number) => (a * t * t) / 2

export function circleScene(o: Circle & { label: string; duration?: number }): Scene {
  const duration = o.duration ?? 4
  return {
    duration,
    revealUntil: duration * 0.3,
    label: o.label,
    draw: (c, view) => drawCircle(c, view, o),
  }
}

/** מטוטלת קונית: החוט מתאר חרוט, והגוף מסתובב במעגל אופקי */
export function coneScene(o: { label: string; angle: number; length: string; period?: number; note?: string }): Scene {
  const period = o.period ?? 2.4
  return {
    duration: period * 2,
    revealUntil: period,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      drawLandscape(c, w, h, h - 22)
      const tilt = (o.angle * Math.PI) / 180
      const long = Math.min((h - 80) / Math.cos(tilt), w * 0.36 / Math.sin(tilt))
      const [x0, y0] = [w / 2, 28]
      const [r, deep] = [long * Math.sin(tilt), long * Math.cos(tilt)]
      const phase = (t / period) * Math.PI * 2
      const [x, y] = [x0 + r * Math.cos(phase), y0 + deep - r * 0.28 * Math.sin(phase)]
      c.fillStyle = INK
      c.fillRect(x0 - 40, y0 - 8, 80, 8)
      c.strokeStyle = INK
      c.setLineDash([6, 5])
      c.lineWidth = 1.5
      c.beginPath()
      c.ellipse(x0, y0 + deep, r, r * 0.28, 0, 0, Math.PI * 2)
      c.moveTo(x0, y0)
      c.lineTo(x0, y0 + deep)
      c.stroke()
      c.setLineDash([])
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x0, y0)
      c.lineTo(x, y)
      c.stroke()
      c.beginPath()
      c.arc(x0, y0, 34, Math.PI / 2 - tilt, Math.PI / 2)
      c.stroke()
      label(c, `${o.angle}°`, x0 + 16, y0 + 52)
      label(c, o.length, x0 + r / 2 + 34, y0 + deep / 2)
      drawThing(c, 'ball', x, y + 9, skins)
      if (o.note) label(c, o.note, w / 2, h - 6)
    },
  }
}
