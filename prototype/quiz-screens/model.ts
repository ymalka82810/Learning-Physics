/*
 * הלוגיקה של ההדגמה: גוף אחד על קו ישר, שרשרת סעיפים, וכל סעיף ממשיך מהמקום שבו הקודם נגמר.
 * זו לא תשתית סופית. היא כאן כדי שהמסכים יציגו מספרים אמיתיים.
 */
import { formatNumber } from '../../src/questions/engine'
import type { TaskGraph } from '../../src/tasks/graph'

export type TopicId = 'motion' | 'forces'
/** זכר, נקבה או רבים. לפיו נכתבים הפעלים */
export type Gender = 'm' | 'f' | 'p'
export const by = (start: { gender: Gender }, male: string, female: string, plural: string) => ({ m: male, f: female, p: plural })[start.gender]

/** מי שאפשר לבחור מהרשימה */
export const BODIES: [name: string, gender: Gender][] = [
  ['רכב', 'm'],
  ['משאית', 'f'],
  ['אוטובוס', 'm'],
  ['רכבת', 'f'],
  ['אופנוע', 'm'],
  ['אופניים', 'p'],
  ['רוכבת', 'f'],
  ['רץ', 'm'],
  ['ארגז', 'm'],
  ['עגלה', 'f'],
  ['מזחלת', 'f'],
]

export interface Start {
  topic: TopicId
  story: string
  body: string
  gender: Gender
  x0: number
  v0: number
  /** תאוצה (תנועה) */
  a: number
  /** כוחות */
  m: number
  F: number
  /** מקדם החיכוך הקינטי: כשהגוף זז */
  mu: number
  /** מקדם החיכוך הסטטי: כל עוד הגוף במנוחה */
  mus: number
}

export type Change =
  | { kind: 'keep' }
  | { kind: 'accel'; a: number }
  | { kind: 'brake'; a: number }
  | { kind: 'steady' }
  | { kind: 'force'; F: number }
  | { kind: 'mu'; mu: number; mus: number }
  | { kind: 'mass'; m: number }
export type End = { kind: 'time' | 'atTime' | 'dist' | 'atPos' | 'speed'; value: number } | { kind: 'stop' }
export type AskId = 'v' | 'x' | 'dx' | 'dt' | 't' | 'a' | 'avg' | 'friction' | 'xList' | 'massOld' | 'forceOld' | 'words'

export interface Words {
  text: string
  options: string[]
  right: number
}
export interface Section {
  id: number
  type: 'ask' | 'change' | 'whatif'
  change: Change
  end: End
  asks: AskId[]
  /** לשאלה על כמה זמנים */
  times: number[]
  words: Words
  mode: 'type' | 'choice'
  other: boolean
  /** מציגים לתלמיד את מה שידוע עד כאן */
  recap: boolean
  /** הדגמה חיה של המקרה, מעל השאלה */
  live?: boolean
}

export interface Settings {
  title: string
  minutes: number
  g: number
  carried: 'keep' | 'deduct'
  change: 'allow' | 'lock'
  tolerance: number
  shuffle: boolean
  versions: number
  hints: boolean
  opens: string
  due: string
}

export interface Quiz {
  start: Start
  sections: Section[]
  settings: Settings
}

export interface State {
  t: number
  x: number
  v: number
  a: number
  m: number
  F: number
  mu: number
  mus: number
  /** התאוצה הקודמת, שהייתה שונה מהנוכחית */
  old?: number
}

export interface Answer {
  key: string
  /** שם קצר, לתשובון ולדוח */
  label: string
  /** השאלה כמו שהתלמיד קורא אותה */
  ask: string
  unit: string
  value: number
}
export interface Solved {
  before: State
  after: State
  dt: number
  answers: Answer[]
  problem: string | null
}

export const f = (n: number) => formatNumber(Number(n.toFixed(2)), 20)
const u = { v: 'm/s', x: 'm', t: 's', a: 'm/s²', F: 'N', m: 'kg' }
/** מספר ויחידה, כמו בספר הקורס */
export const q = (n: number, unit: string) => `${f(n)} ${unit}`

