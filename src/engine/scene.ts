import { groupDigits } from '../questions/engine'
import { splitUnits } from '../questions/formulaParts'
import { said, written } from '../shared/notation'
import { GROUNDS, groundNow, type Ground } from './ground'
import { SKIES, skyNow, type Sky } from './sky'
import type { Around } from './scenes'
import type { ThingName } from './things'
import type { Skins } from './vehicles'

/** ציור של אירוע לפי זמן. draw מצייר את המצב ברגע t, ולא זוכר דבר בין ציור לציור. */
/** whole: הגרף מצויר במלואו, ורק הנקודה עליו זזה עם הזמן */
type View = { w: number; h: number; t: number; skins: Skins; whole?: boolean }

/** גודל שהציור יודע להראות לפי תשובה של תלמיד. value הוא הערך הנכון שלו */
export interface Tried {
  unit: 'm' | 's' | 'mps' | 'mps2'
  value: number
  say: (given: string) => string
  draw: (c: CanvasRenderingContext2D, view: View, given: number) => void
  /** רק למרחקים: סימון בלי לומר אם הוא נכון, לניחוש */
  mark?: (c: CanvasRenderingContext2D, view: View, value: number) => void
}

/** מי ומה מצוירים, כדי שהסרטון שאחרי התשובה יהיה באותו מקום ועם אותן דמויות */
export interface World {
  who?: ThingName
  /** חפץ שנמצא לפנינו ולא מגיעים אליו: כמה מקום נשאר אחרי סוף התנועה, כחלק ממה שמצויר */
  clear?: number
  decor?: (c: CanvasRenderingContext2D, at: Around & { x: (meter: number) => number }) => void
  /** באוויר: גובה היציאה, ממה יוצאים, ומה עוד רואים */
  from?: number
  start?: 'cliff' | 'roof' | 'tower' | 'scaffold' | 'well' | 'hand' | 'drone' | 'balloon'
  sky?: (c: CanvasRenderingContext2D, at: Around & { edge: number; land: number; y: (meters: number) => number }) => void
}

export interface Scene {
  world?: World
  /** על מה עומדים ומה מזג האוויר, כדי שגם הסרטון יצויר כך */
  ground?: Ground
  sky?: Sky
  /** מה אפשר להראות לפי תשובה שגויה */
  tries?: Tried[]
  /** משך האירוע בשניות של הסיפור */
  duration: number
  /** עד איזה רגע מותר לראות לפני שעונים, כדי שהאנימציה לא תגלה את התשובה */
  revealUntil: number
  /** כשהזמן בסיפור אינו בשניות. האירוע מוקרן אז בכשש שניות */
  timeUnit?: string
  /** גרף שקוראים ממנו נתונים, ולכן הוא נשאר על המסך גם בזמן ההקלדה */
  graph?: boolean
  /** ציור שלא זז, בלי כפתורי הפעלה */
  still?: boolean
  /** בסוף ממתינים רגע ומתחילים מחדש, כמו בתנועה מחזורית */
  loop?: boolean
  /** תיאור לקוראי מסך */
  label: string
  draw: (c: CanvasRenderingContext2D, view: View) => void
}

export const INK = '#0d2438'
export const RED = '#c4321a'
export const BLUE = '#0a5cbd'
const FONT = '"Rubik Variable", Rubik, Arial, sans-serif'

function drawSpaceLand(c: CanvasRenderingContext2D, w: number, h: number, ground: number, where: 'moon' | 'planet') {
  c.fillStyle = where === 'moon' ? '#10233d' : '#2b1b3d'
  c.fillRect(0, 0, w, ground)
  c.fillStyle = '#fff'
  for (let i = 0; i < 34; i++) c.fillRect((i * 97) % w, (i * 53) % Math.max(1, ground - 10), i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5)
  // מהירח רואים את כדור הארץ, ומכוכב אחר ירח שלו
  c.fillStyle = where === 'moon' ? '#4a9bd4' : '#e8d5a8'
  c.beginPath()
  c.arc(w * 0.86, h * 0.17, Math.min(20, h * 0.09), 0, Math.PI * 2)
  c.fill()
  const [fill, edge] = GROUNDS[where]
  c.fillStyle = fill
  c.fillRect(0, ground, w, h - ground)
  c.fillStyle = edge
  c.fillRect(0, ground, w, 3)
  for (let x = 24; x < w; x += 70) {
    c.beginPath()
    c.ellipse(x, ground + 14, 11, 3.5, 0, 0, Math.PI * 2)
    c.fill()
  }
}

