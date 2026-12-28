import { G_OPTIONS } from '../../physics/dynamics'
import { showAnswer } from '../../questions/engine'
import { wrongAnswers } from '../choices'
import { solve, usesG, type Given } from './engine'
import { q, sectionName } from './say'
import type { Answer, Start, State, Step } from './types'

/*
 * למה התשובה יצאה אחרת. המורה מקבל הסבר על התלמיד, והתלמיד מקבל רמז בלי התשובה.
 */

export type Kind = 'right' | 'round' | 'carried' | 'otherG' | 'near' | 'sign' | 'slip' | 'unknown'
export interface Found {
  kind: Kind
  /** למורה */
  teacher: string
  /** לתלמיד, כשעוד אסור לגלות את התשובה */
  student: string
}

/** קרוב עד כדי חלק מהערך, או שנראה אותו מספר אחרי עיגול. בזוויות 359° קרוב ל־1° */
export function close(value: number, expected: number, part: number, unit = '') {
  const gap = Math.abs(value - expected)
  const off = unit === '°' ? Math.min(gap % 360, 360 - (gap % 360)) : gap
  return off <= Math.max(Math.abs(expected) * part, 1e-9) || showAnswer(value) === showAnswer(expected)
}

const step = (value: number, digits: number) => Number(value.toFixed(digits))
/** האם value הוא expected שעוגל לפחות ספרות: ‎0.008 → 0.01, ‏12.6 → 13 */
export const rounded = (value: number, expected: number) =>
  expected !== 0 && value !== 0 && [2, 1, 0].some((digits) => value === step(expected, digits) && (digits === 2 || Math.abs(expected) >= (digits === 1 ? 1 : 10)))

const FACTORS: [number, string][] = [
  [3.6, 'במעבר בין m/s ל־km/h'],
  [1000, 'פי 1000, למשל בין קילומטר למטר או בין גרם לקילוגרם'],
  [100, 'פי 100, למשל בין סנטימטר למטר'],
  [60, 'פי 60, למשל בין דקות לשניות'],
]
/** טעויות שרואים מהמספר לבדו: סימן ויחידות */
export function plainSlip(value: number, expected: number, unit: string): Found | null {
  const is = (other: number) => Math.abs(other - expected) > 1e-9 && close(value, other, 0.005)
  if (is(-expected)) return { kind: 'slip', teacher: 'המספר נכון, והסימן הפוך.', student: 'הגודל נכון, אבל הסימן הפוך. בדקו מה הכיוון החיובי.' }
  if (unit)
    for (const [k, where] of FACTORS) if (is(expected * k) || is(expected / k)) return { kind: 'slip', teacher: `טעות ביחידות: ${where}.`, student: `נראה שהטעות ביחידות: ${where}.` }
  return null
}

interface Slip {
  teacher: string
  student: string
  change?: (s: State) => void
  start?: (start: Start) => Start
}
const has = (s: State, key: string) => Math.abs(s[key] ?? 0) > 1e-9
const missing = (what: string, change: Slip['change']): Slip => ({ teacher: `כנראה נשכח: ${what}.`, student: `נראה ש${what} לא נכנס לחישוב שלכם.`, change })

/** הטעויות המוכרות שאפשר לעשות במצב הזה */
function slipsOf(s: State, start: Start): Slip[] {
  const found: Slip[] = []
  const zero = (keys: string[]) => (x: State) => keys.forEach((key) => key in x && (x[key] = 0))
  const speeds = ['v', 'v1', 'v2'].filter((key) => has(s, key))
  if (speeds.length) found.push({ ...missing('המהירות שבתחילת הקטע', zero(speeds)), teacher: 'כנראה זה חושב כאילו הקטע מתחיל ממנוחה.', student: 'נראה שחישבתם כאילו הקטע מתחיל ממנוחה. בדקו מה המהירות בתחילת הקטע.' })
  const places = ['x', 'y', 'x1', 'x2'].filter((key) => has(s, key))
  if (places.length) found.push(missing('המיקום שבתחילת הקטע', zero(places)))
  for (const [mus, mu] of [['mus', 'mu'], ['mus0', 'mu0']] as const)
    if (has(s, mus) || has(s, mu)) {
      if (s[mus] !== s[mu]) {
        found.push({ teacher: 'כנראה מקדם החיכוך הסטטי הוצב במקום הקינטי.', student: 'בדקו באיזה מקדם חיכוך השתמשתם. כשהגוף זז החיכוך קינטי.', change: (x) => void (x[mu] = x[mus]!) })
        found.push({ teacher: 'כנראה מקדם החיכוך הקינטי הוצב במקום הסטטי.', student: 'בדקו באיזה מקדם חיכוך השתמשתם. כשהגוף במנוחה החיכוך סטטי.', change: (x) => void (x[mus] = x[mu]!) })
      }
      found.push(missing('כוח החיכוך', zero([mus, mu])))
    }
  for (const [key, what] of [['F', 'הכוח המופעל'], ['B', 'הכוח הנגדי'], ['m1', 'המסה של אחד הגופים'], ['m2', 'המסה של אחד הגופים'], ['a', 'התאוצה']] as const) if (has(s, key)) found.push(missing(what, (x) => void (x[key] = 0)))
  const swap = 'כנראה החליף בין sin ל־cos.'
  const turned = 'נראה שהחלפתם בין sin ל־cos. ציירו את הזווית ובדקו איזה רכיב מולה.'
  const angles = ['angle', 'd1', 'd2', 'd3', 'd4']
  const used = angles.filter((key) => (key === 'angle' ? has(s, key) : has(s, `r${key[1]}`)))
  if (used.length) {
    found.push({ teacher: swap, student: turned, change: (x) => used.forEach((key) => key in x && (x[key] = 90 - x[key]!)) })
    found.push({ teacher: 'כנראה לא התחשב בזווית.', student: 'נראה שהזווית לא נכנסה לחישוב שלכם.', change: zero(used) })
  }
  if (start.values.angle) found.push({ teacher: swap, student: turned, start: (from) => ({ ...from, values: { ...from.values, angle: 90 - from.values.angle! } }) })
  return found
}

