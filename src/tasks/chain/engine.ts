import type { Step as Line } from '../../questions/types'
import type { TaskGraph } from '../graph'
import { extra, placed, still } from './line'
import { f, n, q, sectionName, the } from './say'
import { topicOf } from './topics'
import { changed, newClock, told, whenOf, type When } from './when'
import { givenGraph, graphKind } from './topics/graphs'
import type { Answer, AskDef, Field, Moment, Name, Solved, Start, State, Step, Topic } from './types'

/** מה שהתלמיד כתב, לפי ״סעיף:שאלה״ */
export type Given = Record<string, number>

export interface Options {
  /** ממשיכים מהמספרים של התלמיד במקום מהנכונים, לבדיקת טעות נגררת */
  given?: Given
  /** משנה את המצב בתחילת סעיף, לבדיקת טעויות מוכרות */
  slip?: (s: State, index: number) => void
}

const DUST = 1e-9
const clean = (s: State) => {
  for (const key of Object.keys(s)) if (Math.abs(s[key]!) < DUST) s[key] = 0
  return s
}
const same = (p: number | undefined, r: number | undefined) => p !== undefined && r !== undefined && Math.abs(p - r) <= 1e-7 * Math.max(1, Math.abs(p))

/** מקדם את המצב ב־dt שניות */
function advance(topic: Topic, from: State, dt: number, start: Start): State {
  const s = { ...from }
  if (topic.move) topic.move(s, dt, start)
  else {
    topic.axes.forEach(([x, v, a], i) => {
      const [v0, acc] = [s[v]!, s[a]!]
      const place = (t: number) => v0 * t + (acc * t * t) / 2
      if (i === 0 && s.path !== undefined) {
        // הדרך סופרת גם את החזרה
        const turn = acc ? -v0 / acc : -1
        s.path += turn > 0 && turn < dt ? Math.abs(place(turn)) + Math.abs(place(dt) - place(turn)) : Math.abs(place(dt))
      }
      s[x]! += place(dt)
      s[v] = v0 + acc * dt
    })
    s.t! += dt
  }
  // אחרי שהגוף זז, מהירות הזריקה והזווית כבר לא מתארות אותו
  if (s.fresh) for (const key of ['fresh', 'speed', 'angle']) delete s[key]
  return clean(s)
}

interface Ready {
  before: State
  problem: string | null
  missing?: true
}
/** מצב תחילת הסעיף: אחרי השינוי, ועם כל מה שיוצא מהנתונים */
function prepare(topic: Topic, prior: State, step: Step, g: number, use: (key: string, value: number) => number, options: Options, index: number, override?: [string, number]): Ready {
  const before = { ...prior }
  let problem: string | null = null
  if (step.type === 'change') {
    const change = topic.changes.find((c) => c.id === step.change?.id)
    if (!change) return { before, problem: 'צריך לבחור מה משתנה.', missing: true }
    const values = step.change!.values
    problem = fieldsProblem(change.fields, values)
    if (problem) return { before, problem, missing: true }
    {
      // הבדיקה צריכה את המצב כמו שהוא אחרי הסעיף הקודם, למשל גוף שכבר הגיע לרצפה
      topic.derive(before, g, (_, value) => value)
      problem = change.allowed?.(before, values) ?? null
      if (!problem) change.apply(before, values, g)
    }
  }
  if (override) before[override[0]] = override[1]
  options.slip?.(before, index)
  topic.derive(before, g, use)
  return { before: clean(before), problem: problem ?? topic.sane?.(before) ?? null }
}

/** ערכים שלא ייתכנו בשדות, או null */
export function fieldsProblem(fields: Field[], values: Record<string, number>): string | null {
  for (const x of fields) {
    const value = values[x.key]
    const name = bareName(x)
    if (value === undefined || !Number.isFinite(value)) return `${name}: צריך למלא מספר.`
    if (x.positive && value <= 0) return `${name} ${x.gender === 'f' ? 'צריכה' : 'צריך'} להיות ${x.gender === 'f' ? 'גדולה' : 'גדול'} מאפס.`
    if (x.min0 && value < 0) return `${name} לא ${x.gender === 'f' ? 'יכולה' : 'יכול'} להיות ${x.gender === 'f' ? 'שלילית' : 'שלילי'}.`
  }
  return null
}
export const bareName = (x: { name: string }) => x.name.replace(/ \(.*\)$/, '')

/** מה חסר בנתוני ההתחלה, ובלעדיו אין שאלה */
function startMissing(start: Start): string | null {
  const topic = topicOf(start.topic)
  if (!topic) return 'הנושא הזה כבר לא נמצא באתר.'
  if (topic.bodies.some((_, i) => !start.names[i]?.text.trim())) return 'כתבו איזה גוף נע.'
  // בגרפים, בווקטורים וביחידות הבדיקה היא על נתון שחסר
  return fieldsProblem(topic.fields, start.values) ?? (graphKind(topic.id) || !topic.ends.length ? (topic.check?.(start.values, start) ?? null) : null)
}
/** מה לא הגיוני בנתוני ההתחלה. המורה מקבל אזהרה, ויכול להמשיך עם תשובות שיכתוב */
export const startWarning = (start: Start): string | null => (startMissing(start) ? null : (topicOf(start.topic)!.check?.(start.values, start) ?? null))
export const startProblem = (start: Start): string | null => startMissing(start) ?? startWarning(start)

