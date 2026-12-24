/*
 * הלוגיקה של ההדגמה: גוף אחד על קו ישר, שרשרת סעיפים, וכל סעיף ממשיך מהמקום שבו הקודם נגמר.
 * זו לא תשתית סופית. היא כאן כדי שהמסכים יציגו מספרים אמיתיים.
 */
import { formatNumber, seconds } from '../../src/questions/engine'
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
  mu: number
}

export type Change =
  | { kind: 'keep' }
  | { kind: 'accel'; a: number }
  | { kind: 'brake'; a: number }
  | { kind: 'steady' }
  | { kind: 'force'; F: number }
  | { kind: 'mu'; mu: number }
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
  /** התאוצה הקודמת, שהייתה שונה מהנוכחית */
  old?: number
}

export interface Answer {
  key: string
  label: string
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

export const emptyStart = (topic: TopicId = 'motion'): Start =>
  topic === 'motion'
    ? { topic, story: '', body: 'רכב', gender: 'm', x0: 0, v0: 0, a: 2, m: 1000, F: 0, mu: 0 }
    : { topic, story: '', body: 'ארגז', gender: 'm', x0: 0, v0: 0, a: 0, m: 10, F: 40, mu: 0.2 }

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
  const friction = s.mu * s.m * g
  if (s.v <= 1e-9 && Math.abs(s.F) <= friction + 1e-9) return 0
  return (s.F - friction) / s.m
}

export function startState(start: Start, g: number): State {
  const s: State = { t: 0, x: start.x0, v: start.v0, a: start.a, m: start.m, F: start.F, mu: start.mu }
  if (start.topic === 'forces') s.a = forceAccel(s, g)
  return s
}

function applyChange(s: State, change: Change, topic: TopicId, g: number): State {
  const next = { ...s }
  if (change.kind === 'accel') next.a = change.a
  if (change.kind === 'brake') next.a = -Math.abs(change.a)
  if (change.kind === 'steady') next.a = 0
  if (change.kind === 'force') next.F = change.F
  if (change.kind === 'mu') next.mu = change.mu
  if (change.kind === 'mass') next.m = change.m
  if (topic === 'forces') next.a = forceAccel(next, g)
  if (next.a !== s.a) next.old = s.a
  return next
}

/** כמה זמן נמשך הקטע, או למה זה לא יכול לקרות */
function duration(s: State, end: End): { dt: number } | { problem: string } {
  const { v, a, t, x } = s
  const stopAt = a < 0 && v > 0 ? v / -a : Infinity
  const stopped = () => `הגוף עוצר אחרי ${f(stopAt)} שניות של הקטע, במטר ${f(x + (v * stopAt) / 2)}. בחרו ״עד שהגוף עוצר״ או מספר קטן יותר.`
  if (end.kind === 'stop') {
    if (v <= 0) return { problem: 'הגוף כבר עומד, ולכן אין מה לעצור.' }
    return a < 0 ? { dt: stopAt } : { problem: 'הגוף לא מאט, ולכן הוא לא יעצור. קודם הוסיפו בלימה או חיכוך.' }
  }
  if (end.kind === 'speed') {
    const dt = a === 0 ? NaN : (end.value - v) / a
    return dt > 0 && end.value >= 0 ? { dt } : { problem: `מהמהירות הנוכחית (${f(v)}) הגוף לא יגיע ל־${f(end.value)}.` }
  }
  if (end.kind === 'time' || end.kind === 'atTime') {
    const dt = end.kind === 'time' ? end.value : end.value - t
    if (!(dt > 0)) return { problem: `הזמן הזה כבר עבר. עכשיו עברו ${f(t)} שניות.` }
    return dt > stopAt + 1e-9 ? { problem: stopped() } : { dt }
  }
  const way = end.kind === 'dist' ? end.value : end.value - x
  if (!(way > 0)) return { problem: `הגוף כבר עבר את המקום הזה. עכשיו הוא במטר ${f(x)}.` }
  if (a === 0) return v > 0 ? { dt: way / v } : { problem: 'הגוף לא זז, ולכן לא יגיע לשם.' }
  const disc = v * v + 2 * a * way
  if (disc < 0) return { problem: stopped() }
  return { dt: (Math.sqrt(disc) - v) / a }
}

const at = (s: State, dt: number) => ({ x: s.x + s.v * dt + (s.a * dt * dt) / 2, v: s.v + s.a * dt })

/** מחשב את כל השרשרת. from מחליף את המצב שבתחילת סעיף, לבדיקת טעות נגררת */
export function solve(start: Start, sections: Section[], g: number): Solved[] {
  let state = startState(start, g)
  return sections.map((section) => {
    const solved = solveOne(state, section, start.topic, g)
    state = solved.after
    return solved
  })
}

