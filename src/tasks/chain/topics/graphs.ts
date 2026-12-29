import type { Step as Line } from '../../../questions/types'
import { areaUnder, shownPoints, valueAt, type GraphKind, type Point, type TaskGraph } from '../../graph'
import { extra, field, lineAsks, placed, timeAsks, timeEnds, wholeAsks, type Axis } from '../line'
import { by, line, n, q, the } from '../say'
import type { AskDef, Moment, Start, State, Topic } from '../types'
import { car, goes } from './motion'

/*
 * נושאים שבהם התלמיד מקבל גרף: מיקום, מהירות, תאוצה או כוח כתלות בזמן.
 * בתצוגה סקלרית (גודל בלבד) מחשבים מהגרף שהתלמיד רואה, ומה שאי אפשר לדעת ממנו לא נשאל.
 */

const KINDS: Record<string, GraphKind> = { graphx: 'x', graph: 'v', grapha: 'a', graphF: 'F' }
export const graphKind = (topic: string): GraphKind | null => KINDS[topic] ?? null

const isVector = (start: Start) => start.view?.vector !== false

/** הגרף כמו שהמורה הגדיר אותו. null בנושא בלי גרף */
export function givenGraph(start: Start): TaskGraph | null {
  const kind = graphKind(start.topic)
  if (!kind || !start.points?.length) return null
  return { ...start.view, kind, vector: isVector(start), points: start.points }
}
/** הנקודות כמו שהתלמיד רואה אותן */
export const seenPoints = (start: Start): Point[] => {
  const graph = givenGraph(start)
  return graph ? shownPoints(graph) : []
}

const NO_WAY = 'בגרף של גודל בלבד לא רואים את הכיוון, ולכן אי אפשר לדעת את זה.'
/** נשאל רק כשהגרף וקטורי */
const vectorOnly = (ask: AskDef): AskDef => ({ ...ask, value: (m) => (isVector(m.start) ? ask.value(m) : NO_WAY) })
/** שם אחר כשרואים רק את הגודל */
const sized = (ask: AskDef, label: string, question: (m: Moment) => string): AskDef => ({
  ...ask,
  label: (m) => (isVector(m.start) ? ask.label(m) : label),
  ask: (m) => (isVector(m.start) ? ask.ask(m) : question(m)),
})

/** בקפיצה לוקחים את הערך שלפניה, כי הקטע נגמר שם */
const endValue = (points: Point[], to: number) => valueAt(points.filter((p, i) => !(p.t === to && points[i - 1]?.t === to)), to) ?? 0

/** כמה הערך עלה וירד בסך הכול, ובגרף מהירות: הדרך */
const roadUnder = (points: Point[], from: number, to: number) => {
  const cuts = [from, to]
  points.forEach((p, i) => {
    const before = points[i - 1]
    cuts.push(p.t)
    if (before && before.v * p.v < 0) cuts.push(before.t + ((p.t - before.t) * before.v) / (before.v - p.v))
  })
  const inside = cuts.filter((t) => t >= from && t <= to).sort((a, b) => a - b)
  return inside.slice(1).reduce((sum, t, i) => sum + Math.abs(areaUnder(points, inside[i]!, t)), 0)
}
/** השינוי הכולל בגרף מיקום: כל עלייה וכל ירידה נספרות */
const moved = (points: Point[], from: number, to: number) => {
  const at = [from, ...points.map((p) => p.t).filter((t) => t > from && t < to), to]
  return at.slice(1).reduce((sum, t, i) => sum + Math.abs(endValue(points, t) - valueAt(points, at[i]!)!), 0)
}

/** השיפוע בקטע, או הסבר למה אין שיפוע אחד */
function slope(m: Moment, after: number, bent: string) {
  const points = seenPoints(m.start)
  const [from, to] = [m.before.t!, m.after.t!]
  const v1 = valueAt(points, from) ?? 0
  const rate = (after - v1) / m.dt
  const straight = points.every((p) => p.t <= from || p.t >= to || Math.abs(p.v - (v1 + rate * (p.t - from))) < 1e-9)
  return straight ? rate : bent
}
const rise = (m: Moment, after: number) => `(${n(after)} − ${n(valueAt(seenPoints(m.start), m.before.t!) ?? 0)}) / (${n(m.after.t!)} − ${n(m.before.t!)})`
const read = (sign: string, value: number, unit: string) => [{ text: 'קוראים מהגרף את הערך ברגע המבוקש:', math: `${sign} = ${q(value, unit)}` }]