/** משך הקטע והמצב בסופו, או למה זה לא יכול לקרות */
function run(topic: Topic, before: State, step: Step, start: Start, g: number, myTime?: number): { dt: number; after: State } | string {
  if (!step.end || !topic.ends.length) return { dt: 0, after: before }
  const end = topic.ends.find((e) => e.id === step.end!.id)
  if (!end) return 'צריך לבחור מתי הקטע מסתיים.'
  if (end.unit && !Number.isFinite(step.end.value)) return 'מתי הקטע מסתיים? צריך מספר.'
  const event = topic.event?.(before, start.names, g)
  const dt = end.dt(before, step.end.value, g)
  if (typeof dt === 'string') {
    // הגוף נעצר או נוחת לפני שמגיע לשם
    return event && end.unit ? `${dt} ${event.say}` : dt
  }
  if (event && dt > event.dt + 1e-7) return event.say
  const time = myTime ?? dt
  return { dt: time, after: advance(topic, before, time, start) }
}

/** שום דבר לא זז ולא מתחיל לזוז. בגרף הגוף יכול להתחיל לנוע בהמשך */
const motionless = (topic: Topic, s: State) => {
  const moves = Object.keys(s).filter((key) => /^[va][12xy]?$/.test(key))
  return !graphKind(topic.id) && moves.length > 0 && moves.every((key) => still(s[key]!))
}
/** ״האם הגוף יזוז?״ היא שאלה טובה גם כשהוא לא יזוז. רק מה שנמדד לאורך קטע אי אפשר לשאול בלי שיגיע לסופו */
const staysPut = (topic: Topic, before: State, step: Step) =>
  !!step.end && !/^(time|atTime)$/.test(step.end.id) && motionless(topic, before) && step.asks.every((id) => askOf(topic, id) && !askOf(topic, id)!.timed)

const LIST = 'list:'
const BETWEEN = 'between:'
/** שאלות שאפשר לשאול גם על כמה זמנים באותו קטע */
export const listable = (topic: Topic) => topic.asks.filter((ask) => ask.timed && ask.sets && !['t', 'path'].includes(ask.id))
export const askOf = (topic: Topic, id: string) => topic.asks.find((ask) => ask.id === id.replace(/^(list|between):/, '')) ?? null

/** מיקום ומהירות נמדדים ברגע אחד, ולכן בין שני זמנים שואלים על השינוי בהם. העתק כבר נמדד בין שני זמנים */
const changeOf = (ask: AskDef, label: string, text: string) => {
  if (/d[xyv]$/.test(ask.id)) return { label, ask: text }
  const change = `השינוי ב${label.replace(/^ה/, '')}`
  return { label: change, ask: `מהו ${change}?` }
}
const exact = (value: number) => (Math.abs(value) < DUST ? 0 : Number(value.toPrecision(11)))

interface Context {
  topic: Topic
  start: Start
  step: Step
  g: number
  before: State
  after: State
  dt: number
  when: When
  /** הקטעים שלפני זה, לפתרון של מה שנמדד מתחילת התנועה */
  earlier?: Solved[]
}

function solution(c: Omit<Context, 'when'>, ask: AskDef, moment: Moment, value: number, unit: string): Line[] {
  const { topic, step, before, g } = c
  const own = ask.how(moment)
  let lines = own
  // משך קטע שנקבע לפי זמן לא תלוי בתאוצה
  const timeOnly = /^(dt|t)$/.test(ask.id) && /^(time|atTime)$/.test(step.end?.id ?? '')
  if (timeOnly) lines = [...(step.end!.id === 'atTime' && ask.id === 'dt' ? topic.ends.find((e) => e.id === 'atTime')!.how!(before, step.end!.value, c.dt) : []), ...own]
  else if (!ask.bare) {
    const change = step.type === 'change' ? topic.changes.find((x) => x.id === step.change?.id) : undefined
    const end = ask.timed && step.end ? topic.ends.find((e) => e.id === step.end!.id) : undefined
    lines = [...(change?.how?.(before, step.change!.values) ?? []), ...(topic.how?.(before, g) ?? []), ...(end?.how?.(before, step.end!.value, c.dt) ?? []), ...own]
  }
  return lines.length ? lines : [{ text: 'הערך כתוב בשאלה:', math: q(value, unit) }]
}