export function solveOne(state: State, section: Section, topic: TopicId, g: number): Solved {
  if (section.type === 'whatif') return { before: state, after: state, dt: 0, ...whatIf(state, section, g) }
  const before = applyChange(state, section.type === 'change' ? section.change : { kind: 'keep' }, topic, g)
  const got = duration(before, section.end)
  if ('problem' in got) return { before, after: state, dt: 0, answers: [], problem: got.problem }
  const { dt } = got
  const end = at(before, dt)
  const after: State = { ...before, t: before.t + dt, x: end.x, v: Math.abs(end.v) < 1e-9 ? 0 : end.v }
  if (topic === 'forces' && after.v <= 0) after.a = forceAccel({ ...after, v: 0 }, g)
  const answers: Answer[] = []
  const add = (key: string, label: string, unit: string, value: number) => answers.push({ key, label, unit, value: Number(value.toFixed(4)) })
  let problem: string | null = null
  for (const ask of section.asks) {
    if (ask === 'v') add('v', 'המהירות בסוף', u.v, after.v)
    if (ask === 'x') add('x', 'המקום בסוף', u.x, after.x)
    if (ask === 'dx') add('dx', 'ההעתק בקטע', u.x, after.x - before.x)
    if (ask === 'dt') add('dt', 'כמה זמן זה לקח', u.t, dt)
    if (ask === 't') add('t', 'הזמן מתחילת התנועה', u.t, after.t)
    if (ask === 'a') add('a', 'התאוצה בקטע', u.a, before.a)
    if (ask === 'avg') add('avg', 'המהירות הממוצעת בקטע', u.v, (after.x - before.x) / dt)
    if (ask === 'friction') add('friction', 'כוח החיכוך', u.F, before.mu * before.m * g)
    if (ask === 'xList')
      for (const time of section.times) {
        if (time <= dt + 1e-9) add(`x${time}`, `ההעתק אחרי ${f(time)} שניות`, u.x, at(before, time).x - before.x)
        else problem = `ביקשתם את ההעתק אחרי ${f(time)} שניות, אבל הקטע נמשך רק ${f(dt)} שניות.`
      }
  }
  return { before, after, dt, answers, problem }
}

/** ״מה אם״: שאלה על אפשרות אחרת, בלי לשנות את הסיפור */
function whatIf(s: State, section: Section, g: number): { answers: Answer[]; problem: string | null } {
  const answers: Answer[] = []
  let problem: string | null = null
  // התאוצה הקודמת שהייתה שונה מהנוכחית
  const old = s.old ?? s.a
  for (const ask of section.asks) {
    if (ask === 'massOld') {
      const m = s.F / (old + s.mu * g)
      if (m > 0) answers.push({ key: 'massOld', label: `המסה שתיתן תאוצה ${f(old)}`, unit: u.m, value: Number(m.toFixed(4)) })
      else problem = 'בכוח הזה אין מסה שתיתן את התאוצה הקודמת.'
    }
    if (ask === 'forceOld') answers.push({ key: 'forceOld', label: `הכוח שייתן תאוצה ${f(old)}`, unit: u.F, value: Number((s.m * (old + s.mu * g)).toFixed(4)) })
  }
  return { answers, problem }
}

export function changeName(start: Start, kind: Change['kind']): string {
  if (kind === 'accel') return by(start, 'מאיץ', 'מאיצה', 'מאיצים')
  if (kind === 'brake') return by(start, 'מאט', 'מאטה', 'מאטים')
  if (kind === 'steady') return 'במהירות קבועה'
  return { keep: 'בלי שינוי', force: 'הכוח משתנה', mu: 'החיכוך משתנה', mass: 'המסה משתנה' }[kind]
}

export function changeText(start: Start, change: Change): string {
  const begins = `ה${start.body} ${by(start, 'מתחיל', 'מתחילה', 'מתחילים')}`
  if (change.kind === 'accel') return `${begins} להאיץ ב־${f(change.a)} מטר לשנייה בריבוע`
  if (change.kind === 'brake') return `${begins} להאט ב־${f(change.a)} מטר לשנייה בריבוע`
  if (change.kind === 'steady') return `ה${start.body} ${by(start, 'עובר', 'עוברת', 'עוברים')} למהירות קבועה`
  if (change.kind === 'force') return `הכוח משתנה ל־${f(change.F)} ניוטון`
  if (change.kind === 'mu') return `מקדם החיכוך משתנה ל־${f(change.mu)}`
  if (change.kind === 'mass') return `המסה משתנה ל־${f(change.m)} ק״ג`
  return ''
}
export function endText(start: Start, end: End): string {
  const reaches = `${by(start, 'שהוא מגיע', 'שהיא מגיעה', 'שהם מגיעים')}`
  if (end.kind === 'stop') return `עד ${by(start, 'שהוא עוצר', 'שהיא עוצרת', 'שהם עוצרים')}`
  if (end.kind === 'time') return `במשך ${seconds(end.value)}`
  if (end.kind === 'atTime') return `עד השנייה ה־${f(end.value)} מתחילת התנועה`
  if (end.kind === 'dist') return `לאורך ${f(end.value)} מטר`
  if (end.kind === 'atPos') return `עד ${reaches} למטר ${f(end.value)}`
  return `עד שהמהירות היא ${f(end.value)} מטר לשנייה`
}