/** השטח שמתחת לגרף המהירות, חלק אחרי חלק: מלבן, משולש או טרפז */
function pieces(points: Point[], from: number, to: number): Line[] {
  const cuts = [from, ...points.map((p) => p.t).filter((t, i, all) => t > from && t < to && t !== all[i - 1]), to]
  const areas: number[] = []
  const lines = extra(
    cuts.slice(1).map((end, i) => {
      const start = cuts[i]!
      const [a, b] = [valueAt(points, start)!, endValue(points, end)]
      const t = end - start
      const area = ((a + b) * t) / 2
      areas.push(area)
      const when = `בין t = ${q(start, 's')} לבין t = ${q(end, 's')}, במשך ${q(t, 's')},`
      if (Math.abs(a - b) < 1e-9) return line(`${when} השטח הוא מלבן, מהירות כפול זמן:`, 'Δx', 'v · t', `${n(a)} · ${n(t)}`, area, 'm')
      const shape = Math.abs(a) < 1e-9 || Math.abs(b) < 1e-9 ? 'משולש' : 'טרפז'
      return line(`${when} השטח הוא ${shape}, ממוצע המהירויות כפול הזמן:`, 'Δx', '((v₁ + v₂) · t) / 2', `((${n(a)} + ${n(b)}) · ${n(t)}) / 2`, area, 'm')
    }),
  )
  if (areas.length < 2) return lines
  const total = areas.reduce((x, y) => x + y, 0)
  return [...lines, ...extra([line('מחברים את השטחים:', 'Δx', areas.map(n).join(' + '), '', total, 'm')])]
}

/* ---------- מהירות־זמן ---------- */

const X: Axis = { x: 'x', v: 'v', a: 'a' }
const speedAsks: AskDef[] = [
  ...lineAsks(X)
    .filter((ask) => ask.id !== 'a')
    .map((ask): AskDef => {
      const area = (m: Moment) => line('ההעתק הוא השטח בין הגרף לציר הזמן (שטח מתחת לציר הוא שלילי):', 'Δx', q(m.after.x! - m.before.x!, 'm'), '', m.after.x! - m.before.x!, 'm')
      const short = (l: { text: string; math?: string }) => ({ ...l, math: l.math?.replace(/^(.*?) = (.*?) = .*$/, '$1 = $2') })
      if (ask.id === 'v') return sized({ ...ask, name: 'מהירות ברגע הסיום', how: (m) => read('v', m.after.v!, 'm/s') }, 'גודל המהירות בסוף הקטע', (m) => `מה גודל מהירות ${the(m.names[0]!)} בסוף הקטע?`)
      const { how } = ask
      return vectorOnly({ ...ask, how: (m) => [...pieces(seenPoints(m.start), m.before.t!, m.after.t!), { ...short(area(m)), basic: true }, ...how(m).slice(1)] })
    }),
  sized(
    {
      id: 'a',
      group: 'תאוצה',
      name: 'תאוצה (שיפוע)',
      gender: 'f',
      label: () => 'התאוצה בקטע',
      ask: (m) => `מהי תאוצת ${the(m.names[0]!)} בקטע זה?`,
      unit: 'm/s²',
      value: (m) => slope(m, m.after.v!, 'בקטע הזה השיפוע של הגרף משתנה, ולכן אין תאוצה אחת. סיימו את הקטע בנקודה שבה הקו נשבר.'),
      how: (m) => [line(isVector(m.start) ? 'התאוצה היא שיפוע הגרף:' : 'קצב השינוי הוא שיפוע הגרף:', 'a', 'Δv / Δt', rise(m, m.after.v!), slope(m, m.after.v!, '') as number, 'm/s²')],
      timed: true,
    },
    'קצב השינוי של גודל המהירות בקטע',
    (m) => `מהו קצב השינוי של גודל מהירות ${the(m.names[0]!)} בקטע זה?`,
  ),
  ...wholeAsks().map((ask) => (ask.id === 'path' ? ask : vectorOnly(ask))),
  timeAsks[0]!,
]

/* ---------- מיקום־זמן ---------- */