/** ״הדרך מתחילת התנועה״ ודומותיה: איך חישבו כל קטע, ולא רק את הסכום */
const WHOLE = ['path', 'dxAll', 'avgAll', 'sAll', 'dispAll']
function wholeHow(c: Context, id: string): Line[] {
  const { topic, start, g } = c
  const one = askOf(topic, topic.id === 'circle' ? 's' : 'dx')
  const moving = c.earlier?.filter((s) => s.dt > 0) ?? []
  if (!WHOLE.includes(id) || !one || !moving.length || !(c.dt > 0)) return []
  const parts = [...moving, { before: c.before, after: c.after, dt: c.dt }].map(({ before, after, dt }) => {
    const m: Moment = { names: start.names, before, after, dt, g, start }
    const when = `בקטע שבין t = ${q(before.t!, 's')} לבין t = ${q(after.t!, 's')}.`
    const value = one.value(m) as number
    const own = one.how(m)
    // בגרף הפירוט של השטח כבר אומר את הזמנים
    const lines = graphKind(topic.id) ? own.filter((l) => !l.basic) : [{ text: `${when} משך הקטע:`, math: `t = ${q(dt, 's')}` }, ...own]
    return { dt, value: id === 'path' && after.path !== undefined ? after.path - before.path! : value, lines }
  })
  const sum = (values: number[]) => values.map((v) => n(v)).join(' + ')
  const total = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const ways = parts.map((p) => p.value)
  const times = parts.map((p) => p.dt)
  const [text, sign] = id === 'path' || id === 'sAll' || id === 'dispAll' ? ['מחברים את הדרך של כל הקטעים:', id === 'path' ? 's' : 'Δs'] : ['ההעתק בכל הקטעים יחד:', 'Δx']
  const before = ways.slice(0, -1)
  return extra([
    ...parts.flatMap((p) => p.lines),
    ...(id === 'path' && before.length > 1 ? [{ text: 'מחברים את הדרך של כל הקטעים שלפני האחרון:', math: `s = ${sum(before)} = ${q(total(before), 'm')}` }] : []),
    // ב־path שורת הסיכום היא של השאלה עצמה: מה שלפני הקטע האחרון ועוד הקטע האחרון
    ...(id === 'path' ? [] : [{ text, math: `${sign} = ${sum(ways)} = ${q(total(ways), 'm')}` }]),
    ...(id === 'avgAll' ? [{ text: 'הזמן של כל הקטעים יחד:', math: `t = ${sum(times)} = ${q(total(times), 's')}` }] : []),
  ])
}

/** משך הקטע האחרון כבר כתוב בפירוט הקטעים (או לא נחוץ), ולכן לא חוזרים עליו אחרי הסיכום */
const withWhole = (whole: Line[], own: Line[]) => (whole.length ? [...whole, ...own.filter((l) => !l.text.startsWith('משך הקטע'))] : own)

function answer(c: Context, id: string, answers: Answer[]): string | null {
  const { topic, start, g, before, after, dt, step, when } = c
  const ask = askOf(topic, id)
  if (!ask) return 'אחת השאלות כבר לא נמצאת בנושא הזה. בחרו שאלה אחרת.'
  if (ask.timed && !step.end) return `כדי לשאול על ״${ask.name}״ צריך לבחור מתי הקטע מסתיים.`
  const moment = (t: number): Moment => ({ names: start.names, before, after: t === dt ? after : advance(topic, before, t, start), dt: t, g, start })
  const add = (key: string, m: Moment, value: number | string, label: string, text: string) => {
    if (typeof value === 'string') return value
    if (!Number.isFinite(value)) return `אי אפשר לחשב את ״${ask.name}״ במצב הזה.`
    const unit = typeof ask.unit === 'string' ? ask.unit : ask.unit(m)
    answers.push({ key, label, ask: text, unit, value: exact(value), how: solution(c, ask, m, value, unit), ...(ask.marks && { marks: ask.marks(m) }), ...(ask.words && { words: ask.words }) })
    // הפירוט של הקטעים הקודמים נבנה רק כשקוראים את הפתרון, כדי לא להאט את הגרלת המספרים
    if (WHOLE.includes(ask.id)) {
      const added = answers.at(-1)!
      const own = added.how
      let full: Line[] | undefined
      Object.defineProperty(added, 'how', { enumerable: true, get: () => (full ??= withWhole(wholeHow(c, ask.id), own)) })
    }
    return null
  }
  const [many, between] = [id.startsWith(LIST), id.startsWith(BETWEEN)]
  if (!many && !between) {
    const m = moment(dt)
    const [text, label] = ask.id === 'dt' || ask.id === 't' ? when[ask.id] : [ask.ask(m), ask.label(m)]
    return add(ask.id, m, ask.value(m), told(label, when, start.names, !!ask.timed), told(text, when, start.names, !!ask.timed))
  }
  const times = [...new Set(step.times ?? [])].sort((p, r) => p - r)
  if (times.length < (between ? 2 : 1)) return between ? 'כתבו לפחות שני זמנים, עם פסיק ביניהם.' : 'כתבו באילו שניות לשאול, עם פסיק ביניהן.'
  const late = times.find((t) => t > dt + 1e-7)
  if (late !== undefined) return `ביקשתם לשאול על ${q(late, 's')}, אבל הקטע נמשך רק ${q(dt, 's')}.`
  if (times.some((t) => !(t > 0))) return 'הזמנים צריכים להיות גדולים מאפס.'
  for (const [i, t] of times.entries()) {
    const m = moment(t)
    const value = ask.value(m)
    if (many) {
      const at = when.after(t)
      const here = (text: string) => told(text, { ...when, at, span: at }, start.names)
      const problem = add(`${ask.id}@${t}`, m, value, here(ask.label(m)), here(ask.ask(m)))
      if (problem) return problem
      continue
    }
    if (!i) continue
    const from = times[i - 1]!
    const earlier = moment(from)
    const was = ask.value(earlier)
    if (typeof value === 'string' || typeof was === 'string') return typeof value === 'string' ? value : (was as string)
    const span = when.between(from, t)
    const here = (text: string) => told(text, { ...when, at: span, span }, start.names)
    const unit = typeof ask.unit === 'string' ? ask.unit : ask.unit(m)
    answers.push({
      key: `${ask.id}@${from}-${t}`,
      ...changeOf(ask, here(ask.label(m)), here(ask.ask(m))),
      unit,
      value: exact(value - was),
      how: [...solution(c, ask, earlier, was, unit), ...ask.how(m), { text: 'מחסירים את הראשון מהשני:', math: `${f(value)} − ${was < 0 ? `(${f(was)})` : f(was)} = ${q(value - was, unit)}` }],
    })
  }
  return null
}

