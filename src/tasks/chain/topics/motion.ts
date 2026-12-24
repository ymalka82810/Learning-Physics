import { areaUnder, valueAt } from '../../graph'
import { field, firstRoot, lineAsks, lineEnds, placed, speedChanges, startMotion, still, stopEvent, timeAsks, timeEnds, wholeAsks, type Axis } from '../line'
import { by, f, line, n, q, the } from '../say'
import type { AskDef, Moment, Name, State, Topic } from '../types'

const car: Name = { text: 'רכב', gender: 'm' }
const X: Axis = { x: 'x', v: 'v', a: 'a' }

const goes = (names: Name[], first: boolean) => `${the(names[0]!)} ${first ? by(names[0]!, 'נע', 'נעה', 'נעים') : `${by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`}`

const straight: Topic = {
  id: 'line',
  group: 'תנועה',
  name: 'תנועה בקו ישר',
  about: 'מהירות קבועה, תאוצה, בלימה, עצירה ומהירות ממוצעת.',
  story: 'רכב נוסע בכביש ישר.',
  bodies: [{ label: 'איזה גוף נע?', start: car }],
  fields: [
    field('x0', 'המיקום ההתחלתי', 'm', 0, { state: 'x', gender: 'm' }),
    field('v0', 'המהירות ההתחלתית', 'm/s', 0, { state: 'v', note: '0: יוצא ממנוחה.' }),
    field('a', 'התאוצה', 'm/s²', 2, { note: '0: מהירות קבועה.' }),
  ],
  begin: ({ values: { x0, v0, a } }) => ({ t: 0, x: x0!, v: v0!, a: a!, from: x0!, path: 0 }),
  derive: (s, _, use) => void (s.a = use('a', s.a!)),
  axes: [['x', 'v', 'a']],
  event: (s, names) => stopEvent(s, X, names),
  changes: speedChanges(X),
  ends: lineEnds(X),
  asks: [...timeAsks, ...lineAsks(X), ...wholeAsks()],
  givens: ({ names, values: { x0, v0, a } }) => [`המיקום ההתחלתי של ${the(names[0]!)} הוא x₀ = ${q(x0!, 'm')}.`, ...startMotion(names[0]!, v0!, a!)],
  gravity: false,
  goes,
}

/** הדרך, גם כשהמהירות מחליפה סימן */
const roadUnder = (points: { t: number; v: number }[], from: number, to: number) => {
  const cuts = [from, to]
  points.forEach((p, i) => {
    const before = points[i - 1]
    cuts.push(p.t)
    if (before && before.v * p.v < 0) cuts.push(before.t + ((p.t - before.t) * before.v) / (before.v - p.v))
  })
  const inside = cuts.filter((t) => t >= from && t <= to).sort((a, b) => a - b)
  return inside.slice(1).reduce((sum, t, i) => sum + Math.abs(areaUnder(points, inside[i]!, t)), 0)
}
const bySlope = (m: Moment) => {
  const { points = [] } = m.start
  const [from, to] = [m.before.t!, m.after.t!]
  const [v1, v2] = [valueAt(points, from) ?? 0, m.after.v!]
  const slope = (v2 - v1) / m.dt
  const bent = points.some((p) => p.t > from && p.t < to && Math.abs(p.v - (v1 + slope * (p.t - from))) > 1e-9)
  return bent ? 'בקטע הזה השיפוע של הגרף משתנה, ולכן אין תאוצה אחת. סיימו את הקטע בנקודה שבה הקו נשבר.' : slope
}
const graphAsks: AskDef[] = [
  ...lineAsks(X)
    .filter((ask) => ask.id !== 'a')
    .map((ask): AskDef => {
      const area = (m: Moment) => line('ההעתק הוא השטח בין הגרף לציר הזמן (שטח מתחת לציר הוא שלילי):', 'Δx', q(m.after.x! - m.before.x!, 'm'), '', m.after.x! - m.before.x!, 'm')
      const short = (l: { text: string; math?: string }) => ({ ...l, math: l.math?.replace(/^(.*?) = (.*?) = .*$/, '$1 = $2') })
      if (ask.id === 'v') return { ...ask, name: 'מהירות ברגע הסיום', how: (m) => [{ text: 'קוראים מהגרף את הערך ברגע המבוקש:', math: `v = ${q(m.after.v!, 'm/s')}` }] }
      const { how } = ask
      return { ...ask, how: (m) => [short(area(m)), ...how(m).slice(1)] }
    }),
  {
    id: 'a',
    group: 'תאוצה',
    name: 'תאוצה (שיפוע)',
    gender: 'f',
    label: () => 'התאוצה בקטע',
    ask: (m) => `מהי תאוצת ${the(m.names[0]!)} בקטע זה?`,
    unit: 'm/s²',
    value: bySlope,
    how: (m) => {
      const from = valueAt(m.start.points ?? [], m.before.t!) ?? 0
      return [line('התאוצה היא שיפוע הגרף:', 'a', 'Δv / Δt', `(${n(m.after.v!)} − ${n(from)}) / (${n(m.after.t!)} − ${n(m.before.t!)})`, (m.after.v! - from) / m.dt, 'm/s²')]
    },
    timed: true,
  },
  ...wholeAsks(),
  timeAsks[0]!,
]
const graph: Topic = {
  id: 'graph',
  group: 'תנועה',
  name: 'גרף מהירות־זמן',
  about: 'מקלידים את נקודות הגרף, למשל (0,0) ו־(5,7), ושואלים על כל קטע.',
  story: 'לפניכם גרף המהירות של רכב כתלות בזמן.',
  bodies: [{ label: 'איזה גוף נע?', start: car }],
  fields: [field('x0', 'המיקום ההתחלתי', 'm', 0, { state: 'x', gender: 'm' })],
  begin: ({ values: { x0 }, points = [] }) => ({ t: 0, x: x0!, v: points[0]?.v ?? 0, a: 0, from: x0!, path: 0 }),
  derive: () => {},
  axes: [],
  move: (s, dt, { points = [] }) => {
    const to = s.t! + dt
    s.x! += areaUnder(points, s.t!, to)
    s.path! += roadUnder(points, s.t!, to)
    // בקפיצה לוקחים את הערך שלפניה, כי הקטע נגמר שם
    s.v = valueAt(points.filter((p, i) => !(p.t === to && points[i - 1]?.t === to)), to) ?? 0
    s.t = to
  },
  check: (_, { points = [] }) => (points[0]?.t !== 0 ? 'הגרף צריך להתחיל ב־t = 0.' : null),
  event: (s) => ({ dt: s.last! - s.t!, say: `הגרף נגמר ב־${q(s.last!, 's')}. בחרו זמן קטן יותר, או הוסיפו נקודה לגרף.` }),
  changes: [],
  ends: timeEnds,
  asks: graphAsks,
  givens: ({ names, values: { x0 } }) => (x0 ? [`המיקום ההתחלתי של ${the(names[0]!)} הוא x₀ = ${q(x0, 'm')}.`] : []),
  gravity: false,
  goes,
}
// סוף הגרף הוא חלק מהמצב, כדי לדעת מתי הוא נגמר
const { begin } = graph
graph.begin = (start) => ({ ...begin(start), last: start.points?.at(-1)?.t ?? 0 })

const ONE: Axis = { x: 'x1', v: 'v1', a: 'a1', who: 0 }
const TWO: Axis = { x: 'x2', v: 'v2', a: 'a2', who: 1 }
/** גוף שני שעוד לא יצא עומד במקום */
const ran = (s: State, dt: number) => Math.max(0, dt - s.wait!)
const gapAt = (s: State, dt: number) => s.x1! + s.v1! * dt + (s.a1! * dt * dt) / 2 - (s.x2! + s.v2! * ran(s, dt) + (s.a2! * ran(s, dt) ** 2) / 2)
function meetTime(s: State): number | string {
  const before = s.wait! > 0 ? firstRoot(s.x1! - s.x2!, s.v1!, s.a1!) : null
  if (before !== null && before <= s.wait! + 1e-9) return before
  // מהרגע שהשני יצא: ההפרש ביניהם הוא תנועה אחת
  const [w, v1] = [s.wait!, s.v1! + s.a1! * s.wait!]
  const later = firstRoot(gapAt(s, w), v1 - s.v2!, s.a1! - s.a2!)
  return later === null ? 'לפי הנתונים האלה הגופים לא ייפגשו.' : w + later
}
const pair = (names: Name[]) => `${the(names[0]!)} ו${the(names[1]!)}`
const renamed = (axis: Axis, i: number): AskDef[] =>
  lineAsks(axis, { prefix: String(i + 1), full: false }).map((ask) => ({
    ...ask,
    name: `${ask.name} (גוף ${i + 1})`,
    label: (m) => `${ask.label(m)} של ${the(m.names[i]!)}`,
  }))
const meet: Topic = {
  id: 'meet',
  group: 'תנועה',
  name: 'שני גופים: מפגש ומרדף',
  about: 'מתי ואיפה נפגשים, ומה המרחק ביניהם. כל גוף יכול להשתנות בנפרד.',
  story: 'שני כלי רכב נוסעים בכביש ישר.',
  bodies: [
    { label: 'הגוף הראשון', start: car },
    { label: 'הגוף השני', start: { text: 'משאית', gender: 'f' } },
  ],
  fields: [
    field('x1', 'גוף 1: המיקום ההתחלתי', 'm', 0, { gender: 'm' }),
    field('v1', 'גוף 1: המהירות', 'm/s', 20),
    field('a1', 'גוף 1: התאוצה', 'm/s²', 0),
    field('x2', 'גוף 2: המיקום ההתחלתי', 'm', 300, { gender: 'm' }),
    field('v2', 'גוף 2: המהירות', 'm/s', -10, { note: 'מינוס: נע לכיוון ההפוך.' }),
    field('a2', 'גוף 2: התאוצה', 'm/s²', 0),
    field('wait', 'בכמה שניות הגוף השני יוצא אחרי הראשון', 's', 0, { min0: true, gender: 'm' }),
  ],
  begin: ({ values: { x1, v1, a1, x2, v2, a2, wait } }) => ({ t: 0, x1: x1!, v1: v1!, a1: a1!, x2: x2!, v2: v2!, a2: a2!, wait: wait! }),
  derive: (s, _, use) => {
    s.a1 = use('1a', s.a1!)
    s.a2 = use('2a', s.a2!)
  },
  axes: [],
  move: (s, dt) => {
    const own = ran(s, dt)
    s.x1! += s.v1! * dt + (s.a1! * dt * dt) / 2
    s.v1! += s.a1! * dt
    s.x2! += s.v2! * own + (s.a2! * own * own) / 2
    s.v2! += s.a2! * own
    s.wait = Math.max(0, s.wait! - dt)
    s.t! += dt
  },
  event: (s, names) => {
    const [one, two] = [stopEvent(s, ONE, names), stopEvent(s, TWO, names)]
    const second = two && { ...two, dt: two.dt + s.wait! }
    return !second || (one && one.dt < second.dt) ? one : second
  },
  changes: [...speedChanges(ONE, { prefix: '1' }), ...speedChanges(TWO, { prefix: '2' })],
  ends: [
    {
      id: 'meet',
      name: 'כשהם נפגשים',
      group: 'לפי מפגש',
      dt: meetTime,
      text: () => 'עד שהם נפגשים',
      how: (s, _, dt) => [
        { text: 'במפגש שני הגופים נמצאים באותו מיקום:', math: 'x₁ = x₂' },
        {
          text: `כותבים את המיקום של כל אחד${s.wait! > 0 ? `, והשני נע ${q(s.wait!, 's')} פחות` : ''}, ופותרים:`,
          math: `${n(s.x1!)} + ${n(s.v1!)} · t${still(s.a1!) ? '' : ` + (${n(s.a1!)} · t²) / 2`} = ${n(s.x2!)}${dt <= s.wait! ? '' : s.wait! > 0 ? ` + ${n(s.v2!)} · (t − ${n(s.wait!)})${still(s.a2!) ? '' : ` + (${n(s.a2!)} · (t − ${n(s.wait!)})²) / 2`}` : ` + ${n(s.v2!)} · t${still(s.a2!) ? '' : ` + (${n(s.a2!)} · t²) / 2`}`}`,
        },
        { text: 'הזמן עד המפגש:', math: `t = ${q(dt, 's')}` },
      ],
    },
    ...timeEnds,
  ],
  asks: [
    ...timeAsks.map((ask) => (ask.id === 'dt' ? { ...ask, name: 'משך הקטע (למשל הזמן עד המפגש)' } : ask)),
    {
      id: 'gap',
      group: 'מיקום והעתק',
      name: 'המרחק ביניהם בסוף',
      gender: 'm',
      label: () => 'המרחק ביניהם בסוף הקטע',
      ask: (m) => `מה המרחק בין ${pair(m.names)} בסוף הקטע?`,
      unit: 'm',
      value: (m) => Math.abs(m.after.x1! - m.after.x2!),
      how: (m) => [line('המרחק הוא ההפרש בין המיקומים:', 'd', '|x₁ − x₂|', `|${n(m.after.x1!)} − ${n(m.after.x2!)}|`, Math.abs(m.after.x1! - m.after.x2!), 'm')],
      timed: true,
    },
    ...renamed(ONE, 0),
    ...renamed(TWO, 1).map((ask): AskDef => {
      if (ask.id === '2a' || ask.id === '2v') return ask.id === '2v' ? { ...ask, how: (m) => [line('המהירות בסוף הקטע:', 'v', 'v₀ + a · t', `${n(m.before.v2!)} + ${n(m.before.a2!)} · ${n(ran(m.before, m.dt))}`, m.after.v2!, 'm/s')] } : ask
      // הגוף השני נע רק מהרגע שיצא
      return { ...ask, how: (m) => ask.how({ ...m, dt: ran(m.before, m.dt) }) }
    }),
  ],
  givens: ({ names, values }) => {
    const [one, two] = names as [Name, Name]
    return [
      `המיקום ההתחלתי של ${the(one)} הוא ${q(values.x1!, 'm')}, ושל ${the(two)} ${q(values.x2!, 'm')}.`,
      ...startMotion(one, values.v1!, values.a1!),
      ...startMotion(two, values.v2!, values.a2!),
      ...(values.wait ? [`${the(two)} ${by(two, 'יוצא', 'יוצאת', 'יוצאים')} לדרך ${q(values.wait, 's')} אחרי ${the(one)}.`] : []),
    ]
  },
  gravity: false,
  goes: (names, first) => `${pair(names)} ${first ? 'נעים' : 'ממשיכים לנוע'}`,
  recap: (names, s) => `${placed(names[0]!, s.x1!, s.v1!)}. ${placed(names[1]!, s.x2!, s.v2!)}`,
}

const ball: Name = { text: 'כדור', gender: 'm' }
const Y: Axis = { x: 'y', v: 'v', a: 'a' }
/** מתי מגיעים לקרקע, y = 0 */
const groundTime = (y: number, v: number, g: number) => (v + Math.sqrt(Math.max(0, v * v + 2 * g * y))) / g
const landed = (dt: number) => `הגוף פוגע בקרקע לאחר ${q(dt, 's')} מתחילת הקטע. בחרו ״בפגיעה בקרקע״ או זמן קטן יותר.`
const ON_GROUND = 'הגוף כבר על הקרקע.'
const groundHow = (v: string) => (s: State, _: number, dt: number) => [
  { text: 'בפגיעה בקרקע הגובה הוא 0:', math: `0 = ${n(s.y!)} + ${n(s[v]!)} · t − (${n(-s.ay!)} · t²) / 2` },
  { text: 'פותרים, ולוקחים את הזמן החיובי:', math: `t = ${q(dt, 's')}` },
]
const heightAsk = (v: string): AskDef => ({
  id: 'y',
  group: 'גובה',
  name: 'הגובה בסוף',
  gender: 'm',
  label: () => 'הגובה מעל הקרקע בסוף הקטע',
  ask: (m) => `באיזה גובה מעל הקרקע ${by(m.names[0]!, 'נמצא', 'נמצאת', 'נמצאים')} ${the(m.names[0]!)} בסוף הקטע?`,
  unit: 'm',
  value: (m) => m.after.y!,
  how: (m) => [line('הגובה בסוף הקטע:', 'y', 'y₀ + v₀ · t − (g · t²) / 2', `${n(m.before.y!)} + ${n(m.before[v]!)} · ${n(m.dt)} − (${n(m.g)} · ${n(m.dt)}²) / 2`, m.after.y!, 'm')],
  timed: true,
  sets: (after, value) => void (after.y = value),
})
const topAsk = (v: string): AskDef => ({
  id: 'top',
  group: 'גובה',
  name: 'הגובה המרבי',
  gender: 'm',
  label: () => 'הגובה המרבי מעל הקרקע',
  ask: (m) => `מהו הגובה המרבי מעל הקרקע ש${the(m.names[0]!)} ${by(m.names[0]!, 'מגיע', 'מגיעה', 'מגיעים')} אליו?`,
  unit: 'm',
  value: (m) => (m.before[v]! > 0 ? m.before.y! + m.before[v]! ** 2 / (2 * m.g) : 'הגוף לא עולה בקטע הזה, ולכן אין גובה מרבי חדש.'),
  how: (m) => [
    { text: 'בשיא הגובה המהירות כלפי מעלה היא 0.' },
    line('הגובה המרבי:', 'h', 'y₀ + v₀² / (2 · g)', `${n(m.before.y!)} + ${n(m.before[v]!)}² / (2 · ${n(m.g)})`, m.before.y! + m.before[v]! ** 2 / (2 * m.g), 'm'),
  ],
})
const vertical: Topic = {
  id: 'vertical',
  group: 'נפילה וזריקה',
  name: 'נפילה חופשית וזריקה אנכית',
  about: 'גוף שנשמט או נזרק ישר למעלה או למטה: גובה, שיא, זמן ומהירות בפגיעה.',
  story: 'כדור נזרק אנכית מגג בניין. התנגדות האוויר זניחה, והכיוון החיובי הוא כלפי מעלה.',
  bodies: [{ label: 'איזה גוף באוויר?', start: ball }],
  fields: [
    field('h0', 'הגובה ההתחלתי מעל הקרקע', 'm', 20, { min0: true, gender: 'm', state: 'y' }),
    field('v0', 'המהירות ההתחלתית', 'm/s', 15, { state: 'v', note: '0: נשמט ממנוחה. מינוס: נזרק כלפי מטה.' }),
  ],
  check: ({ h0, v0 }) => (h0 === 0 && v0! <= 0 ? 'הגוף על הקרקע ולא נזרק למעלה. צריך גובה או מהירות.' : null),
  begin: ({ values: { h0, v0 } }) => ({ t: 0, y: h0!, v: v0!, a: 0, ay: 0 }),
  derive: (s, g) => void (s.a = s.ay = -g),
  axes: [['y', 'v', 'a']],
  event: (s, _, g) => (s.y! <= 1e-9 && s.v! <= 0 ? { dt: 0, say: `${ON_GROUND} אפשר לזרוק אותו שוב.` } : { dt: groundTime(s.y!, s.v!, g), say: landed(groundTime(s.y!, s.v!, g)) }),
  changes: [
    {
      id: 'throw',
      name: () => 'נזרק שוב מאותו מקום',
      fields: [field('v', 'המהירות החדשה', 'm/s', 10, { note: 'מינוס: כלפי מטה.' })],
      text: (names, { v }) => `${the(names[0]!)} ${by(names[0]!, 'נזרק', 'נזרקת', 'נזרקים')} שוב, במהירות ${q(Math.abs(v!), 'm/s')} כלפי ${v! < 0 ? 'מטה' : 'מעלה'}`,
      apply: (s, values) => {
        s.v = values.v!
        if (s.y! < 1e-9) s.y = 0
      },
    },
  ],
  ends: [
    { id: 'ground', name: 'בפגיעה בקרקע', group: 'לפי מקום', dt: (s, _, g) => (s.y! <= 1e-9 && s.v! <= 0 ? ON_GROUND : groundTime(s.y!, s.v!, g)), text: () => 'עד לפגיעה בקרקע', how: groundHow('v') },
    {
      id: 'peak',
      name: 'בשיא הגובה',
      group: 'לפי מקום',
      dt: (s, _, g) => (s.v! > 0 ? s.v! / g : 'הגוף לא עולה, ולכן לא יגיע לשיא.'),
      text: () => 'עד לשיא הגובה',
      how: (s, _, dt) => [line('בשיא הגובה המהירות היא 0, ולכן:', 't', 'v₀ / g', `${n(s.v!)} / ${n(-s.a!)}`, dt, 's')],
    },
    ...lineEnds(Y, { place: 'y' })
      .filter((end) => end.id === 'atPos')
      .map((end) => ({ ...end, name: 'בהגעה לגובה מסוים', group: 'לפי מקום', start: 10, text: (_: Name[], value: number) => `עד לגובה של ${q(value, 'm')} מעל הקרקע` })),
    ...timeEnds,
  ],
  asks: [
    ...timeAsks,
    heightAsk('v'),
    topAsk('v'),
    {
      id: 'v',
      group: 'מהירות',
      name: 'גודל המהירות בסוף',
      gender: 'm',
      label: () => 'גודל המהירות בסוף הקטע',
      ask: (m) => `מהו גודל המהירות של ${the(m.names[0]!)} בסוף הקטע?`,
      unit: 'm/s',
      value: (m) => Math.abs(m.after.v!),
      how: (m) => [line('המהירות בסוף הקטע:', 'v', 'v₀ − g · t', `${n(m.before.v!)} − ${n(m.g)} · ${n(m.dt)}`, m.after.v!, 'm/s'), { text: `הגודל הוא בלי הסימן: ${q(Math.abs(m.after.v!), 'm/s')}.` }],
      timed: true,
      sets: (after, value) => void (after.v = Math.sign(after.v! || 1) * Math.abs(value)),
    },
    {
      id: 'dy',
      group: 'גובה',
      name: 'העתק',
      gender: 'm',
      label: () => 'ההעתק בקטע',
      ask: (m) => `מהו העתק ${the(m.names[0]!)} בקטע זה?`,
      unit: 'm',
      value: (m) => m.after.y! - m.before.y!,
      how: (m) => [line('ההעתק בתאוצה קבועה:', 'Δy', 'v₀ · t − (g · t²) / 2', `${n(m.before.v!)} · ${n(m.dt)} − (${n(m.g)} · ${n(m.dt)}²) / 2`, m.after.y! - m.before.y!, 'm')],
      timed: true,
      sets: (after, value, before) => void (after.y = before.y! + value),
    },
  ],
  givens: ({ names: [name], values: { h0, v0 } }) => [
    h0 ? `הגובה ההתחלתי של ${the(name!)} הוא ${q(h0, 'm')} מעל הקרקע.` : `${the(name!)} ${by(name!, 'נזרק', 'נזרקת', 'נזרקים')} מהקרקע.`,
    v0 ? `המהירות ההתחלתית היא ${q(Math.abs(v0), 'm/s')} כלפי ${v0 < 0 ? 'מטה' : 'מעלה'}.` : `${the(name!)} ${by(name!, 'נשמט', 'נשמטת', 'נשמטים')} ממנוחה.`,
  ],
  gravity: true,
  goes: (names, first) => `${the(names[0]!)} ${first ? by(names[0]!, 'נע', 'נעה', 'נעים') : `${by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`} באוויר`,
  recap: ([name], s) => `${the(name!)} ${by(name!, 'נמצא', 'נמצאת', 'נמצאים')} בגובה ${q(s.y!, 'm')} מעל הקרקע, ו${by(name!, 'מהירותו', 'מהירותה', 'מהירותם')} ${q(Math.abs(s.v!), 'm/s')} כלפי ${s.v! < 0 ? 'מטה' : 'מעלה'}`,
}

const RAD = Math.PI / 180
const aim = (s: State, v: number, angle: number) => {
  s.vx = v * Math.cos(angle * RAD)
  s.vy = v * Math.sin(angle * RAD)
}
const aimed = (v: number, angle: number) => `במהירות ${q(v, 'm/s')}, ${angle === 0 ? 'בכיוון אופקי' : `בזווית ${q(Math.abs(angle), '°')} ${angle > 0 ? 'מעל' : 'מתחת ל'}${angle > 0 ? ' האופק' : 'אופק'}`}`
const thrown: Topic = {
  id: 'throw',
  group: 'נפילה וזריקה',
  name: 'זריקה אופקית ובזווית',
  about: 'מרחק, זמן באוויר, שיא, מהירות וכיוון. אפשר גם מטרה, נייחת או נעה.',
  story: 'כדור נזרק מראש צוק. התנגדות האוויר זניחה.',
  bodies: [{ label: 'איזה גוף נזרק?', start: ball }],
  fields: [
    field('h0', 'הגובה ההתחלתי מעל הקרקע', 'm', 20, { min0: true, gender: 'm', state: 'y' }),
    field('v0', 'מהירות הזריקה', 'm/s', 10, { positive: true, state: 'speed' }),
    field('angle', 'הזווית מעל האופק', '°', 0, { note: '0: זריקה אופקית. מינוס: מתחת לאופק.' }),
    field('d', 'המרחק האופקי למטרה', 'm', 0, { min0: true, gender: 'm', note: '0: אין מטרה.' }),
    field('u', 'מהירות המטרה', 'm/s', 0, { note: '0: המטרה לא זזה. מינוס: מתקרבת.' }),
  ],
  check: ({ h0, angle, d, u }) => (Math.abs(angle!) > 90 ? 'הזווית צריכה להיות בין ‎−90° ל־90°.' : h0 === 0 && angle! <= 0 ? 'מהקרקע אפשר לזרוק רק כלפי מעלה.' : u && !d ? 'מטרה נעה צריכה גם מרחק התחלתי.' : null),
  // speed ו־angle נשארים במצב כדי ש״מה אם״ יוכל לשנות אותם. thrown אומר שהם עוד קובעים את הכיוון
  begin: ({ values: { h0, v0, angle, d, u } }) => ({ t: 0, x: 0, y: h0!, speed: v0!, angle: angle!, vx: 0, vy: 0, ax: 0, ay: 0, d: d!, u: u!, fresh: 1 }),
  derive: (s, g) => {
    if (s.fresh) aim(s, s.speed!, s.angle!)
    s.ay = -g
  },
  axes: [
    ['x', 'vx', 'ax'],
    ['y', 'vy', 'ay'],
  ],
  event: (s, _, g) => (s.y! <= 1e-9 && s.vy! <= 0 ? { dt: 0, say: `${ON_GROUND} אפשר לזרוק אותו שוב.` } : { dt: groundTime(s.y!, s.vy!, g), say: landed(groundTime(s.y!, s.vy!, g)) }),
  changes: [
    {
      id: 'throw',
      name: () => 'זריקה נוספת, מאותו מקום',
      fields: [field('v', 'המהירות החדשה', 'm/s', 15, { positive: true }), field('angle', 'הזווית מעל האופק', '°', 30)],
      text: (names, { v, angle }) => `${the(names[0]!)} ${by(names[0]!, 'נזרק', 'נזרקת', 'נזרקים')} שוב, ${aimed(v!, angle!)}`,
      apply: (s, values) => Object.assign(s, { speed: values.v!, angle: values.angle!, fresh: 1, ...(s.y! < 1e-9 && { y: 0 }) }),
    },
  ],
  ends: [
    { id: 'ground', name: 'בפגיעה בקרקע', group: 'לפי מקום', dt: (s, _, g) => (s.y! <= 1e-9 && s.vy! <= 0 ? ON_GROUND : groundTime(s.y!, s.vy!, g)), text: () => 'עד לפגיעה בקרקע', how: groundHow('vy') },
    { id: 'peak', name: 'בשיא הגובה', group: 'לפי מקום', dt: (s, _, g) => (s.vy! > 1e-9 ? s.vy! / g : 'הגוף לא עולה, ולכן לא יגיע לשיא.'), text: () => 'עד לשיא הגובה', how: (s, _, dt) => [line('בשיא הגובה אין מהירות אנכית, ולכן:', 't', 'v₀y / g', `${n(s.vy!)} / ${n(-s.ay!)}`, dt, 's')] },
    {
      id: 'atX',
      name: 'במרחק אופקי מסוים, למשל בקיר',
      group: 'לפי מקום',
      unit: 'm',
      start: 10,
      dt: (s, value) => (value - s.x! > 1e-9 && s.vx! > 1e-9 ? (value - s.x!) / s.vx! : 'הגוף לא יגיע למרחק הזה.'),
      text: (_, value) => `עד למרחק אופקי של ${q(value, 'm')} מנקודת הזריקה`,
      how: (s, value, dt) => [line('בציר האופקי המהירות קבועה:', 't', 'Δx / v₀x', `${n(value - s.x!)} / ${n(s.vx!)}`, dt, 's')],
    },
    ...timeEnds,
  ],
  asks: [
    ...timeAsks,
    {
      id: 'x',
      group: 'מרחק וגובה',
      name: 'המרחק האופקי',
      gender: 'm',
      label: () => 'המרחק האופקי מנקודת הזריקה',
      ask: (m) => `מהו המרחק האופקי של ${the(m.names[0]!)} מנקודת הזריקה בסוף הקטע?`,
      unit: 'm',
      value: (m) => m.after.x!,
      how: (m) => [line('בציר האופקי המהירות קבועה:', 'x', 'x₀ + vx · t', `${n(m.before.x!)} + ${n(m.before.vx!)} · ${n(m.dt)}`, m.after.x!, 'm')],
      timed: true,
      sets: (after, value) => void (after.x = value),
    },
    heightAsk('vy'),
    topAsk('vy'),
    {
      id: 'v',
      group: 'מהירות',
      name: 'גודל המהירות בסוף',
      gender: 'm',
      label: () => 'גודל המהירות בסוף הקטע',
      ask: (m) => `מהו גודל המהירות של ${the(m.names[0]!)} בסוף הקטע?`,
      unit: 'm/s',
      value: (m) => Math.hypot(m.after.vx!, m.after.vy!),
      how: (m) => [
        line('המהירות האנכית בסוף:', 'vy', 'v₀y − g · t', `${n(m.before.vy!)} − ${n(m.g)} · ${n(m.dt)}`, m.after.vy!, 'm/s'),
        line('גודל המהירות לפי פיתגורס:', 'v', '√(vx² + vy²)', `√(${n(m.after.vx!)}² + ${n(m.after.vy!)}²)`, Math.hypot(m.after.vx!, m.after.vy!), 'm/s'),
      ],
      timed: true,
    },
    {
      id: 'dir',
      group: 'מהירות',
      name: 'כיוון המהירות בסוף',
      gender: 'f',
      label: () => 'הזווית בין המהירות לאופק בסוף הקטע',
      ask: () => 'מהי הזווית בין המהירות לבין האופק בסוף הקטע?',
      unit: '°',
      value: (m) => Math.atan2(Math.abs(m.after.vy!), Math.abs(m.after.vx!)) / RAD,
      how: (m) => [{ text: 'מחלקים את הרכיב האנכי באופקי:', math: `tan θ = ${n(Math.abs(m.after.vy!))} / ${n(Math.abs(m.after.vx!))}` }, { text: 'ומוצאים את הזווית:', math: `θ = ${q(Math.atan2(Math.abs(m.after.vy!), Math.abs(m.after.vx!)) / RAD, '°')}` }],
      timed: true,
    },
    ...(['vx', 'vy'] as const).map((key): AskDef => {
      const word = key === 'vx' ? 'האופקי' : 'האנכי'
      return {
        id: key,
        group: 'מהירות',
        name: `הרכיב ${word} של המהירות בסוף`,
        gender: 'm',
        label: () => `הרכיב ${word} של המהירות בסוף הקטע`,
        ask: () => `מהו הרכיב ${word} של המהירות בסוף הקטע?${key === 'vy' ? ' (חיובי כלפי מעלה)' : ''}`,
        unit: 'm/s',
        value: (m) => m.after[key]!,
        how: (m) => (key === 'vx' ? [{ text: 'בציר האופקי אין תאוצה, והמהירות לא משתנה:', math: `vx = v₀ · cos θ = ${q(m.after.vx!, 'm/s')}` }] : [line('המהירות האנכית בסוף:', 'vy', 'v₀y − g · t', `${n(m.before.vy!)} − ${n(m.g)} · ${n(m.dt)}`, m.after.vy!, 'm/s')]),
        timed: true,
        sets: (after, value) => void (after[key] = value),
      }
    }),
    {
      id: 'miss',
      group: 'מטרה',
      name: 'המרחק מהמטרה בסוף',
      gender: 'm',
      label: () => 'המרחק האופקי מהמטרה בסוף הקטע',
      ask: (m) => `באיזה מרחק אופקי מהמטרה ${by(m.names[0]!, 'נמצא', 'נמצאת', 'נמצאים')} ${the(m.names[0]!)} בסוף הקטע?`,
      unit: 'm',
      value: (m) => (m.before.d! > 0 ? Math.abs(m.before.d! + m.before.u! * m.after.t! - m.after.x!) : 'לא הוגדרה מטרה. מוסיפים אותה בנתוני ההתחלה.'),
      how: (m) => [line('מיקום המטרה בסוף הקטע:', 'x', 'd + u · t', `${n(m.before.d!)} + ${n(m.before.u!)} · ${n(m.after.t!)}`, m.before.d! + m.before.u! * m.after.t!, 'm'), { text: `הגוף נמצא במרחק ${q(m.after.x!, 'm')}, והמרחק הוא ההפרש ביניהם.` }],
      timed: true,
    },
  ],
  givens: ({ names: [name], values: { h0, v0, angle, d, u } }) => [
    `${the(name!)} ${by(name!, 'נזרק', 'נזרקת', 'נזרקים')} ${h0 ? `מגובה ${q(h0, 'm')} מעל הקרקע` : 'מהקרקע'}, ${aimed(v0!, angle!)}.`,
    ...(d ? [`על הקרקע, במרחק אופקי של ${q(d, 'm')} מנקודת הזריקה, נמצאת מטרה${u ? ` ש${u > 0 ? 'מתרחקת' : 'מתקרבת'} במהירות קבועה של ${q(Math.abs(u), 'm/s')}` : ''}.`] : []),
  ],
  gravity: true,
  goes: (names, first) => `${the(names[0]!)} ${first ? by(names[0]!, 'נע', 'נעה', 'נעים') : `${by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`} באוויר`,
  how: (s) =>
    s.fresh && s.angle
      ? [line('מפרקים את המהירות לרכיבים:', 'v₀x', 'v₀ · cos θ', `${n(s.speed!)} · cos ${f(s.angle)}°`, s.vx!, 'm/s'), line('והרכיב האנכי:', 'v₀y', 'v₀ · sin θ', `${n(s.speed!)} · sin ${f(s.angle)}°`, s.vy!, 'm/s')]
      : [],
  recap: ([name], s) => `${the(name!)} ${by(name!, 'נמצא', 'נמצאת', 'נמצאים')} במרחק אופקי ${q(s.x!, 'm')} ובגובה ${q(s.y!, 'm')}, רכיב המהירות האופקי הוא ${q(s.vx!, 'm/s')} והאנכי ${q(s.vy!, 'm/s')}`,
}

export const motionTopics = [straight, graph, meet, vertical, thrown]
