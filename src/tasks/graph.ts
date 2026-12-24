import { arrow, BLUE, INK, label, type Scene } from '../engine/scene'
import { formatNumber as f } from '../questions/engine'

/*
 * גרף שהמורה בונה. שומרים תמיד את הנתונים עם הסימן, ומהם מציגים תצוגה וקטורית (עם כיוון) או סקלרית (גודל בלבד).
 */

export type GraphKind = 'x' | 'v' | 'a' | 'F'
export interface Point {
  t: number
  v: number
}
export interface TaskGraph {
  kind: GraphKind
  /** true: עם כיוון וסימן. false: גודל בלבד, ובגרף מקום הדרך שעברו */
  vector: boolean
  /** לפי סדר הזמן. שתי נקודות באותו זמן הן קפיצה */
  points: Point[]
  /** טווחי התצוגה שהמורה בחר. בלעדיהם לפי הנתונים */
  tMax?: number
  min?: number
  max?: number
}

export const MAX_POINTS = 20

export const GRAPH_KINDS: { value: GraphKind; name: string }[] = [
  { value: 'x', name: 'מיקום לפי זמן' },
  { value: 'v', name: 'מהירות לפי זמן' },
  { value: 'a', name: 'תאוצה לפי זמן' },
  { value: 'F', name: 'כוח לפי זמן' },
]

const NAMES: Record<GraphKind, { sign: string; unit: string; vector: string; scalar: string }> = {
  x: { sign: 'x', unit: 'm', vector: 'מיקום', scalar: 'דרך' },
  v: { sign: 'v', unit: 'm/s', vector: 'מהירות', scalar: 'גודל המהירות' },
  a: { sign: 'a', unit: 'm/s²', vector: 'תאוצה', scalar: 'גודל התאוצה' },
  F: { sign: 'F', unit: 'N', vector: 'כוח', scalar: 'גודל הכוח' },
}

export const quantityName = ({ kind, vector }: Pick<TaskGraph, 'kind' | 'vector'>) => NAMES[kind][vector ? 'vector' : 'scalar']
export const unitOf = (kind: GraphKind) => NAMES[kind].unit
export const axisName = ({ kind, vector }: Pick<TaskGraph, 'kind' | 'vector'>) => {
  const { sign, unit } = NAMES[kind]
  const name = kind === 'x' && !vector ? 's' : vector ? sign : `|${sign}|`
  return `${name} [${unit}]`
}

/** הנקודות כמו שמציגים אותן. בסקלרי: גודל, ובגרף מקום הדרך המצטברת */
export function shownPoints({ kind, vector, points }: TaskGraph): Point[] {
  if (vector) return points
  if (kind === 'x') {
    let way = 0
    return points.map((p, i) => ({ t: p.t, v: (way += i ? Math.abs(p.v - points[i - 1]!.v) : 0) }))
  }
  // בקטע שחוצה את האפס מוסיפים את נקודת החצייה, כדי שהגודל ירד לאפס ויעלה
  return points.flatMap((p, i) => {
    const before = points[i - 1]
    const here = { t: p.t, v: Math.abs(p.v) }
    if (!before || before.v * p.v >= 0 || before.t === p.t) return [here]
    return [{ t: before.t + ((p.t - before.t) * before.v) / (before.v - p.v), v: 0 }, here]
  })
}

/** הערך בזמן t. בקפיצה לוקחים את הערך שאחריה */
export function valueAt(points: Point[], t: number): number | null {
  if (points.length === 0 || t < points[0]!.t || t > points.at(-1)!.t) return null
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i]!
    if (p.t > t) continue
    const next = points[i + 1]
    return p.t === t || !next ? p.v : p.v + ((next.v - p.v) * (t - p.t)) / (next.t - p.t)
  }
  return null
}

/** השטח בין הגרף לציר הזמן, עם סימן */
export function areaUnder(points: Point[], from: number, to: number): number {
  let area = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    const left = Math.max(a.t, from)
    const right = Math.min(b.t, to)
    if (right <= left) continue
    const at = (t: number) => a.v + ((b.v - a.v) * (t - a.t)) / (b.t - a.t)
    area += ((at(left) + at(right)) / 2) * (right - left)
  }
  return area
}

export type Ask = 'value' | 'slope' | 'area'