/** הנתונים שאפשר לשאול עליהם ״מה אם״, עם המפתח שלהם במצב */
export function whatIfKeys(topic: Topic, before: State): { key: string; field: Field; name: string }[] {
  return topic.fields.flatMap((x) => {
    const key = x.state ?? x.key
    if (x.pick || before[key] === undefined || /^(x0|x1|x2|h0|wait|d)$/.test(x.key)) return []
    const name = bareName(x).replace('ההתחלתית', 'בתחילת הקטע').replace('ההתחלתי', 'בתחילת הקטע')
    return [{ key, field: x, name }]
  })
}

interface Segment {
  prior: State
  step: Step
  index: number
  when: When
}

/** ערך השאלה בקטע, כשאחד הנתונים אחר. NaN כשזה לא יכול לקרות */
function tryValue(topic: Topic, segment: Segment, ask: AskDef, start: Start, g: number, options: Options, override?: [string, number]): { value: number; m: Moment; problem: string | null } {
  const { before, problem } = prepare(topic, segment.prior, segment.step, g, (_, value) => value, options, segment.index, override)
  const step = ask.timed ? segment.step : { ...segment.step, end: undefined }
  const got = problem ?? run(topic, before, step, start, g)
  const m: Moment = { names: start.names, before, after: typeof got === 'string' ? before : got.after, dt: typeof got === 'string' ? 0 : got.dt, g, start }
  if (typeof got === 'string') return { value: NaN, m, problem: got }
  const value = ask.value(m)
  return typeof value === 'string' ? { value: NaN, m, problem: value } : { value, m, problem: null }
}

/** ערך הנתון שנותן את התוצאה המבוקשת. מחפש בכל הטווח שהגיוני לו */
function findRoots(x: Field, now: number, value: (at: number) => number, target: number): number[] | 'many' {
  const top = /°/.test(x.unit) ? 90 : /מקדם/.test(x.name) ? 3 : Math.max(1, Math.abs(now)) * 300
  const grid = new Set<number>([now])
  const N = 400
  for (let i = 0; i <= N; i++) {
    // צפוף ליד אפס ודליל רחוק ממנו
    const at = top * (i / N) ** 3
    if (at > 0 || !x.positive) grid.add(at)
    if (!x.positive && !x.min0) grid.add(-at)
  }
  const points = [...grid].sort((p, r) => p - r).map((at) => ({ at, off: value(at) - target }))
  const close = Math.max(1e-7, Math.abs(target) * 1e-7)
  const roots: number[] = []
  let flat = 0
  points.forEach((p, i) => {
    const next = points[i + 1]
    if (Math.abs(p.off) <= close) {
      flat += 1
      roots.push(p.at)
      return
    }
    if (!next || !Number.isFinite(p.off) || !Number.isFinite(next.off) || p.off * next.off >= 0 || Math.abs(next.off) <= close) return
    let [low, high] = [p.at, next.at]
    for (let k = 0; k < 100; k++) {
      const middle = (low + high) / 2
      if ((value(middle) - target) * p.off > 0) low = middle
      else high = middle
    }
    const at = (low + high) / 2
    // קפיצה, כמו ברגע שהחיכוך הסטטי נשבר, אינה פתרון
    if (Math.abs(value(at) - target) <= Math.max(1e-5, Math.abs(target) * 1e-5)) roots.push(at)
  })
  const apart = roots.filter((r, i) => !roots.slice(0, i).some((e) => Math.abs(e - r) <= 1e-5 * Math.max(1, Math.abs(r))))
  return flat > 2 ? 'many' : apart
}