interface Place {
  start: Start
  steps: Step[]
  /** באיזה סעיף, מ־0 */
  index: number
  g: number
}

const valueIn = ({ start, steps, index, g }: Place, key: string, options: Parameters<typeof solve>[3] = {}) => {
  const solved = solve(start, steps.slice(0, index + 1), g, options)[index]
  const value = solved?.answers.find((a) => a.key === key)?.value
  return value === undefined || !Number.isFinite(value) ? null : value
}

/** מה היה יוצא מכל טעות מוכרת */
function slipValues(place: Place, answer: Answer): { value: number; slip: Slip }[] {
  const { start, steps, index, g } = place
  const now = solve(start, steps.slice(0, index + 1), g)[index]
  if (!now || now.problem) return []
  const all = slipsOf(now.before, start).flatMap((slip) => {
    const value = valueIn({ ...place, start: slip.start?.(start) ?? start }, answer.key, slip.change && { slip: (s, i) => i === index && slip.change!(s) })
    return value === null ? [] : [{ value, slip }]
  })
  const { before, after, dt } = now.past ?? now
  const place0 = before.x ?? before.y
  if (/^(dx|dy)(@|$)/.test(answer.key) && place0) all.push({ value: answer.value + place0, slip: { teacher: 'זה המיקום, ולא ההעתק.', student: 'כתבתם מיקום, ושאלו על ההעתק.' } })
  if (/^(x|y)(@|$)/.test(answer.key) && place0) all.push({ value: answer.value - place0, slip: { teacher: 'זה ההעתק, ולא המיקום.', student: 'כתבתם את ההעתק, ושאלו על המיקום.' } })
  if (/^(x|y|dx|dy)$/.test(answer.key) && before.a) all.push({ value: answer.value + (before.a * dt * dt) / 2, slip: { teacher: 'כנראה נשכח ה־½ בנוסחת המיקום.', student: 'בדקו את הנוסחה: בביטוי של התאוצה חלק אחד חסר.' } })
  if (answer.key === 'dt' && before.t) all.push({ value: after.t!, slip: { teacher: 'זה הזמן מתחילת התנועה, ולא משך הקטע.', student: 'כתבתם את הזמן מתחילת התנועה, ושאלו כמה זמן נמשך הקטע.' } })
  if (answer.key === 't' && before.t) all.push({ value: dt, slip: { teacher: 'זה משך הקטע, ולא הזמן מתחילת התנועה.', student: 'כתבתם כמה זמן נמשך הקטע, ושאלו על הזמן מתחילת התנועה.' } })
  return all.filter((x) => !close(x.value, answer.value, 0.005, answer.unit))
}

/**
 * טעות נגררת: מחשבים שוב מהמספרים שהתלמיד עצמו כתב.
 * מנסים קודם רק סעיפים קודמים, ואחר כך גם תשובות אחרות באותו סעיף, יחד וכל אחת לחוד.
 */
function followed(place: Place, answer: Answer, mine: number, given: Given): { from: string[]; wrong: boolean } | null {
  const { start, steps, index, g } = place
  const own = `${index}:${answer.key}`
  const right = new Map<string, Answer>(solve(start, steps.slice(0, index + 1), g).flatMap((s, i) => s.answers.map((a) => [`${i}:${a.key}`, a] as const)))
  const known = Object.entries(given).filter(([id, value]) => {
    const real = right.get(id)
    return id !== own && real && !real.words && !real.marks && real.value !== value
  })
  const at = (id: string) => Number(id.split(':')[0])
  const earlier = known.filter(([id]) => at(id) < index)
  const here = known.filter(([id]) => at(id) === index)
  const tries = [earlier, [...earlier, ...here], ...here.map((one) => [...earlier, one]), ...earlier.map((one) => [one])]
  for (const list of tries) {
    if (!list.length) continue
    const value = valueIn(place, answer.key, { given: Object.fromEntries(list) })
    // אם התוצאה לא השתנתה, המספרים שלו לא קשורים לכאן
    if (value === null || Math.abs(value - answer.value) <= 1e-9 || !close(mine, value, 0.01, answer.unit)) continue
    const off = list.filter(([id, v]) => !close(v, right.get(id)!.value, 0.01, right.get(id)!.unit) && !rounded(v, right.get(id)!.value))
    return { from: [...new Set((off.length ? off : list).map(([id]) => sectionName(at(id))))], wrong: off.length > 0 }
  }
  return null
}