export const emptyStart = (topic: TopicId = 'motion'): Start =>
  topic === 'motion'
    ? { topic, story: '', body: 'רכב', gender: 'm', x0: 0, v0: 0, a: 2, m: 1000, F: 0, mu: 0, mus: 0 }
    : { topic, story: '', body: 'ארגז', gender: 'm', x0: 0, v0: 0, a: 0, m: 10, F: 40, mu: 0.2, mus: 0.3 }

export const newSettings = (): Settings => ({ title: '', minutes: 30, g: 10, carried: 'keep', change: 'lock', tolerance: 1, shuffle: false, versions: 1, hints: false, opens: '', due: '' })

let lastId = 0
export const newSection = (type: Section['type'] = 'ask'): Section => ({
  id: ++lastId + Date.now(),
  type,
  change: { kind: 'keep' },
  end: { kind: 'time', value: 5 },
  asks: [],
  times: [3, 5, 6, 10],
  words: { text: '', options: ['', '', ''], right: 0 },
  mode: 'type',
  other: false,
  recap: false,
})

const forceAccel = (s: State, g: number) => {
  // במנוחה: כל עוד הכוח לא גדול מהחיכוך הסטטי המרבי, הגוף לא זז
  if (s.v <= 1e-9 && Math.abs(s.F) <= s.mus * s.m * g + 1e-9) return 0
  return (s.F - s.mu * s.m * g) / s.m
}

const resting = (s: State) => s.v <= 1e-9 && s.a === 0

/** כוח החיכוך: במנוחה סטטי, ושווה לכוח שמנסה להזיז. בתנועה קינטי */
export const friction = (s: State, g: number) => (resting(s) ? Math.abs(s.F) : s.mu * s.m * g)

export function startState(start: Start, g: number): State {
  const s: State = { t: 0, x: start.x0, v: start.v0, a: start.a, m: start.m, F: start.F, mu: start.mu, mus: start.mus }
  if (start.topic === 'forces') s.a = forceAccel(s, g)
  return s
}

function applyChange(s: State, change: Change, topic: TopicId, g: number): State {
  const next = { ...s }
  const way = s.v < 0 ? -1 : 1
  if (change.kind === 'accel') next.a = way * change.a
  if (change.kind === 'brake') next.a = -way * Math.abs(change.a)
  if (change.kind === 'steady') next.a = 0
  if (change.kind === 'force') next.F = change.F
  if (change.kind === 'mu') {
    next.mu = change.mu
    next.mus = change.mus
  }
  if (change.kind === 'mass') next.m = change.m
  if (topic === 'forces') next.a = forceAccel(next, g)
  if (next.a !== s.a) next.old = s.a
  return next
}

/** כמה זמן נמשך הקטע, או למה זה לא יכול לקרות */
function duration(s: State, end: End): { dt: number } | { problem: string } {
  const { v, a, t, x } = s
  const stopAt = a * v < 0 ? -v / a : Infinity
  const stopped = () => `הגוף נעצר לאחר ${q(stopAt, 's')} מתחילת הקטע, במיקום x = ${q(x + (v * stopAt) / 2, 'm')}. בחרו ״עד לעצירה״ או מספר קטן יותר.`
  if (end.kind === 'stop') {
    if (v === 0) return { problem: 'הגוף כבר נמצא במנוחה.' }
    return a * v < 0 ? { dt: stopAt } : { problem: 'הגוף לא מאט, ולכן לא ייעצר. קודם הוסיפו תאוטה או חיכוך.' }
  }
  if (end.kind === 'speed') {
    const dt = a === 0 ? NaN : (end.value - v) / a
    return dt > 0 && end.value >= 0 ? { dt } : { problem: `מהמהירות הנוכחית, ${q(v, 'm/s')}, הגוף לא יגיע למהירות של ${q(end.value, 'm/s')}.` }
  }
  if (end.kind === 'time' || end.kind === 'atTime') {
    const dt = end.kind === 'time' ? end.value : end.value - t
    if (!(dt > 0)) return { problem: `הזמן הזה כבר עבר. מתחילת התנועה חלפו ${q(t, 's')}.` }
    return dt > stopAt + 1e-9 ? { problem: stopped() } : { dt }
  }
  const way = end.kind === 'dist' ? end.value : end.value - x
  if (!(way > 0)) return { problem: `הגוף כבר עבר את המיקום הזה. הוא נמצא ב־x = ${q(x, 'm')}.` }
  if (a === 0) return v > 0 ? { dt: way / v } : { problem: 'הגוף נמצא במנוחה, ולכן לא יגיע לשם.' }
  const disc = v * v + 2 * a * way
  if (disc < 0) return { problem: stopped() }
  return { dt: (Math.sqrt(disc) - v) / a }
}