function whatIf(topic: Topic, segment: Segment, step: Step, start: Start, g: number, options: Options): { answers: Answer[]; problem: string | null } {
  const fail = (problem: string) => ({ answers: [], problem })
  const w = step.whatif
  const base = prepare(topic, segment.prior, segment.step, g, (_, value) => value, options, segment.index).before
  const known = whatIfKeys(topic, base).find((k) => k.key === w?.key)
  const ask = w && askOf(topic, w.ask)
  if (!w || !known || !ask) return fail('צריך לבחור איזה נתון משתנה ומה שואלים עליו.')
  if (!Number.isFinite(w.value)) return fail(w.how === 'find' ? 'איזו תוצאה רוצים? צריך מספר.' : 'צריך לכתוב את הערך האחר.')
  const { field: x } = known
  const name = told(known.name, segment.when, start.names)
  const now = tryValue(topic, segment, ask, start, g, options)
  if (now.problem) return fail(now.problem)
  const label = ask.id === 'dt' || ask.id === 't' ? segment.when[ask.id][1] : ask.label(now.m)
  const short = told(label, segment.when, start.names, !!ask.timed)
  // כשהשאלה עצמה לא אומרת באיזה רגע מדובר, אומרים באיזה סעיף
  const where = segment.index >= 0 && short === label ? ` ב${sectionName(segment.index)}` : ''
  const unit = typeof ask.unit === 'string' ? ask.unit : ask.unit(now.m)
  const was = x.gender === 'f' ? 'הייתה' : 'היה'
  const old = base[w.key]!
  if (w.how === 'find') {
    const roots = findRoots(x, old, (at) => tryValue(topic, segment, ask, start, g, options, [w.key, at]).value, w.value)
    if (roots === 'many') return fail(`ערכים רבים של ״${name}״ נותנים את התוצאה הזאת, ולכן אין תשובה אחת.`)
    if (!roots.length) return fail(`אין ערך של ״${name}״ שנותן ${short} של ${q(w.value, unit)}.`)
    if (roots.length > 1) return fail(`יש כמה תשובות: ${roots.map((r) => q(r, x.unit)).join(', ')}. בחרו תוצאה אחרת.`)
    if (same(roots[0], old)) return fail('זו כבר התוצאה בסעיף הזה. בחרו תוצאה אחרת.')
    const value = roots[0]!
    const { m } = tryValue(topic, segment, ask, start, g, options, [w.key, value])
    const context = { topic, start, step: ask.timed ? segment.step : { ...segment.step, end: undefined }, g, before: m.before, after: m.after, dt: m.dt }
    return {
      problem: null,
      answers: [
        {
          key: 'find',
          label: `${name}, כדי ש${short} ${ask.gender === 'f' ? 'תהיה' : ask.gender === 'm' ? 'יהיה' : 'יהיו'} ${q(w.value, unit)}`,
          ask: `מה ${x.gender === 'f' ? 'צריכה' : 'צריך'} להיות ${name} כדי ש${short}${where} ${ask.gender === 'f' ? 'תהיה' : ask.gender === 'm' ? 'יהיה' : 'יהיו'} ${q(w.value, unit)}?`,
          unit: x.unit,
          value: exact(value),
          how: [{ text: `כותבים את אותם חישובים, אבל ${name} לא ${x.gender === 'f' ? 'ידועה' : 'ידוע'}, ומבודדים ${x.gender === 'f' ? 'אותה' : 'אותו'}. מקבלים ${q(value, x.unit)}.` }, { text: 'בודקים שזה נותן את התוצאה המבוקשת:' }, ...solution(context, ask, m, w.value, unit)],
        },
      ],
    }
  }
  if (w.how === 'times' && !(w.value > 0)) return fail('כתבו פי כמה, מספר גדול מאפס.')
  if (w.how === 'times' && still(old)) return fail(`${name} ${was} 0, ולכן אי אפשר להגדיל ${x.gender === 'f' ? 'אותה' : 'אותו'} פי מספר.`)
  const next = w.how === 'times' ? old * w.value : w.value
  const wrong = fieldsProblem([x], { [x.key]: next })
  if (wrong) return fail(wrong)
  const other = tryValue(topic, segment, ask, start, g, options, [w.key, next])
  if (other.problem) return fail(`במקרה הזה: ${other.problem}`)
  const context = { topic, start, step: ask.timed ? segment.step : { ...segment.step, end: undefined }, g, before: other.m.before, after: other.m.after, dt: other.m.dt }
  const how = solution(context, ask, other.m, other.value, unit)
  const would = ask.gender === 'f' ? 'הייתה' : ask.gender === 'm' ? 'היה' : 'היו'
  if (w.how === 'times') {
    if (still(now.value)) return fail(`${short} ${would} 0, ולכן אי אפשר לשאול פי כמה.`)
    const change = ask.gender === 'f' ? 'תשתנה' : ask.gender === 'm' ? 'ישתנה' : 'ישתנו'
    const smaller = ask.gender === 'f' ? 'תקטן' : ask.gender === 'm' ? 'יקטן' : 'יקטנו'
    const [big, k] = w.value >= 1 ? [x.gender === 'f' ? 'גדולה' : 'גדול', w.value] : [x.gender === 'f' ? 'קטנה' : 'קטן', 1 / w.value]
    return {
      problem: null,
      answers: [
        {
          key: 'times',
          label: `פי כמה ${short} ${ask.gender === 'f' ? 'משתנה' : 'משתנה'}`,
          ask: `נניח ש${name} ${big} פי ${f(k)}, ושאר הנתונים זהים. פי כמה ${change} ${short}${where}? (אם לא ${change}, כתבו 1. אם ${smaller}, כתבו מספר קטן מ־1.)`,
          unit: '',
          value: exact(other.value / now.value),
          how: [{ text: 'מחשבים עם הנתון החדש:' }, ...how, { text: 'ומחלקים בתוצאה המקורית:', math: `${f(other.value)} / ${f(now.value)} = ${f(other.value / now.value)}` }],
        },
      ],
    }
  }
  return {
    problem: null,
    answers: [
      {
        key: 'set',
        label: `${short}, אילו ${name} ${was} ${q(next, x.unit)}`,
        ask: `נניח ש${name} ${x.gender === 'f' ? 'הייתה' : 'היה'} ${q(next, x.unit)}, ושאר הנתונים זהים. מה ${would} ${short}${where}?`,
        unit,
        value: exact(other.value),
        how,
        ...(ask.marks && { marks: ask.marks(other.m) }),
      },
    ],
  }
}