const placeAsks: AskDef[] = [
  vectorOnly({
    id: 'x', group: 'מיקום והעתק', name: 'מיקום בסוף', gender: 'm',
    label: () => 'המיקום בסוף הקטע',
    ask: (m) => `מהו מיקום ${the(m.names[0]!)} בסוף הקטע?`,
    unit: 'm', value: (m) => m.after.x!, how: (m) => read('x', m.after.x!, 'm'), timed: true,
    sets: (after, value) => void (after.x = value),
  }),
  vectorOnly({
    id: 'dx', group: 'מיקום והעתק', name: 'העתק', gender: 'm',
    label: () => 'ההעתק בקטע',
    ask: (m) => `מהו העתק ${the(m.names[0]!)} בקטע זה?`,
    unit: 'm', value: (m) => m.after.x! - m.before.x!,
    how: (m) => [line('ההעתק הוא המיקום בסוף פחות המיקום בתחילת הקטע:', 'Δx', 'x₂ − x₁', `${n(m.after.x!)} − ${n(m.before.x!)}`, m.after.x! - m.before.x!, 'm')],
    timed: true,
    sets: (after, value, before) => void (after.x = before.x! + value),
  }),
  sized(
    {
      id: 'v', group: 'מהירות', name: 'מהירות בקטע (שיפוע)', gender: 'f',
      label: () => 'המהירות בקטע',
      ask: (m) => `מהי מהירות ${the(m.names[0]!)} בקטע זה?`,
      unit: 'm/s',
      value: (m) => slope(m, m.after.x!, 'בקטע הזה השיפוע של הגרף משתנה, ולכן אין מהירות אחת. סיימו את הקטע בנקודה שבה הקו נשבר.'),
      how: (m) => [line('המהירות היא שיפוע הגרף:', 'v', 'Δx / Δt', rise(m, m.after.x!), (m.after.x! - (valueAt(seenPoints(m.start), m.before.t!) ?? 0)) / m.dt, 'm/s')],
      timed: true,
    },
    'גודל המהירות בקטע',
    (m) => `מה גודל מהירות ${the(m.names[0]!)} בקטע זה?`,
  ),
  sized(
    {
      id: 'avg', group: 'מהירות', name: 'מהירות ממוצעת בקטע', gender: 'f',
      label: () => 'המהירות הממוצעת בקטע',
      ask: (m) => `מהי המהירות הממוצעת של ${the(m.names[0]!)} בקטע זה?`,
      unit: 'm/s', value: (m) => (m.after.x! - m.before.x!) / m.dt,
      how: (m) => [line('המהירות הממוצעת היא ההעתק חלקי הזמן:', 'v̄', 'Δx / t', `${n(m.after.x! - m.before.x!)} / ${n(m.dt)}`, (m.after.x! - m.before.x!) / m.dt, 'm/s')],
      timed: true,
    },
    'הגודל הממוצע של המהירות בקטע',
    (m) => `מה הגודל הממוצע של מהירות ${the(m.names[0]!)} בקטע זה (דרך חלקי זמן)?`,
  ),
  ...wholeAsks().map((ask) => (ask.id === 'path' ? ask : vectorOnly(ask))),
  timeAsks[0]!,
]

/* ---------- תאוצה־זמן ---------- */

const accelAsks: AskDef[] = [
  sized(
    {
      id: 'a', group: 'תאוצה', name: 'תאוצה ברגע הסיום', gender: 'f',
      label: () => 'התאוצה בסוף הקטע',
      ask: (m) => `מהי תאוצת ${the(m.names[0]!)} בסוף הקטע?`,
      unit: 'm/s²', value: (m) => m.after.a!, how: (m) => read('a', m.after.a!, 'm/s²'), timed: true,
    },
    'גודל התאוצה בסוף הקטע',
    (m) => `מה גודל תאוצת ${the(m.names[0]!)} בסוף הקטע?`,
  ),
  vectorOnly({
    id: 'dv', group: 'מהירות', name: 'שינוי במהירות (שטח)', gender: 'm',
    label: () => 'השינוי במהירות בקטע',
    ask: (m) => `מה השינוי במהירות ${the(m.names[0]!)} בקטע זה?`,
    unit: 'm/s', value: (m) => m.after.v! - m.before.v!,
    how: (m) => [line('השינוי במהירות הוא השטח בין הגרף לציר הזמן (שטח מתחת לציר הוא שלילי):', 'Δv', q(m.after.v! - m.before.v!, 'm/s'), '', m.after.v! - m.before.v!, 'm/s')],
    timed: true,
    sets: (after, value, before) => void (after.v = before.v! + value),
  }),
  vectorOnly({
    id: 'v', group: 'מהירות', name: 'מהירות בסוף', gender: 'f',
    label: () => 'המהירות בסוף הקטע',
    ask: (m) => `מהי מהירות ${the(m.names[0]!)} בסוף הקטע?`,
    unit: 'm/s', value: (m) => m.after.v!,
    how: (m) => [line('למהירות בתחילת הקטע מוסיפים את השטח שמתחת לגרף:', 'v', 'v₀ + Δv', `${n(m.before.v!)} + ${n(m.after.v! - m.before.v!)}`, m.after.v!, 'm/s')],
    timed: true,
    sets: (after, value) => void (after.v = value),
  }),
  timeAsks[0]!,
]