const at = (s: State, dt: number) => ({ x: s.x + s.v * dt + (s.a * dt * dt) / 2, v: s.v + s.a * dt })

/** מחשב את כל השרשרת. from מחליף את המצב שבתחילת סעיף, לבדיקת טעות נגררת */
export function solve(start: Start, sections: Section[], g: number): Solved[] {
  let state = startState(start, g)
  return sections.map((section) => {
    const solved = solveOne(state, section, start, g)
    state = solved.after
    return solved
  })
}

export function solveOne(state: State, section: Section, start: Start, g: number): Solved {
  const { topic, body } = start
  if (section.type === 'whatif') return { before: state, after: state, dt: 0, ...whatIf(state, section, body, g) }
  const before = applyChange(state, section.type === 'change' ? section.change : { kind: 'keep' }, topic, g)
  const got = duration(before, section.end)
  if ('problem' in got) return { before, after: state, dt: 0, answers: [], problem: got.problem }
  const { dt } = got
  const end = at(before, dt)
  const after: State = { ...before, t: before.t + dt, x: end.x, v: Math.abs(end.v) < 1e-9 ? 0 : end.v }
  if (topic === 'forces' && after.v <= 0) after.a = forceAccel({ ...after, v: 0 }, g)
  const answers: Answer[] = []
  const add = (key: string, label: string, ask: string, unit: string, value: number) => answers.push({ key, label, ask, unit, value: Number(value.toFixed(4)) })
  let problem: string | null = null
  for (const ask of section.asks) {
    if (ask === 'v') add('v', 'המהירות בסוף הקטע', `מהי מהירות ה${body} בסוף הקטע?`, u.v, after.v)
    if (ask === 'x') add('x', 'המיקום בסוף הקטע', `מהו מיקום ה${body} בסוף הקטע?`, u.x, after.x)
    if (ask === 'dx') add('dx', 'ההעתק בקטע', `מהו העתק ה${body} בקטע זה?`, u.x, after.x - before.x)
    if (ask === 'dt') add('dt', 'משך הקטע', 'כמה זמן נמשך קטע זה?', u.t, dt)
    if (ask === 't') add('t', 'הזמן מתחילת התנועה', 'כמה זמן חלף מתחילת התנועה עד סוף הקטע?', u.t, after.t)
    if (ask === 'a') add('a', 'התאוצה בקטע', `מהי תאוצת ה${body} בקטע זה?`, u.a, before.a)
    if (ask === 'avg') add('avg', 'המהירות הממוצעת בקטע', `מהי המהירות הממוצעת של ה${body} בקטע זה?`, u.v, (after.x - before.x) / dt)
    if (ask === 'friction') {
      const kind = topic === 'forces' && resting(before) ? 'הסטטי' : 'הקינטי'
      add('friction', `כוח החיכוך ${kind}`, `מהו גודלו של כוח החיכוך ${kind} בקטע זה?`, u.F, friction(before, g))
    }
    if (ask === 'xList')
      for (const time of section.times) {
        if (time <= dt + 1e-9) add(`x${time}`, `ההעתק לאחר ${q(time, 's')}`, `מהו העתק ה${body} לאחר ${q(time, 's')} מתחילת הקטע?`, u.x, at(before, time).x - before.x)
        else problem = `ביקשתם את ההעתק לאחר ${q(time, 's')}, אבל הקטע נמשך רק ${q(dt, 's')}.`
      }
  }
  return { before, after, dt, answers, problem }
}