/** האם יש לנושא מהירות אחת לאורך כל השאלה, שאפשר לצייר */
export const drawable = (topic: Topic) => !graphKind(topic.id) && topic.id !== 'throw' && topic.asks.some((ask) => ask.id === 'v') && topic.ends.length > 0
function drawAnswers(done: Solved[], names: Name[]): Answer[] {
  const points: { t: number; v: number }[] = []
  for (const s of done) {
    if (!(s.dt > 0)) continue
    const last = points.at(-1)
    if (!last || !same(last.v, s.before.v)) points.push({ t: s.before.t!, v: s.before.v! })
    points.push({ t: s.after.t!, v: s.after.v! })
  }
  return points.map((p, i) => {
    const jump = [points[i - 1], points[i + 1]].findIndex((o) => o && same(o.t, p.t))
    const when = `t = ${q(p.t, 's')}${jump < 0 ? '' : jump ? ' (רגע לפני השינוי)' : ' (רגע אחרי השינוי)'}`
    return { key: `g${i}`, label: `המהירות ב־${when}`, ask: `המהירות של ה${names[0]!.text} ב־${when}`, unit: 'm/s', value: exact(p.v), graphAt: p.t, how: [{ text: 'זו המהירות שחישבנו לרגע הזה.', math: `v = ${q(p.v, 'm/s')}` }] }
  })
}

/** ברגע שכבר עבר אין ״קטע״, ולכן לא שואלים על מה שנמדד לאורכו */
export const atMoment = (id: string) => !/^((\d?)(dt|t|dx|dy|dv|avg)|top|draw)$|:/.test(id)

/**
 * ״בזמן מסוים״ שכבר עבר, בסעיף ששואלים בו: לא ממשיכים את הסיפור, אלא חוזרים לקטע שבו זה קרה.
 * null כשזה סעיף רגיל. real: החישוב הנכון, כשממשיכים מהמספרים של התלמיד.
 */
function lookBack(step: Step, now: State, real?: Solved): number | null {
  if (step.type !== 'ask' || step.end?.id !== 'atTime') return null
  if (real) return real.past?.at ?? null
  const at = step.end.value
  return at > 0 && now.t !== undefined && at <= now.t + 1e-7 ? at : null
}

function answerPast(topic: Topic, start: Start, step: Step, g: number, at: number, earlier: { solved: Solved; step: Step }[], answers: Answer[]): { past?: Solved['past']; problem: string | null } {
  const moving = earlier.filter((e) => e.solved.dt > 0)
  // אצל תלמיד שהמספרים שלו קיצרו את התנועה, ממשיכים את הקטע האחרון
  const found = moving.find((e) => e.solved.after.t! >= at - 1e-7) ?? moving.at(-1)
  if (!found) return { problem: 'עוד לא הייתה תנועה שאפשר לשאול עליה.' }
  const { before } = found.solved
  const dt = at - before.t!
  const after = advance(topic, before, dt, start)
  const past = { at, before, after, dt }
  const moment = `לאחר ${q(at, 's')} מתחילת התנועה`
  const when: When = { first: moment, at: moment, span: moment, whole: `במשך ${q(at, 's')} מתחילת התנועה`, state: moment, after: () => moment, between: () => moment, dt: ['', ''], t: ['', ''] }
  const context: Context = { topic, start, step: { ...found.step, end: { id: 'time', value: dt } }, g, before, after, dt, when }
  let problem: string | null = null
  for (const id of step.asks) problem ??= atMoment(id) ? answer(context, id, answers) : 'ברגע שכבר עבר אפשר לשאול רק על מה שקורה ברגע עצמו. בחרו שאלה אחרת.'
  for (const a of answers) a.how = a.how.map((line) => ({ ...line, text: line.text.replace('בסוף הקטע', 'ברגע הזה') }))
  return { past, problem }
}

const failed = (state: State, problem: string): Solved => ({ before: state, after: state, dt: 0, answers: [], problem })
const wordsFull = ({ words }: Step) => !!words && !!words.text.trim() && words.options.filter((o) => o.trim()).length >= 2 && !!words.options[words.right]?.trim()
/** המצב לא הגיוני. עם שאלה ותשובות שהמורה כתב זו רק אזהרה, ובלעדיהן אין מה לשאול */
const unlikely = (state: State, step: Step, problem: string): Solved => (wordsFull(step) ? { ...failed(state, ''), problem: null, warn: problem, answers: [wordsAnswer(step)] } : failed(state, problem))