/** מה אפשר לשאול על כל גרף */
export function asksOf({ kind, vector }: Pick<TaskGraph, 'kind' | 'vector'>): { value: Ask; name: string }[] {
  const ask = (value: Ask, name: string) => ({ value, name })
  if (kind === 'x')
    return [ask('value', vector ? 'המיקום ברגע מסוים' : 'הדרך עד רגע מסוים'), ask('slope', vector ? 'המהירות בקטע (שיפוע)' : 'גודל המהירות בקטע (שיפוע)')]
  if (kind === 'v')
    return [
      ask('value', vector ? 'המהירות ברגע מסוים' : 'גודל המהירות ברגע מסוים'),
      ask('slope', vector ? 'התאוצה בקטע (שיפוע)' : 'קצב השינוי של גודל המהירות (שיפוע)'),
      ask('area', vector ? 'ההעתק בקטע (שטח)' : 'הדרך בקטע (שטח)'),
    ]
  if (kind === 'a') return [ask('value', vector ? 'התאוצה ברגע מסוים' : 'גודל התאוצה ברגע מסוים'), ...(vector ? [ask('area', 'השינוי במהירות בקטע (שטח)')] : [])]
  return [ask('value', vector ? 'הכוח ברגע מסוים' : 'גודל הכוח ברגע מסוים')]
}

export interface Read {
  value: number
  unit: string
  /** שורת החישוב לפתרון */
  math: string
  text: string
  /** איך קוראים לזה בשאלה */
  name: string
}

/** מחשב את התשובה מהגרף. null כשהזמנים מחוץ לגרף או שאי אפשר לשאול את זה */
/** רצף אחד משמאל לימין, שלא נשבר בסוף שורה */
const moment = (t: number) => `\u2066t\u00a0=\u00a0${f(t)}\u00a0s\u2069`

export function readGraph(graph: TaskGraph, ask: Ask, t1: number, t2: number): Read | null {
  if (graphProblem(graph) || !asksOf(graph).some((a) => a.value === ask) || !Number.isFinite(t1)) return null
  const points = shownPoints(graph)
  const unit = unitOf(graph.kind)
  const n = (v: number) => (v < 0 ? `(${f(v, 4)})` : f(v, 4))
  if (ask === 'value') {
    const value = valueAt(points, t1)
    if (value === null) return null
    const name = graph.kind === 'x' && !graph.vector ? 'הדרך עד ' : `ה${quantityName(graph)} ב־`
    const full = graph.vector || graph.kind === 'x' ? name : `${quantityName(graph)} ב־`
    return { value: clean(value), unit, math: `${f(clean(value), 4)} ${unit}`, text: `קוראים מהגרף ברגע ${moment(t1)}:`, name: `${full}${moment(t1)}` }
  }
  if (!Number.isFinite(t2) || t2 <= t1) return null
  const [a, b] = [valueAt(points, t1), valueAt(points, t2)]
  if (a === null || b === null) return null
  const range = `בין ${moment(t1)} ל־${moment(t2)}`
  if (ask === 'slope') {
    // שיפוע אחד רק כשהקטע ישר
    const straight = points.every((p) => p.t <= t1 || p.t >= t2 || Math.abs(p.v - (a + ((b - a) * (p.t - t1)) / (t2 - t1))) < 1e-9)
    if (!straight) return null
    const value = clean((b - a) / (t2 - t1))
    const slopeUnit = graph.kind === 'x' ? 'm/s' : 'm/s²'
    const name = graph.kind === 'x' ? (graph.vector ? 'המהירות' : 'גודל המהירות') : graph.vector ? 'התאוצה' : 'קצב השינוי של גודל המהירות'
    return { value, unit: slopeUnit, math: `(${n(b)} − ${n(a)}) / (${n(t2)} − ${n(t1)}) = ${f(value, 4)} ${slopeUnit}`, text: 'מחשבים את שיפוע הגרף:', name: `${name} ${range}` }
  }
  const value = clean(areaUnder(points, t1, t2))
  const areaUnit = graph.kind === 'v' ? 'm' : 'm/s'
  const name = graph.kind === 'a' ? 'השינוי במהירות' : graph.vector ? 'ההעתק' : 'הדרך'
  return { value, unit: areaUnit, math: `${f(value, 4)} ${areaUnit}`, text: `מחשבים את השטח בין הגרף לציר הזמן ${range}${graph.vector ? ', כששטח מתחת לציר שלילי' : ''}:`, name: `${name} ${range}` }
}

const clean = (n: number) => Number(n.toPrecision(12))