/** ״מה אם״: שאלה על אפשרות אחרת, בלי לשנות את הסיפור */
function whatIf(s: State, section: Section, body: string, g: number): { answers: Answer[]; problem: string | null } {
  const answers: Answer[] = []
  let problem: string | null = null
  // התאוצה הקודמת שהייתה שונה מהנוכחית
  const old = s.old ?? s.a
  for (const ask of section.asks) {
    if (ask === 'massOld') {
      const m = s.F / (old + s.mu * g)
      if (m > 0) answers.push({ key: 'massOld', label: 'המסה הדרושה', ask: `מה צריכה להיות מסת ה${body} כדי שהתאוצה תחזור להיות ${q(old, 'm/s²')}?`, unit: u.m, value: Number(m.toFixed(4)) })
      else problem = 'בכוח הזה אין מסה שתיתן את התאוצה הקודמת.'
    }
    if (ask === 'forceOld') answers.push({ key: 'forceOld', label: 'הכוח הדרוש', ask: `איזה כוח אופקי צריך להפעיל על ה${body} כדי שהתאוצה תחזור להיות ${q(old, 'm/s²')}?`, unit: u.F, value: Number((s.m * (old + s.mu * g)).toFixed(4)) })
  }
  return { answers, problem }
}

export function changeName(start: Start, kind: Change['kind']): string {
  if (kind === 'accel') return by(start, 'מאיץ', 'מאיצה', 'מאיצים')
  if (kind === 'brake') return by(start, 'מאט', 'מאטה', 'מאטים')
  if (kind === 'steady') return `${by(start, 'נע', 'נעה', 'נעים')} במהירות קבועה`
  return { keep: 'בלי שינוי', force: 'גודל הכוח משתנה', mu: 'מקדם החיכוך משתנה', mass: 'המסה משתנה' }[kind]
}

export function changeText(start: Start, change: Change): string {
  const body = `ה${start.body}`
  const begins = `${body} ${by(start, 'מתחיל', 'מתחילה', 'מתחילים')}`
  if (change.kind === 'accel') return `${begins} להאיץ בתאוצה קבועה של ${q(change.a, 'm/s²')}`
  if (change.kind === 'brake') return `${begins} להאט בתאוטה קבועה של ${q(change.a, 'm/s²')}`
  if (change.kind === 'steady') return `${body} ${by(start, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע במהירות קבועה`
  if (change.kind === 'force') return `גודל הכוח האופקי משתנה ל־${q(change.F, 'N')}`
  if (change.kind === 'mu') return `${body} ${by(start, 'עובר', 'עוברת', 'עוברים')} למשטח ${change.mu || change.mus ? `שמקדם החיכוך הקינטי בו הוא ${f(change.mu)} והסטטי ${f(change.mus)}` : 'חלק'}`
  if (change.kind === 'mass') return `מסת ${body} משתנה ל־${q(change.m, 'kg')}`
  return ''
}
export function endText(start: Start, end: End): string {
  if (end.kind === 'stop') return 'עד לעצירה'
  if (end.kind === 'time') return `במשך ${q(end.value, 's')}`
  if (end.kind === 'atTime') return `עד ${q(end.value, 's')} מתחילת התנועה`
  if (end.kind === 'dist') return `לאורך דרך של ${q(end.value, 'm')}`
  if (end.kind === 'atPos') return `עד ${by(start, 'שהוא מגיע', 'שהיא מגיעה', 'שהם מגיעים')} למיקום x = ${q(end.value, 'm')}`
  return `עד למהירות של ${q(end.value, 'm/s')}`
}