/** מחשב את כל השרשרת */
export function solve(start: Start, steps: Step[], g: number, options: Options = {}): Solved[] {
  const topic = topicOf(start.topic)
  const bad = startMissing(start)
  if (!topic || bad) return steps.map(() => ({ ...failed({}, bad!), missing: true }))
  const odd = startWarning(start)
  const { given } = options
  // כשממשיכים מהתלמיד, הולכים לצד החישוב הנכון ומשווים
  const truth = given ? solve(start, steps, g) : null
  let state = clean(topic.begin(start))
  let kept: Record<string, { mine: number; real: number }> = {}
  const done: Solved[] = []
  const clock = newClock()
  const blank: Step = { type: 'ask', asks: [], mode: 'type' }
  let last: Segment | null = topic.ends.length ? null : { prior: state, step: blank, index: -1, when: whenOf(clock, topic, start, blank) }
  steps.forEach((step, i) => {
    const real = truth?.[i]
    if (step.recap && real) {
      state = { ...(i ? truth[i - 1]!.after : state) }
      kept = {}
    }
    if (step.words) {
      const { text, options: list, right } = step.words
      const problem = !text.trim() || list.filter((o) => o.trim()).length < 2 || !list[right]?.trim() ? 'כתבו שאלה, לפחות שתי תשובות, וסמנו את הנכונה.' : null
      if (step.type === 'whatif') {
        done.push({ before: state, after: state, dt: 0, answers: problem ? [] : [wordsAnswer(step)], problem })
        return
      }
    }
    if (step.type === 'whatif') {
      done.push(last ? { before: state, after: state, dt: 0, ...whatIf(topic, last, step, start, g, options) } : failed(state, '״מה אם״ מתייחס לסעיף שלפניו. הוסיפו קודם סעיף רגיל.'))
      return
    }
    if (odd) {
      done.push(unlikely(state, step, odd))
      return
    }
    const mine = (id: string) => given?.[`${i}:${id}`]
    const at = lookBack(step, state, real)
    if (at !== null) {
      const answers: Answer[] = []
      const earlier = done.map((solved, k) => ({ solved, step: steps[k]! }))
      const got = answerPast(topic, start, step, g, at, earlier, answers)
      if (step.words) {
        const { text, options: list, right } = step.words
        if (!text.trim() || list.filter((o) => o.trim()).length < 2 || !list[right]?.trim()) got.problem ??= 'כתבו שאלה, לפחות שתי תשובות, וסמנו את הנכונה.'
        else answers.push(wordsAnswer(step))
      }
      done.push(got.problem && wordsFull(step) ? unlikely(state, step, got.problem) : { before: state, after: state, dt: 0, answers, ...got })
      return
    }
    if (step.type === 'change') kept = {}
    const use = (key: string, value: number) => {
      const here = mine(key)
      if (here !== undefined) return here
      const old = kept[key]
      return old && real && same(old.real, readReal(topic, real, start, g, key)) ? old.mine : value
    }
    const prior = state
    const { before, problem: early, missing } = prepare(topic, prior, step, g, use, options, i)
    const moved = early ?? run(topic, before, step, start, g, mine('dt'))
    // תלמיד שטעה בחיכוך עדיין נשאר באותו רגע, כמו בחישוב הנכון
    const stays = !early && (real ? !!real.stays : typeof moved === 'string' && staysPut(topic, before, step))
    const got = stays ? { dt: 0, after: before } : (real?.warn ?? moved)
    if (typeof got === 'string') {
      const other = !early && step.end && !/^(time|atTime)$/.test(step.end.id) && motionless(topic, before)
      if (missing || /צריך (לבחור|מספר)/.test(got)) done.push({ ...failed(before, got), missing: true })
      else {
        done.push(unlikely(before, step, other ? `${got} כדי לשאול על זה בחרו ״לאחר משך זמן״.` : got))
        // הסעיפים הבאים ממשיכים מהרגע הזה, עם השינוי אם היה
        if (done.at(-1)!.warn) state = before
      }
      return
    }
    const { dt, after } = got
    const solved: Solved = { before, after, dt, answers: [], problem: null, prior, ...(stays && { stays }) }
    changed(clock, topic, start, step, before.t!, !still(prior.v ?? prior.v1 ?? 0), prior)
    const shown = stays ? { ...step, end: undefined } : step
    const when = whenOf(clock, topic, start, shown)
    done.push(solved)
    last = { prior, step, index: i, when }
    const context: Context = { topic, start, step: shown, g, before, after, dt, when, earlier: done.slice(0, -1) }
    if (step.words) {
      if (!step.words.text.trim() || step.words.options.filter((o) => o.trim()).length < 2 || !step.words.options[step.words.right]?.trim()) solved.problem = 'כתבו שאלה, לפחות שתי תשובות, וסמנו את הנכונה.'
      else solved.answers.push(wordsAnswer(step))
    } else
      for (const id of step.asks) {
        const problem = id === 'draw' ? (drawable(topic) && dt > 0 ? (solved.answers.push(...drawAnswers(done, start.names)), null) : 'כדי לבקש גרף צריך קטע תנועה.') : answer(context, id, solved.answers)
        solved.problem ??= problem
      }
    state = after
    if (!given) return
    // מכאן ממשיכים מהמספרים שהתלמיד כתב
    state = { ...after }
    for (const ask of topic.asks) {
      const value = mine(ask.id)
      if (value === undefined) continue
      ask.sets?.(state, value, before)
      if (!ask.timed && real) {
        const right = readReal(topic, real, start, g, ask.id)
        if (right !== undefined) kept[ask.id] = { mine: value, real: right }
      }
    }
  })
  return done
}

function readReal(topic: Topic, real: Solved, start: Start, g: number, key: string): number | undefined {
  const ask = topic.asks.find((a) => a.id === key)
  if (!ask || real.problem) return undefined
  const value = ask.value({ names: start.names, before: real.before, after: real.after, dt: real.dt, g, start })
  return typeof value === 'number' ? value : undefined
}

function wordsAnswer(step: Step): Answer {
  const { text, options, right } = step.words!
  return { key: 'words', label: text, ask: text, unit: '', value: right, words: options, how: [{ text: `התשובה הנכונה: ${options[right]}` }] }
}

/* ---------- הטקסט ---------- */