/** מה חסר בגרף, או null כשהוא תקין */
export function graphProblem({ points, tMax, min, max }: TaskGraph): string | null {
  if (points.some((p) => !Number.isFinite(p.t) || !Number.isFinite(p.v))) return 'צריך למלא זמן וערך בכל נקודה.'
  if (points.length < 2) return 'צריך לפחות שתי נקודות.'
  if (points.some((p, i) => p.t < 0 || (i > 0 && p.t < points[i - 1]!.t))) return 'הזמנים צריכים לעלות משורה לשורה.'
  if (points.at(-1)!.t <= points[0]!.t) return 'הגרף צריך להימשך זמן.'
  if (tMax !== undefined && tMax <= 0) return 'טווח הזמן צריך להיות גדול מאפס.'
  if (min !== undefined && max !== undefined && min >= max) return 'בציר האנכי, ״מ־״ צריך להיות קטן מ״עד״.'
  return null
}

/** מרווח עגול בין שנתות */
export function niceStep(span: number, most = 8) {
  const base = 10 ** Math.floor(Math.log10(span / most || 1))
  return [1, 2, 5, 10].map((k) => k * base).find((s) => span / s <= most) ?? base * 10
}

export function ranges(graph: TaskGraph) {
  const values = shownPoints(graph).map((p) => p.v)
  const tMax = graph.tMax ?? graph.points.at(-1)!.t
  let low = graph.min ?? Math.min(0, ...values)
  let high = graph.max ?? Math.max(0, ...values)
  if (high <= low) high = low + 1
  const step = niceStep(high - low)
  if (graph.min === undefined) low = Math.floor(low / step + 1e-9) * step
  if (graph.max === undefined) high = Math.ceil(high / step - 1e-9) * step
  return { tMax, low, high, step, tStep: niceStep(tMax) }
}

export function taskGraphScene(graph: TaskGraph): Scene {
  const points = shownPoints(graph)
  const { tMax, low, high, step, tStep } = ranges(graph)
  return {
    duration: tMax,
    revealUntil: tMax,
    graph: true,
    still: true,
    label: `גרף של ${quantityName(graph)} לפי זמן: ${points.map((p) => `ב־${f(p.t)} שניות ${f(p.v)}`).join(', ')}`,
    draw(c, { w, h }) {
      // מימין נשאר טור ל־t [s], כדי שלא ישב על סוף הגרף
      const [x0, x1, y0, y1] = [48, w - 42, h - 26, 38]
      const px = (t: number) => x0 + (t / tMax) * (x1 - x0)
      const py = (v: number) => y0 - ((v - low) / (high - low)) * (y0 - y1)
      c.fillStyle = '#fff'
      c.fillRect(0, 0, w, h)
      const zero = py(Math.min(Math.max(0, low), high))
      c.lineWidth = 1
      c.strokeStyle = '#dbe5ec'
      const lines = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by + 1e-9) + 1 }, (_, i) => clean(from + i * by))
      for (const t of lines(0, tMax, tStep)) {
        c.beginPath()
        c.moveTo(px(t), y0)
        c.lineTo(px(t), y1)
        c.stroke()
        if (t > 0) label(c, f(t), px(t), y0 + 17)
      }
      for (const v of lines(Math.ceil(low / step) * step, high, step)) {
        c.beginPath()
        c.moveTo(x0, py(v))
        c.lineTo(x1, py(v))
        c.stroke()
        label(c, f(v), x0 - 10, py(v) + 5, INK, 'right')
      }
      arrow(c, x0, y0, x0, y1 - 18, INK)
      arrow(c, x0, zero, w - 2, zero, INK)
      label(c, axisName(graph), x0 + 10, 16, INK, 'left')
      label(c, 't [s]', w - 4, zero - 10, INK, 'right')
      c.save()
      c.beginPath()
      // שוליים, כדי שנקודה או קו בקצה הטווח לא ייחתכו לחצי
      c.rect(x0 - 6, y1 - 6, x1 - x0 + 12, y0 - y1 + 12)
      c.clip()
      c.strokeStyle = BLUE
      c.lineWidth = 3.5
      c.lineJoin = 'round'
      c.beginPath()
      for (const [i, p] of points.entries()) {
        const before = points[i - 1]
        // בקפיצה לא מחברים
        if (!before || before.t === p.t) c.moveTo(px(p.t), py(p.v))
        else c.lineTo(px(p.t), py(p.v))
      }
      c.stroke()
      c.fillStyle = BLUE
      for (const p of graph.vector ? graph.points : points) {
        c.beginPath()
        c.arc(px(p.t), py(p.v), 3.5, 0, Math.PI * 2)
        c.fill()
      }
      c.restore()
    },
  }
}