/** תיאור מה שקורה בסעיף, נכתב לבד ממה שהמורה בחר. השאלות עצמן ב־Answer.ask */
export function leadText(start: Start, section: Section, solved: Solved): string {
  if (section.type === 'whatif') return ''
  const first = solved.before.t === 0
  if (start.topic === 'forces' && resting(solved.before)) {
    const happens = section.type === 'change' && section.change.kind !== 'keep' ? `${first ? '' : 'לאחר מכן '}${changeText(start, section.change)}. ` : ''
    return `${happens}ה${start.body} ${by(start, 'נשאר', 'נשארת', 'נשארים')} במנוחה ${endText(start, section.end)}.`
  }
  if (section.type === 'change' && section.change.kind !== 'keep') return `${first ? '' : 'לאחר מכן '}${changeText(start, section.change)}, ${endText(start, section.end)}.`
  const moves = first ? by(start, 'נע', 'נעה', 'נעים') : `${by(start, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`
  return `ה${start.body} ${moves} ${endText(start, section.end)}.`
}

/** הסעיף כולו, כמו בספר: התיאור ואחריו השאלות */
export function questionText(start: Start, section: Section, solved: Solved): string {
  const asks = section.asks.includes('words') ? [section.words.text || 'שאלה במילים'] : solved.answers.map((a) => a.ask)
  return [leadText(start, section, solved), ...asks].filter(Boolean).join(' ')
}

export function givens(start: Start, g: number): string[] {
  const body = `ה${start.body}`
  const its = by(start, 'שלו', 'שלה', 'שלהם')
  const list = [
    `המיקום ההתחלתי של ${body} הוא x₀ = ${q(start.x0, 'm')}.`,
    start.v0
      ? `המהירות ההתחלתית ${its} היא ${q(start.v0, 'm/s')}.`
      : start.topic === 'forces'
        ? `${body} ${by(start, 'נמצא', 'נמצאת', 'נמצאים')} במנוחה.`
        : `${body} ${by(start, 'מתחיל', 'מתחילה', 'מתחילים')} לנוע ממנוחה.`,
  ]
  if (start.topic === 'motion') list.push(start.a * start.v0 < 0 ? `התאוטה ${its} קבועה: ${q(Math.abs(start.a), 'm/s²')}.` : start.a ? `התאוצה ${its} קבועה: ${q(start.a, 'm/s²')}.` : `המהירות ${its} קבועה.`)
  else
    list.push(
      `מסת ${body} היא ${q(start.m, 'kg')}.`,
      `כוח אופקי שגודלו ${q(start.F, 'N')} פועל על ${body}.`,
      ...(start.mu || start.mus ? [`מקדם החיכוך הסטטי בין ${body} למשטח הוא\u00a0${f(start.mus)}.`, `מקדם החיכוך הקינטי בין ${body} למשטח הוא\u00a0${f(start.mu)}.`] : ['המשטח חלק.']),
      `g = ${q(g, 'm/s²')}`,
    )
  return list
}

/** גרף המהירות של כל השאלה, נבנה לבד מהקטעים */
export function velocityGraph(solved: Solved[]): TaskGraph | null {
  const points: { t: number; v: number }[] = []
  for (const s of solved) {
    if (s.problem || s.dt <= 0) continue
    points.push({ t: Number(s.before.t.toFixed(3)), v: s.before.v }, { t: Number(s.after.t.toFixed(3)), v: s.after.v })
  }
  return points.length > 1 ? { kind: 'v', vector: true, points } : null
}

/** תשובות שגויות להצעה: טעויות שתלמיד עלול לעשות */
export function wrongOptions(right: number): number[] {
  const out: number[] = []
  for (const w of [right * 1.5, right / 2, right + 10, right * 2, right - 2]) {
    const n = Number(w.toFixed(2))
    if (n !== Number(right.toFixed(2)) && !out.includes(n) && out.length < 3) out.push(n)
  }
  return out
}

export const isNear = (value: number, right: number, percent: number) => Math.abs(value - right) <= Math.max(0.005, (Math.abs(right) * percent) / 100)