/** מה שהתלמיד קורא בסעיף, נכתב לבד ממה שהמורה בחר */
export function questionText(start: Start, section: Section, solved: Solved): string {
  if (section.type === 'whatif') {
    if (section.asks.includes('words')) return section.words.text || 'שאלה במילים'
    const old = f(solved.before.old ?? solved.before.a)
    return section.asks.includes('massOld')
      ? `איזו מסה צריכה להיות ל${start.body} כדי שהתאוצה תחזור להיות ${old} מטר לשנייה בריבוע?`
      : `איזה כוח צריך להפעיל כדי שהתאוצה תחזור להיות ${old} מטר לשנייה בריבוע?`
  }
  const lead =
    section.type === 'change' && section.change.kind !== 'keep'
      ? `עכשיו ${changeText(start, section.change)}, ${endText(start, section.end)}.`
      : `ה${start.body} ${by(start, 'ממשיך', 'ממשיכה', 'ממשיכים')} ${endText(start, section.end)}.`
  const asked = solved.answers.map((a) => a.label)
  return `${lead} ${asked.length ? `מצאו: ${asked.join(', ')}.` : ''}${section.asks.includes('words') ? ` ${section.words.text}` : ''}`
}

export function givens(start: Start, g: number): string[] {
  const list = [
    `ה${start.body} ${by(start, 'מתחיל', 'מתחילה', 'מתחילים')} במטר ${f(start.x0)}`,
    start.v0 ? `מהירות התחלתית ${f(start.v0)} מטר לשנייה` : `${by(start, 'יוצא', 'יוצאת', 'יוצאים')} ממנוחה`,
  ]
  if (start.topic === 'motion') list.push(`תאוצה ${f(start.a)} מטר לשנייה בריבוע`)
  else list.push(`מסה ${f(start.m)} ק״ג`, `כוח אופקי ${f(start.F)} ניוטון`, `מקדם חיכוך ${f(start.mu)}`, `g = ${g}`)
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
    const s = solveOne(state, sections[i]!, start.topic, settings.g)
    state = { ...s.after }
    for (const k of ['v', 'x'] as const) {
      const mine = given[`${i}:${k}`]
      if (mine !== undefined && !isNear(mine, s.after[k], settings.tolerance)) {
        state[k] = mine
        changed = true
      }
    }
  }
  if (changed && same(solveOne(state, sections[index]!, start.topic, settings.g).answers.find((a) => a.key === key)?.value)) return { note: 'טעות נגררת: חישוב נכון מתשובה קודמת שגויה', points: 'carried' }
  for (const g of [9.8, 9.81, 10]) if (g !== settings.g && start.topic === 'forces' && same(solve(start, sections, g)[index]?.answers.find((a) => a.key === key)?.value)) return { note: `נכון לפי g = ${g}, והמבחן הוגדר עם ${settings.g}`, points: 'teacher' }
  if (start.v0 !== 0 && same(solve({ ...start, v0: 0 }, sections, settings.g)[index]?.answers.find((a) => a.key === key)?.value)) return { note: 'כנראה שכח את מהירות ההתחלה', points: 'none' }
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
      start: { ...emptyStart('motion'), story: 'רכב יוצא ממנוחה ונוסע בכביש ישר.' },
      sections: [
        s('ask', { end: { kind: 'time', value: 5 }, asks: ['v', 'x'] }),
        s('change', { change: { kind: 'brake', a: 1 }, end: { kind: 'stop' }, asks: ['dt', 'x'], recap: true }),
        s('change', { change: { kind: 'accel', a: 5 }, end: { kind: 'time', value: 10 }, asks: ['v'], mode: 'choice', other: true }),
      ],
      settings: newSettings(),
    }
  return {
    start: { ...emptyStart('forces'), x0: 7, story: 'דוחפים ארגז על רצפה אופקית בכוח קבוע.' },
    sections: [
      s('ask', { end: { kind: 'time', value: 10 }, asks: ['a', 'v', 'x'] }),
      s('change', { change: { kind: 'mu', mu: 0.15 }, end: { kind: 'time', value: 5 }, asks: ['a', 'v'], recap: true }),
      s('whatif', { asks: ['massOld'], times: [2] }),
    ],
    settings: newSettings(),
  }
}