/* ---------- כוח־זמן ---------- */

const forceAsks: AskDef[] = [
  sized(
    {
      id: 'F', group: 'כוחות', name: 'כוח ברגע הסיום', gender: 'm',
      label: () => 'הכוח בסוף הקטע',
      ask: (m) => `מהו הכוח השקול שפועל על ${the(m.names[0]!)} בסוף הקטע?`,
      unit: 'N', value: (m) => m.after.F!, how: (m) => read('ΣF', m.after.F!, 'N'), timed: true,
    },
    'גודל הכוח בסוף הקטע',
    (m) => `מה גודל הכוח השקול שפועל על ${the(m.names[0]!)} בסוף הקטע?`,
  ),
  sized(
    {
      id: 'a', group: 'תאוצה', name: 'תאוצה ברגע הסיום', gender: 'f',
      label: () => 'התאוצה בסוף הקטע',
      ask: (m) => `מהי תאוצת ${the(m.names[0]!)} בסוף הקטע?`,
      unit: 'm/s²', value: (m) => m.after.F! / m.after.m!,
      how: (m) => [line('לפי החוק השני של ניוטון:', 'a', 'ΣF / m', `${n(m.after.F!)} / ${n(m.after.m!)}`, m.after.F! / m.after.m!, 'm/s²')],
      timed: true,
    },
    'גודל התאוצה בסוף הקטע',
    (m) => `מה גודל תאוצת ${the(m.names[0]!)} בסוף הקטע?`,
  ),
  timeAsks[0]!,
]

/* ---------- הנושאים ---------- */

type Own = Pick<Topic, 'id' | 'name' | 'about' | 'story' | 'fields' | 'asks' | 'givens'> & Pick<Partial<Topic>, 'goes' | 'recap'> & {
  /** המצב בזמן 0, מלבד t */
  begin: (start: Start, first: number) => State
  move: (s: State, to: number, points: Point[]) => void
}

const graphTopic = ({ begin, move, ...own }: Own): Topic => ({
  goes,
  ...own,
  group: 'גרפים',
  bodies: [{ label: 'איזה גוף נע?', start: car }],
  // סוף הגרף הוא חלק מהמצב, כדי לדעת מתי הוא נגמר
  begin: (start) => ({ t: 0, size: isVector(start) ? 0 : 1, last: start.points?.at(-1)?.t ?? 0, ...begin(start, seenPoints(start)[0]?.v ?? 0) }),
  derive: () => {},
  axes: [],
  move: (s, dt, start) => {
    const to = s.t! + dt
    move(s, to, seenPoints(start))
    s.t = to
  },
  check: (_, { points = [] }) => (points[0]?.t !== 0 ? 'הגרף צריך להתחיל ב־t = 0.' : null),
  event: (s) => ({ dt: s.last! - s.t!, say: `הגרף נגמר ב־${q(s.last!, 's')}. בחרו זמן קטן יותר, או הוסיפו נקודה לגרף.` }),
  changes: [],
  ends: timeEnds,
  gravity: false,
})