/** למה תשובה שונה מהנכונה. null כשלא זוהה */
export function diagnose(quiz: Quiz, index: number, key: string, value: number, given: Record<string, number>): { note: string; points: 'full' | 'teacher' | 'none' | 'carried' } | null {
  const { start, sections, settings } = quiz
  const right = solve(start, sections, settings.g)[index]?.answers.find((a) => a.key === key)
  if (!right) return null
  const same = (other: number | undefined) => other !== undefined && isNear(value, other, settings.tolerance)
  if (isNear(value, right.value, Math.max(6, settings.tolerance * 3))) return { note: 'קרוב מאוד, כנראה עיגול בדרך', points: 'full' }
  // ממשיכים מהמספרים שהתלמיד עצמו כתב בסעיפים הקודמים
  let state = startState(start, settings.g)
  let changed = false
  for (let i = 0; i < index; i++) {
    const s = solveOne(state, sections[i]!, start, settings.g)
    state = { ...s.after }
    for (const k of ['v', 'x'] as const) {
      const mine = given[`${i}:${k}`]
      if (mine !== undefined && !isNear(mine, s.after[k], settings.tolerance)) {
        state[k] = mine
        changed = true
      }
    }
  }
  if (changed && same(solveOne(state, sections[index]!, start, settings.g).answers.find((a) => a.key === key)?.value)) return { note: 'טעות נגררת: חישוב נכון מתשובה קודמת שגויה', points: 'carried' }
  for (const g of [9.8, 9.81, 10]) if (g !== settings.g && start.topic === 'forces' && same(solve(start, sections, g)[index]?.answers.find((a) => a.key === key)?.value)) return { note: `נכון לפי g = ${g}, והמבחן הוגדר עם ${settings.g}`, points: 'teacher' }
  if (start.topic === 'forces') {
    const swapped = solve({ ...start, mu: start.mus }, sections.map((s) => (s.change.kind === 'mu' ? { ...s, change: { ...s.change, mu: s.change.mus } } : s)), settings.g)
    if (same(swapped[index]?.answers.find((a) => a.key === key)?.value)) return { note: 'כנראה השתמש במקדם הסטטי במקום בקינטי', points: 'none' }
  }
  if (start.v0 !== 0 && same(solve({ ...start, v0: 0 }, sections, settings.g)[index]?.answers.find((a) => a.key === key)?.value)) return { note: 'כנראה שכח את המהירות ההתחלתית', points: 'none' }
  if (same(-right.value)) return { note: 'טעות סימן', points: 'none' }
  return null
}

/** הגרסאות עם מספרים אחרים. גרסה 0 היא מה שהמורה הקליד */
export function versionStart(start: Start, n: number): Start {
  if (n === 0) return start
  const step = [1, 1.5, 0.8, 2, 1.2, 2.5][n % 6]!
  const scale = (v: number) => Number((v * step).toFixed(1))
  // מי שיוצא ממנוחה נשאר במנוחה, כדי לא לסתור את הסיפור
  return start.topic === 'motion' ? { ...start, v0: scale(start.v0), a: scale(start.a) } : { ...start, F: scale(start.F) }
}

/** דוגמה מוכנה, כדי לעבור על המסכים בלי להקליד */
export function example(topic: TopicId): Quiz {
  const s = (type: Section['type'], more: Partial<Section>) => ({ ...newSection(type), ...more })
  if (topic === 'motion')
    return {
      start: { ...emptyStart('motion'), story: 'רכב נוסע בכביש ישר.' },
      sections: [
        s('ask', { end: { kind: 'time', value: 5 }, asks: ['v', 'x'], live: true }),
        s('change', { change: { kind: 'brake', a: 1 }, end: { kind: 'stop' }, asks: ['dt', 'x'], recap: true }),
        s('change', { change: { kind: 'accel', a: 5 }, end: { kind: 'time', value: 10 }, asks: ['v'], mode: 'choice', other: true }),
      ],
      settings: newSettings(),
    }
  return {
    start: { ...emptyStart('forces'), x0: 7, story: 'ארגז מונח על משטח אופקי.' },
    sections: [
      s('ask', { end: { kind: 'time', value: 10 }, asks: ['a', 'v', 'x'], live: true }),
      s('change', { change: { kind: 'mu', mu: 0.15, mus: 0.25 }, end: { kind: 'time', value: 5 }, asks: ['a', 'v'], recap: true }),
      s('whatif', { asks: ['massOld'], times: [2] }),
    ],
    settings: newSettings(),
  }
}