export function drawLandscape(c: CanvasRenderingContext2D, w: number, h: number, ground: number) {
  const under = groundNow()
  // על הירח ועל כוכב אחר השמיים שחורים, בלי מזג אוויר ובלי שמש
  if (under === 'moon' || under === 'planet') return drawSpaceLand(c, w, h, ground, under)
  const weather = skyNow()
  const look = weather ? SKIES[weather] : null
  const sky = c.createLinearGradient(0, 0, 0, ground)
  sky.addColorStop(0, look?.top ?? '#8fd0f5')
  sky.addColorStop(1, look?.bottom ?? '#eaf7fb')
  c.fillStyle = sky
  c.fillRect(0, 0, w, ground)
  const sun = look ? look.sun : '#fff6cf'
  if (sun) {
    c.fillStyle = sun
    c.beginPath()
    c.arc(w * 0.88, h * 0.16, Math.min(22, h * 0.09), 0, Math.PI * 2)
    c.fill()
  }
  if (look?.clouds) {
    c.fillStyle = look.clouds
    for (const [x, y, size] of [[0.14, 0.12, 1], [0.48, 0.07, 0.8], [0.82, 0.15, 1.2]] as const) {
      const r = h * 0.075 * size
      c.beginPath()
      for (const [dx, dy, part] of [[-1.2, 0.2, 0.75], [0, -0.2, 1], [1.2, 0.2, 0.8], [0.2, 0.35, 0.85]] as const) {
        c.moveTo(w * x + dx * r + part * r, h * y + dy * r)
        c.arc(w * x + dx * r, h * y + dy * r, part * r, 0, Math.PI * 2)
      }
      c.fill()
    }
  }
  for (const [base, color, phase] of [
    [0.34, look?.hills[0] ?? '#a9cfd6', 1.3],
    [0.18, look?.hills[1] ?? '#7fb3a8', 4],
  ] as const) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, ground)
    for (let i = 0; i <= 40; i++) {
      const wave = 0.07 * Math.sin(i / 6 + phase) + 0.03 * Math.sin(i / 2.7 + phase * 2)
      c.lineTo((w * i) / 40, ground - ground * (base + wave))
    }
    c.lineTo(w, ground)
    c.fill()
  }
  const [fill, edge] = under && under !== 'plank' ? GROUNDS[under] : (look?.ground ?? GROUNDS.dirt)
  c.fillStyle = fill
  c.fillRect(0, ground, w, h - ground)
  c.fillStyle = edge
  c.fillRect(0, ground, w, 3)
  if (under === 'ice') {
    c.strokeStyle = '#fff'
    c.lineWidth = 2
    c.beginPath()
    for (let x = 14; x < w; x += 46) {
      c.moveTo(x, ground + 16)
      c.lineTo(x + 12, ground + 7)
      c.moveTo(x + 22, ground + 34)
      c.lineTo(x + 30, ground + 28)
    }
    c.stroke()
  }
}

/** כותב על הציור, בסימונים של הכיתה. יחידות עם חלוקה, כמו m/s, מצוירות כשבר עם קו אופקי. */
export function label(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color = INK,
  align: CanvasTextAlign = 'center',
) {
  c.save()
  c.direction = 'ltr'
  c.font = `600 14px ${FONT}`
  c.lineJoin = 'round'
  const pieces = splitUnits(/[א-ת]/.test(text) ? said(text) : written(text))
  if (pieces.every((piece) => typeof piece === 'string')) {
    c.textAlign = align
    outlined(c, text, x, y, color)
    c.restore()
    return
  }
  const small = `600 12px ${FONT}`
  const measured = pieces.map((piece) => {
    c.font = typeof piece === 'string' ? `600 14px ${FONT}` : small
    const width = typeof piece === 'string' ? c.measureText(piece).width : Math.max(c.measureText(piece.top).width, c.measureText(piece.bottom).width) + 4
    return { piece, width }
  })
  const total = measured.reduce((sum, m) => sum + m.width, 0)
  let left = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x
  for (const { piece, width } of measured) {
    if (typeof piece === 'string') {
      c.font = `600 14px ${FONT}`
      c.textAlign = 'left'
      outlined(c, piece, left, y, color)
    } else {
      c.font = small
      c.textAlign = 'center'
      c.fillStyle = '#fff'
      c.fillRect(left - 1.5, y - 7.5, width + 3, 5)
      outlined(c, piece.top, left + width / 2, y - 8, color)
      outlined(c, piece.bottom, left + width / 2, y + 7, color)
      c.fillRect(left, y - 5.75, width, 1.5)
    }
    left += width
  }
  c.restore()
}

function outlined(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  c.lineWidth = 4
  c.strokeStyle = '#fff'
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}

export function arrow(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (length < 4) return
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const head = Math.min(12, length * 0.6)
  const bx = x2 - head * Math.cos(angle)
  const by = y2 - head * Math.sin(angle)
  c.save()
  c.lineJoin = 'round'
  for (const [stroke, width] of [
    ['#fff', 8],
    [color, 4],
  ] as const) {
    c.strokeStyle = c.fillStyle = stroke
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x1, y1)
    c.lineTo(bx, by)
    c.stroke()
    c.beginPath()
    c.moveTo(x2, y2)
    c.lineTo(bx - head * 0.6 * Math.sin(angle), by + head * 0.6 * Math.cos(angle))
    c.lineTo(bx + head * 0.6 * Math.sin(angle), by - head * 0.6 * Math.cos(angle))
    c.closePath()
    if (stroke === '#fff') {
      c.lineWidth = 4
      c.stroke()
    }
    c.fill()
  }
  c.restore()
}

/** סרגל מרחק לאורך הקרקע. מחזיר את המרווח שנבחר, במטרים. */
export function ruler(
  c: CanvasRenderingContext2D,
  opts: { x0: number; pxPerMeter: number; meters: number; y: number; unit?: string },
) {
  const { x0, pxPerMeter, meters, y, unit = 'm' } = opts
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((s) => s * pxPerMeter >= 54) ?? 5000
  c.save()
  c.direction = 'ltr'
  c.fillStyle = INK
  c.font = `500 13px ${FONT}`
  c.textAlign = 'center'
  for (let m = 0; m <= meters + 1e-6; m += step) {
    c.fillRect(x0 + m * pxPerMeter - 1, y, 2, 7)
    c.fillText(`${groupDigits(String(m))} ${unit}`, x0 + m * pxPerMeter, y + 22)
  }
  c.restore()
}