const speed = graphTopic({
  id: 'graph',
  name: 'גרף מהירות־זמן',
  about: 'מקלידים את נקודות הגרף, למשל (0,0) ו־(5,7), ושואלים על כל קטע.',
  story: 'לפניכם גרף המהירות של רכב כתלות בזמן.',
  fields: [field('x0', 'המיקום ההתחלתי', 'm', 0, { state: 'x', gender: 'm' })],
  begin: ({ values: { x0 } }, first) => ({ x: x0!, v: first, a: 0, from: x0!, path: 0 }),
  move: (s, to, points) => {
    s.x! += areaUnder(points, s.t!, to)
    s.path! += roadUnder(points, s.t!, to)
    s.v = endValue(points, to)
  },
  asks: speedAsks,
  recap: ([name], s) => (s.size ? `גודל המהירות של ${the(name!)} הוא ${q(s.v!, 'm/s')}` : placed(name!, s.x!, s.v!)),
  givens: ({ names, values: { x0 } }) => (x0 ? [`המיקום ההתחלתי של ${the(names[0]!)} הוא x₀ = ${q(x0, 'm')}.`] : []),
})

const place = graphTopic({
  id: 'graphx',
  name: 'גרף מיקום־זמן',
  about: 'מקלידים איפה הגוף נמצא בכל זמן, ושואלים על מיקום, דרך ומהירות.',
  story: 'לפניכם גרף המיקום של רכב כתלות בזמן.',
  fields: [],
  begin: (_, first) => ({ x: first, v: 0, from: first, path: 0 }),
  move: (s, to, points) => {
    const x = endValue(points, to)
    s.path! += moved(points, s.t!, to)
    s.v = (x - s.x!) / (to - s.t! || 1)
    s.x = x
  },
  asks: placeAsks,
  recap: ([name], s) => (s.size ? `${the(name!)} ${by(name!, 'עבר', 'עברה', 'עברו')} דרך של ${q(s.path!, 'm')}` : `${the(name!)} ${by(name!, 'נמצא', 'נמצאת', 'נמצאים')} במיקום x = ${q(s.x!, 'm')}`),
  givens: () => [],
})
const { check } = place
place.check = (values, start) => check!(values, start) ?? (start.points?.some((p, i) => i > 0 && p.t === start.points![i - 1]!.t) ? 'בגרף מיקום אין קפיצות: לכל זמן יש מיקום אחד.' : null)

const accel = graphTopic({
  id: 'grapha',
  name: 'גרף תאוצה־זמן',
  about: 'מקלידים את התאוצה לאורך הזמן, ושואלים על תאוצה ועל שינוי המהירות.',
  story: 'לפניכם גרף התאוצה של רכב כתלות בזמן.',
  fields: [field('v0', 'המהירות ההתחלתית', 'm/s', 0, { state: 'v' })],
  begin: ({ values: { v0 } }, first) => ({ v: v0!, a: first }),
  move: (s, to, points) => {
    s.v! += areaUnder(points, s.t!, to)
    s.a = endValue(points, to)
  },
  asks: accelAsks,
  recap: ([name], s) => (s.size ? '' : `מהירות ${the(name!)} היא ${q(s.v!, 'm/s')}`),
  givens: ({ names, values: { v0 } }) => [v0 ? `המהירות ההתחלתית של ${the(names[0]!)} היא ${q(v0, 'm/s')}.` : `${the(names[0]!)} ${by(names[0]!, 'מתחיל', 'מתחילה', 'מתחילים')} לנוע ממנוחה.`],
})

const force = graphTopic({
  id: 'graphF',
  name: 'גרף כוח־זמן',
  about: 'מקלידים את הכוח השקול לאורך הזמן, ושואלים על הכוח ועל התאוצה.',
  story: 'לפניכם גרף הכוח השקול שפועל על ארגז כתלות בזמן.',
  fields: [field('m', 'המסה', 'kg', 2, { positive: true })],
  begin: ({ values: { m } }, first) => ({ m: m!, F: first }),
  move: (s, to, points) => void (s.F = endValue(points, to)),
  asks: forceAsks,
  recap: () => '',
  goes: (names, first) => `הכוח ${first ? 'פועל' : 'ממשיך לפעול'} על ${the(names[0]!)}`,
  givens: ({ names, values: { m } }) => [`המסה של ${the(names[0]!)} היא ${q(m!, 'kg')}.`],
})
force.bodies = [{ label: 'על איזה גוף פועל הכוח?', start: { text: 'ארגז', gender: 'm' } }]

export const graphTopics: Topic[] = [speed, place, accel, force]