/** מה קורה בסעיף, נכתב לבד ממה שהמורה בחר */
export function leadText(start: Start, step: Step, solved: Solved, index: number): string {
  const topic = topicOf(start.topic)
  if (!topic || step.type === 'whatif' || solved.past) return ''
  const first = index === 0
  const { names } = start
  const end = step.end && !solved.stays && !solved.warn && topic.ends.find((e) => e.id === step.end!.id)
  const until = end ? ` ${end.text(names, step.end!.value)}` : ''
  const change = step.type === 'change' ? topic.changes.find((c) => c.id === step.change?.id) : undefined
  const said = change?.text(names, step.change!.values, solved.prior) ?? ''
  // ״לאחר מכן הרץ נע במהירות קבועה״ נשמע כמו מה שכבר קרה, ולכן אומרים שהמהירות השתנתה
  const next = !first && /setv$/.test(change?.id ?? '') ? said.replace(/ (נע|נעה|נעים) במהירות/, (_, moves: string) => ` ${{ נע: 'משנה את מהירותו, ונע', נעה: 'משנה את מהירותה, ונעה', נעים: 'משנים את מהירותם, ונעים' }[moves]} במהירות`) : said
  const happens = change ? `${first ? '' : 'לאחר מכן '}${next}` : ''
  if (solved.problem && !solved.answers.length) return happens && `${happens}.`
  const { before } = solved
  // ״האם הארגז יזוז?״: ״הארגז נשאר במנוחה״ או ״נע״ היה מגלה את התשובה
  if ((step.words || step.asks.includes('moves')) && end && /^(time|atTime)$/.test(end.id) && before.rest !== undefined && still(before.v ?? before.v1 ?? 0) && still(before.v2 ?? 0)) return `${happens && `${happens}. `}נתבונן ב${names.length > 1 ? 'גופים' : names[0]!.text}${until}.`
  // ״גודל הכוח משתנה״, ״החוט נקרע״ או ״עובר למשטח חלק״ לא אומר מה הגוף עושה, ולכן התנועה נכתבת במשפט משלה
  if (change && (before.rest || !end || /משתנ|נקרע|לפעול|למשטח/.test(happens))) {
    if (!end) return `${happens}.`
    const goes = topic.goes(names, false, before)
    if (happens.includes(', ו')) return `${happens}. ${goes}${until}.`
    // אותו נושא בשני החלקים לא נכתב פעמיים: ״הארגז עובר למשטח חלק וממשיך לנוע״
    const subject = names.length ? `${the(names[0]!)} ` : ''
    const again = !!subject && happens.replace(/^לאחר מכן /, '').startsWith(subject) && goes.startsWith(subject)
    return again ? `${happens} ו${goes.slice(subject.length)}${until}.` : `${happens}, ו${goes}${until}.`
  }
  if (change) return `${happens},${until}.`
  return end ? `${topic.goes(names, first, before)}${until}.` : ''
}

/** ״ידוע כי״: מה שנכון ברגע שבו הסעיף מתחיל */
export function recapText(start: Start, before: State, names = start.names): string {
  const topic = topicOf(start.topic)
  if (!topic) return ''
  if (!topic.recap && before.x === undefined) return ''
  const says = topic.recap ? topic.recap(names, before) : placed(names[0]!, before.x!, before.v!)
  if (!says) return ''
  return topic.ends.length ? `ידוע כי לאחר ${q(before.t!, 's')} מתחילת התנועה ${says}.` : `ידוע כי ${says}.`
}

/** הנתונים שהתלמיד מקבל. g נכתב רק כשהסעיפים צריכים אותו */
export const givensOf = (start: Start, g: number, steps?: Step[]): string[] => {
  const topic = topicOf(start.topic)
  if (!topic || startMissing(start)) return []
  return [...topic.givens(start), ...(usesG(start, steps) ? [`g = ${q(g, 'm/s²')}`] : [])]
}

/** רחוקים זה מזה, כדי לתפוס גם מקרה שבו g רק קובע אם הגוף זז */
const PROBES = [10, 0.5, 2, 5, 9, 11, 20, 50, 200]
const needs = new WeakMap<Step[], { key: string; yes: boolean }>()
/** האם התשובות תלויות ב־g. בלי סעיפים: האם הנושא תלוי בו */
export function usesG(start: Start, steps?: Step[]): boolean {
  if (!topicOf(start.topic)?.gravity) return false
  if (!steps) return true
  // בשאלה או בנתון שהמורה כתב במילים אי אפשר לדעת
  if (startWarning(start) || steps.some((s) => s.words || s.note?.trim())) return true
  const key = JSON.stringify([start.topic, start.values, steps])
  const saved = needs.get(steps)
  if (saved?.key === key) return saved.yes
  const [right, ...rest] = PROBES.map((g) => solve(start, steps, g))
  if (right!.some((s) => s.problem)) return true
  // מצב שלא ייתכן עם g אחר, למשל גוף שמתרומם, לא אומר שהתלמיד צריך את g
  const yes = rest.some((other) => other.some((s, i) => !s.problem && s.answers.some((a, k) => !same(a.value, right![i]!.answers[k]?.value))))
  needs.set(steps, { key, yes })
  return yes
}

/** גרף המהירות של כל השאלה, נבנה לבד מהקטעים */
export function velocityGraph(start: Start, solved: Solved[]): TaskGraph | null {
  if (graphKind(start.topic)) return givenGraph(start)
  const topic = topicOf(start.topic)
  if (!topic || !drawable(topic)) return null
  const points = solved.flatMap((s) => (s.problem || !(s.dt > 0) ? [] : [{ t: Number(s.before.t!.toFixed(3)), v: s.before.v! }, { t: Number(s.after.t!.toFixed(3)), v: s.after.v! }]))
  return points.length > 1 ? { kind: 'v', vector: true, points: points.slice(0, 40) } : null
}