const join = (list: string[]) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} ו${list.at(-1)}` : list[0])
export const RIGHT: Found = { kind: 'right', teacher: 'נכון', student: 'נכון' }
export const ROUND: Found = { kind: 'round', teacher: 'נכון, עם עיגול.', student: 'נכון, עם עיגול.' }
export const UNKNOWN: Found = { kind: 'unknown', teacher: 'לא זוהה איך זה יצא.', student: 'התשובה לא נכונה. עברו שוב על הנתונים ועל שלבי החישוב.' }
export const otherGravity = (own: number, g: number): Found => ({ kind: 'otherG', teacher: `נכון לפי g = ${own}, והחישוב כאן הוא עם g = ${g}. אתם מחליטים אם לתת ניקוד.`, student: `חישבתם עם g = ${own}, וכאן מחשבים עם g = ${g}.` })
export const nearly = (mine: number, expected: number): Found => {
  const off = Math.max(0.1, Number((Math.abs((mine - expected) / expected) * 100).toFixed(1)))
  return { kind: 'near', teacher: `קרוב: סטייה של ${off}%, יותר ממה שהגדרתם. אולי עיגול באמצע החישוב.`, student: 'קרובים מאוד. אולי עיגלתם באמצע החישוב. נסו לעגל רק בסוף.' }
}

/** given: התשובות של התלמיד בכל השאלה, לפי ״סעיף:גודל״. tolerance: הסטייה המותרת, כחלק */
export function diagnose(place: Place, answer: Answer, mine: number, given: Given, tolerance: number): Found {
  const { value, unit } = answer
  if (answer.words) return mine === value ? RIGHT : { kind: 'unknown', teacher: 'תשובה לא נכונה.', student: 'זו לא התשובה הנכונה. קראו שוב את השאלה.' }
  if (answer.marks) {
    if (mine === value) return RIGHT
    const names = (bits: number) => answer.marks!.filter((_, i) => Math.floor(bits / 2 ** i) % 2)
    const [chosen, right] = [names(mine), names(value)]
    const extra = chosen.filter((x) => !right.includes(x))
    const lost = right.filter((x) => !chosen.includes(x))
    return {
      kind: 'slip',
      teacher: [extra.length && `סימן מה שלא פועל: ${extra.join(', ')}.`, lost.length && `לא סימן: ${lost.join(', ')}.`].filter(Boolean).join(' '),
      student: extra.length && lost.length ? 'סימנתם משהו שלא פועל, וגם חסר סימון.' : extra.length ? 'סימנתם משהו שלא פועל.' : 'חסר לפחות סימון אחד.',
    }
  }
  if (close(mine, value, Math.min(0.01, tolerance), unit)) return RIGHT
  // לפני הסטייה המותרת, כי בין 9.81 ל־10 יש פחות משני אחוזים
  const gravity = usesG(place.start) ? G_OPTIONS.find((g) => {
    const other = g === place.g ? null : valueIn({ ...place, g }, answer.key)
    return other !== null && Math.abs(other - value) > Math.abs(value) * 1e-6 && close(mine, other, 0.0005, unit)
  }) : undefined
  if (gravity) return otherGravity(gravity, place.g)
  if (rounded(mine, value) || close(mine, value, tolerance, unit)) return ROUND
  const from = followed(place, answer, mine, given)
  if (from && !from.wrong) return { ...ROUND, teacher: `נכון. ההפרש בא מעיגול ב${join(from.from)}.` }
  if (from) return { kind: 'carried', teacher: `טעות נגררת: החישוב נכון, לפי התשובה ב${join(from.from)}.`, student: `הדרך כאן נכונה, אבל המספר שלקחתם מ${join(from.from)} לא נכון.` }
  const slip = slipValues(place, answer).find((x) => close(mine, x.value, 0.01, unit))?.slip
  if (slip) return { kind: 'slip', teacher: slip.teacher, student: slip.student }
  const plain = plainSlip(mine, value, unit)
  if (plain) return plain
  if (close(mine, value, 0.05, unit)) return nearly(mine, value)
  return { ...UNKNOWN, teacher: `לא זוהה איך יצא ${q(mine, unit)}.` }
}

/** תשובות שגויות לבחירה: קודם מה שיוצא מטעויות מוכרות, ואחריהן מספרים קרובים */
export function wrongOptions(place: Place, answer: Answer, seed: number): number[] {
  const known = slipValues(place, answer).map((x) => x.value)
  const { value, unit } = answer
  const angle = unit === '°'
  const fits = (n: number) => (angle ? n >= 0 && n < 360 : value < 0 || n >= 0 || /^(v|x|y|a|dx|dy)/.test(answer.key))
  return wrongAnswers(value, Object.values(place.start.values).filter((n) => n > 0), seed, known.filter(fits)).filter(fits)
}
