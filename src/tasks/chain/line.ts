import type { Step as Line } from '../../questions/types'
import { by, f, line, n, q, the } from './say'
import { did } from './when'
import type { AskDef, ChangeDef, EndDef, Event, Field, Moment, Name, State } from './types'

/*
 * מה שמשותף לכל תנועה בתאוצה קבועה לאורך ציר אחד: מתי קטע נגמר, מה שואלים, ומתי הגוף נעצר.
 */

const EPS = 1e-9
export const still = (v: number) => Math.abs(v) <= EPS

/** הזמן החיובי הקטן ביותר שבו x0 + v·t + a·t²/2 = 0, או null */
export function firstRoot(x0: number, v: number, a: number): number | null {
  const roots: number[] = []
  if (still(a)) {
    if (!still(v)) roots.push(-x0 / v)
  } else {
    const disc = v * v - 2 * a * x0
    if (disc >= -1e-9) {
      const r = Math.sqrt(Math.max(0, disc))
      roots.push((-v - r) / a, (-v + r) / a)
    }
  }
  const found = roots.filter((t) => t > EPS).sort((p, n) => p - n)[0]
  return found ?? null
}

export const field = (key: string, name: string, unit: string, start: number, more: Partial<Field> = {}): Field => ({ key, name, unit, start, gender: 'f', ...more })

/** שלבים שמוצגים רק בפתרון המפורט */
export const extra = (lines: Line[]): Line[] => lines.map((l) => ({ ...l, extra: true }))

/** פתרון המשוואה A·t² + B·t + C = 0, בנוסחת השורשים, עד לזמן שחיפשנו */
export function quadratic(A: number, B: number, C: number, t: number): Line[] {
  if (still(A)) return still(B) ? [] : extra([line('מבודדים את הזמן:', 't', `−C / B`, `${f(-C)} / ${n(B)}`, t, 's')])
  const D = B * B - 4 * A * C
  if (D < -EPS) return []
  const root = Math.max(0, D)
  const sign = Math.abs((-B + Math.sqrt(root)) / (2 * A) - t) < Math.abs((-B - Math.sqrt(root)) / (2 * A) - t) ? '+' : '−'
  return extra([
    { text: 'מסדרים את המשוואה לצורה A · t² + B · t + C = 0, וקוראים ממנה:', math: `A = ${f(A)}` },
    { text: '', math: `B = ${f(B)}` },
    { text: '', math: `C = ${f(C)}` },
    line('מחשבים את מה שבתוך השורש:', 'D', 'B² − 4 · A · C', `${n(B)}² − 4 · ${n(A)} · ${n(C)}`, D, ''),
    line('מציבים בנוסחת השורשים:', 't', `(−B ${sign} √D) / (2 · A)`, `(${f(-B)} ${sign} √${n(root)}) / (2 · ${n(A)})`, t, 's'),
  ])
}

/** הציר: אילו מפתחות במצב הם המיקום, המהירות והתאוצה שלו, ועל איזה גוף מדובר */
export interface Axis {
  x: string
  v: string
  a: string
  who?: number
}

const stopTime = (s: State, { v, a }: Axis) => (s[a]! * s[v]! < -EPS ? -s[v]! / s[a]! : Infinity)

/** גוף שמאט נעצר. אחרי זה הקטע לא נמשך */
export function stopEvent(s: State, axis: Axis, names: Name[]): Event | null {
  const dt = s.turn ? Infinity : stopTime(s, axis)
  const name = names[axis.who ?? 0]!
  if (dt === Infinity) return null
  return {
    dt,
    say: `${the(name)} ${by(name, 'נעצר', 'נעצרת', 'נעצרים')} לאחר ${q(dt, 's')} מתחילת הקטע, במיקום x = ${q(s[axis.x]! + (s[axis.v]! * dt) / 2, 'm')}. בחרו ״בעצירה״ או מספר קטן יותר.`,
  }
}

export const timeEnds: EndDef[] = [
  { id: 'time', name: 'לאחר משך זמן', group: 'לפי זמן', unit: 's', start: 5, dt: (_, value) => (value > 0 ? value : 'משך הזמן צריך להיות גדול מאפס.'), text: (_, value) => `במשך ${q(value, 's')}` },
  {
    id: 'atTime',
    name: 'בזמן מסוים מתחילת התנועה',
    group: 'לפי זמן',
    unit: 's',
    start: 10,
    dt: (s, value) => (value - s.t! > EPS ? value - s.t! : `הזמן הזה כבר עבר. מתחילת התנועה חלפו ${q(s.t!, 's')}.`),
    text: (_, value) => `עד לרגע t = ${q(value, 's')}`,
    how: (s, value, dt) => [line('משך הקטע:', 't', `${n(value)} − ${n(s.t!)}`, '', dt, 's')],
  },
]

/** כמה זמן עד שהמהירות מגיעה לערך */
function untilSpeed(s: State, { v, a }: Axis, value: number) {
  const dt = still(s[a]!) ? NaN : (value - s[v]!) / s[a]!
  return dt > EPS ? dt : `מהמהירות הנוכחית, ${q(s[v]!, 'm/s')}, הגוף לא יגיע למהירות של ${q(value, 'm/s')}.`
}

export function lineEnds(axis: Axis, options: { place?: string } = {}): EndDef[] {
  const { x, v, a, who = 0 } = axis
  const place = options.place ?? 'x'
  /** הזמן מתוך ההעתק */
  const fromWay = (s: State, _: number, dt: number) => {
    const [v0, acc] = [s[v]!, s[a]!]
    const way = v0 * dt + (acc * dt * dt) / 2
    const [from, to] = [s[x]!, s[x]! + way]
    const moved = extra([line('ההעתק הוא המקום בסוף פחות המקום בתחילת הקטע:', 'Δx', 'x − x₀', `${n(to)} − ${n(from)}`, way, 'm')])
    if (still(acc)) return [...moved, line('במהירות קבועה, הזמן הוא:', 't', 'Δx / v', `${n(way)} / ${n(v0)}`, dt, 's')]
    const root = acc * dt + v0 < 0 ? '−' : '+'
    return [...moved, { text: `ההעתק הוא ${q(way, 'm')}, ובתאוצה קבועה:`, math: 'Δx = v₀ · t + (a · t²) / 2' }, line('פותרים ומוצאים את הזמן:', 't', `(−v₀ ${root} √(v₀² + 2 · a · Δx)) / a`, `(${f(-v0)} ${root} √(${n(v0)}² + 2 · ${n(acc)} · ${n(way)})) / ${n(acc)}`, dt, 's')]
  }
  const fromSpeed = (s: State, value: number, dt: number) => [line('הזמן מתוך השינוי במהירות:', 't', '(v − v₀) / a', `(${n(value)} − ${n(s[v]!)}) / ${n(s[a]!)}`, dt, 's')]
  const reach = (s: State, way: number) => {
    if (still(way)) return `הגוף כבר נמצא ב־${place} = ${q(s[x]!, 'm')}.`
    if (still(s[v]!) && still(s[a]!)) return 'הגוף נמצא במנוחה, ולכן לא יגיע לשם.'
    return firstRoot(-way, s[v]!, s[a]!) ?? `הגוף לא מגיע לשם. הוא נמצא ב־${place} = ${q(s[x]!, 'm')}, והמהירות שלו היא ${q(s[v]!, 'm/s')}.`
  }
  return [
    ...timeEnds,
    {
      id: 'dist',
      name: 'לאחר מרחק מסוים',
      group: 'לפי מיקום',
      unit: 'm',
      start: 30,
      dt: (s, value) => (value > 0 ? reach(s, value * (s[v]! < -EPS || (still(s[v]!) && s[a]! < 0) ? -1 : 1)) : 'המרחק צריך להיות גדול מאפס.'),
      text: (_, value) => `לאורך דרך של ${q(value, 'm')}`,
      when: (names, value) => `${did(names, who, 'עבר', 'עברה', 'עברו')} דרך של ${q(value, 'm')}`,
      how: fromWay,
    },
    {
      id: 'atPos',
      name: 'בהגעה למיקום מסוים',
      group: 'לפי מיקום',
      unit: 'm',
      start: 50,
      dt: (s, value) => reach(s, value - s[x]!),
      text: (names, value) => `עד ${names.length > 1 ? `ש${the(names[who]!)} ${by(names[who]!, 'מגיע', 'מגיעה', 'מגיעים')}` : by(names[who]!, 'שהוא מגיע', 'שהיא מגיעה', 'שהם מגיעים')} למיקום ${place} = ${q(value, 'm')}`,
      when: (names, value) => `${did(names, who, 'הגיע', 'הגיעה', 'הגיעו')} למיקום ${place} = ${q(value, 'm')}`,
      how: fromWay,
    },
    { id: 'speed', name: 'בהגעה למהירות מסוימת', group: 'לפי מהירות', unit: 'm/s', start: 20, dt: (s, value) => untilSpeed(s, axis, value), text: (_, value) => `עד למהירות של ${q(value, 'm/s')}`, when: (names, value) => `${did(names, who, 'הגיע', 'הגיעה', 'הגיעו')} למהירות של ${q(value, 'm/s')}`, how: fromSpeed },
    {
      id: 'stop',
      name: 'בעצירה',
      group: 'לפי מהירות',
      dt: (s) => (still(s[v]!) ? 'הגוף כבר נמצא במנוחה.' : stopTime(s, axis) === Infinity ? 'הגוף לא מאט, ולכן לא ייעצר.' : stopTime(s, axis)),
      text: () => 'עד לעצירה',
      when: () => 'העצירה',
      how: (s, _, dt) => fromSpeed(s, 0, dt),
    },
  ]
}

const TIME = 'זמן'
const PLACE = 'מיקום והעתק'
const SPEED = 'מהירות'

export const timeAsks: AskDef[] = [
  {
    id: 'dt',
    group: TIME,
    name: 'משך הקטע',
    gender: 'm',
    label: () => 'משך הקטע',
    ask: () => 'כמה זמן נמשך קטע זה?',
    unit: 's',
    value: (m) => m.dt,
    how: () => [],
    timed: true,
  },
  {
    id: 't',
    group: TIME,
    name: 'הזמן מתחילת התנועה',
    gender: 'm',
    label: () => 'הזמן מתחילת התנועה עד סוף הקטע',
    ask: () => 'כמה זמן חלף מתחילת התנועה עד סוף הקטע?',
    unit: 's',
    value: (m) => m.after.t!,
    how: (m) => [line('מוסיפים את הזמן שעבר לפני הקטע:', 't', `${n(m.before.t!)} + ${n(m.dt)}`, '', m.after.t!, 's')],
    timed: true,
    sets: (after, value) => void (after.t = value),
  },
]

/** more: גם מיקום, דרך ומהירות ממוצעת מתחילת התנועה */
export function lineAsks(axis: Axis, options: { of?: string; prefix?: string; full?: boolean } = {}): AskDef[] {
  const { x, v, a, who = 0 } = axis
  const { prefix = '', full = true } = options
  const of = (m: Moment) => options.of ?? the(m.names[who]!)
  const add = options.of ? ` של ${options.of}` : ''
  const way = (m: Moment) => {
    const [v0, acc, dx] = [m.before[v]!, m.before[a]!, m.after[x]! - m.before[x]!]
    return still(acc)
      ? line('ההעתק במהירות קבועה:', 'Δx', 'v · t', `${n(v0)} · ${n(m.dt)}`, dx, 'm')
      : line('ההעתק בתאוצה קבועה:', 'Δx', 'v₀ · t + (a · t²) / 2', `${n(v0)} · ${n(m.dt)} + (${n(acc)} · ${n(m.dt)}²) / 2`, dx, 'm')
  }
  const asks: AskDef[] = [
    {
      id: `${prefix}x`,
      group: PLACE,
      name: `מיקום בסוף${add}`,
      gender: 'm',
      label: () => `המיקום בסוף הקטע${add}`,
      ask: (m) => `מהו מיקום ${of(m)} בסוף הקטע?`,
      unit: 'm',
      value: (m) => m.after[x]!,
      how: (m) => [way(m), line('מוסיפים את ההעתק למיקום בתחילת הקטע:', 'x', 'x₀ + Δx', `${n(m.before[x]!)} + ${n(m.after[x]! - m.before[x]!)}`, m.after[x]!, 'm')],
      timed: true,
      sets: (after, value) => void (after[x] = value),
    },
    {
      id: `${prefix}dx`,
      group: PLACE,
      name: `העתק${add}`,
      gender: 'm',
      label: () => `ההעתק בקטע${add}`,
      ask: (m) => `מהו העתק ${of(m)} בקטע זה?`,
      unit: 'm',
      value: (m) => m.after[x]! - m.before[x]!,
      how: (m) => [way(m)],
      timed: true,
      sets: (after, value, before) => void (after[x] = before[x]! + value),
    },
    {
      id: `${prefix}v`,
      group: SPEED,
      name: `מהירות בסוף${add}`,
      gender: 'f',
      label: () => `המהירות בסוף הקטע${add}`,
      ask: (m) => `מהי מהירות ${of(m)} בסוף הקטע?`,
      unit: 'm/s',
      value: (m) => m.after[v]!,
      how: (m) => [line('המהירות בסוף הקטע:', 'v', 'v₀ + a · t', `${n(m.before[v]!)} + ${n(m.before[a]!)} · ${n(m.dt)}`, m.after[v]!, 'm/s')],
      timed: true,
      sets: (after, value) => void (after[v] = value),
    },
    {
      id: `${prefix}a`,
      group: 'תאוצה',
      name: `תאוצה${add}`,
      gender: 'f',
      label: () => `התאוצה בקטע${add}`,
      ask: (m) => `מהי תאוצת ${of(m)} בקטע זה?`,
      unit: 'm/s²',
      value: (m) => m.before[a]!,
      how: () => [],
    },
  ]
  if (!full) return asks
  return [
    ...asks,
    {
      id: `${prefix}avg`,
      group: SPEED,
      name: 'מהירות ממוצעת בקטע',
      gender: 'f',
      label: () => 'המהירות הממוצעת בקטע',
      ask: (m) => `מהי המהירות הממוצעת של ${of(m)} בקטע זה?`,
      unit: 'm/s',
      value: (m) => (m.after[x]! - m.before[x]!) / m.dt,
      how: (m) => [way(m), line('המהירות הממוצעת היא ההעתק חלקי הזמן:', 'v̄', 'Δx / t', `${n(m.after[x]! - m.before[x]!)} / ${n(m.dt)}`, (m.after[x]! - m.before[x]!) / m.dt, 'm/s')],
      timed: true,
    },
  ]
}

/** דרך ומהירות ממוצעת מתחילת התנועה. s ו־x1 נשמרים במצב */
export const wholeAsks = (who = 0): AskDef[] => [
  { id: 'path', group: PLACE, name: 'הדרך מתחילת התנועה', gender: 'f', label: () => 'הדרך מתחילת התנועה עד סוף הקטע', ask: (m) => `איזו דרך ${by(m.names[who]!, 'עבר', 'עברה', 'עברו')} ${the(m.names[who]!)} מתחילת התנועה עד סוף הקטע?`, unit: 'm', value: (m) => m.after.path!, how: (m) => [line('מחברים את הדרך של כל הקטעים:', 's', `${n(m.before.path!)} + ${n(m.after.path! - m.before.path!)}`, '', m.after.path!, 'm')], timed: true, sets: (after, value) => void (after.path = value) },
  { id: 'dxAll', group: PLACE, name: 'העתק מתחילת התנועה', gender: 'm', label: () => 'ההעתק מתחילת התנועה עד סוף הקטע', ask: (m) => `מהו העתק ${the(m.names[who]!)} מתחילת התנועה עד סוף הקטע?`, unit: 'm', value: (m) => m.after.x! - m.after.from!, how: (m) => [line('המיקום בסוף פחות המיקום בהתחלה:', 'Δx', 'x − x₀', `${n(m.after.x!)} − ${n(m.after.from!)}`, m.after.x! - m.after.from!, 'm')], timed: true },
  { id: 'avgAll', group: SPEED, name: 'מהירות ממוצעת מתחילת התנועה', gender: 'f', label: () => 'המהירות הממוצעת מתחילת התנועה עד סוף הקטע', ask: (m) => `מהי המהירות הממוצעת של ${the(m.names[who]!)} מתחילת התנועה עד סוף הקטע?`, unit: 'm/s', value: (m) => (m.after.x! - m.after.from!) / m.after.t!, how: (m) => [line('כל ההעתק חלקי כל הזמן:', 'v̄', 'Δx / t', `${n(m.after.x! - m.after.from!)} / ${n(m.after.t!)}`, (m.after.x! - m.after.from!) / m.after.t!, 'm/s')], timed: true },
]

/** ״מאיץ״, ״מאט״ ו״ממשיך במהירות קבועה״ לגוף אחד */
export function speedChanges(axis: Axis, options: { prefix?: string } = {}): ChangeDef[] {
  const { v, a, who = 0 } = axis
  const { prefix = '' } = options
  const named = (names: Name[], text: string) => (prefix ? `${the(names[who]!)} ${text}` : text)
  const begins = (names: Name[]) => `${the(names[who]!)} ${by(names[who]!, 'מתחיל', 'מתחילה', 'מתחילים')}`
  const way = (s: State) => (s[v]! < -EPS ? -1 : 1)
  const list: ChangeDef[] = [
    {
      id: `${prefix}accel`,
      name: (n) => named(n, by(n[who]!, 'מאיץ', 'מאיצה', 'מאיצים')),
      fields: [field('a', 'התאוצה', 'm/s²', 2, { positive: true })],
      text: (n, { a: value }) => `${begins(n)} להאיץ בתאוצה קבועה של ${q(value!, 'm/s²')}`,
      when: (n) => did(n, who, 'החל להאיץ', 'החלה להאיץ', 'החלו להאיץ'),
      apply: (s, values) => void (s[a] = way(s) * values.a!),
    },
    {
      id: `${prefix}brake`,
      name: (n) => named(n, by(n[who]!, 'מאט', 'מאטה', 'מאטים')),
      fields: [field('a', 'גודל התאוטה', 'm/s²', 2, { positive: true, gender: 'm' })],
      text: (n, { a: value }) => `${begins(n)} להאט בתאוטה קבועה של ${q(value!, 'm/s²')}`,
      when: (n) => did(n, who, 'החל להאט', 'החלה להאט', 'החלו להאט'),
      allowed: (s) => (still(s[v]!) ? 'הגוף נמצא במנוחה, ולכן אינו יכול להאט.' : null),
      apply: (s, values) => void (s[a] = -way(s) * values.a!),
    },
    {
      id: `${prefix}steady`,
      name: (n) => named(n, `${by(n[who]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} במהירות קבועה`),
      fields: [],
      text: (n) => `${the(n[who]!)} ${by(n[who]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע במהירות קבועה`,
      when: (n) => did(n, who, 'החל לנוע במהירות קבועה', 'החלה לנוע במהירות קבועה', 'החלו לנוע במהירות קבועה'),
      apply: (s) => void (s[a] = 0),
    },
    {
      id: `${prefix}reach`,
      name: (n) => named(n, `${by(n[who]!, 'מגיע', 'מגיעה', 'מגיעים')} למהירות נתונה תוך זמן נתון`),
      fields: [field('v', 'המהירות החדשה', 'm/s', 20), field('T', 'תוך כמה זמן', 's', 5, { positive: true, gender: 'm' })],
      text: (n, values) => `${the(n[who]!)} ${by(n[who]!, 'משנה את מהירותו', 'משנה את מהירותה', 'משנים את מהירותם')} בתאוצה קבועה, כך שכעבור ${q(values.T!, 's')} היא ${q(values.v!, 'm/s')}`,
      when: (n) => did(n, who, 'החל לשנות את מהירותו', 'החלה לשנות את מהירותה', 'החלו לשנות את מהירותם'),
      apply: (s, values) => void (s[a] = (values.v! - s[v]!) / values.T!),
      how: (s, values) => [line('התאוצה היא השינוי במהירות חלקי הזמן:', 'a', '(v − v₀) / t', `(${n(values.v!)} − ${n(s[v]!)}) / ${n(values.T!)}`, s[a]!, 'm/s²')],
    },
    {
      id: `${prefix}stopIn`,
      name: (n) => named(n, `${by(n[who]!, 'נעצר', 'נעצרת', 'נעצרים')} לאורך מרחק נתון`),
      fields: [field('d', 'מרחק הבלימה', 'm', 50, { positive: true, gender: 'm' })],
      text: (n, values) => `${begins(n)} להאט בתאוטה קבועה, ${by(n[who]!, 'שבה הוא נעצר', 'שבה היא נעצרת', 'שבה הם נעצרים')} לאורך ${q(values.d!, 'm')}`,
      when: (n) => did(n, who, 'החל להאט', 'החלה להאט', 'החלו להאט'),
      allowed: (s) => (still(s[v]!) ? 'הגוף כבר נמצא במנוחה.' : null),
      apply: (s, values) => void (s[a] = (-way(s) * s[v]! ** 2) / (2 * values.d!)),
      how: (s, values) => [line('בעצירה המהירות היא 0, ולכן:', 'a', '(v² − v₀²) / (2 · Δx)', `(0 − ${n(s[v]!)}²) / (2 · ${n(way(s) * values.d!)})`, s[a]!, 'm/s²')],
    },
    {
      id: `${prefix}setv`,
      name: (n) => named(n, `${by(n[who]!, 'עובר', 'עוברת', 'עוברים')} למהירות קבועה אחרת, או לכיוון ההפוך`),
      fields: [field('v', 'המהירות החדשה', 'm/s', -10, { note: 'מינוס: בכיוון השלילי. 0: ממתין במקום.' })],
      text: (n, values) =>
        still(values.v!)
          ? `${the(n[who]!)} ${by(n[who]!, 'ממתין', 'ממתינה', 'ממתינים')} במקום`
          : `${the(n[who]!)} ${by(n[who]!, 'נע', 'נעה', 'נעים')} במהירות קבועה של ${q(values.v!, 'm/s')}`,
      when: (n, values) => (still(values.v!) ? did(n, who, 'החל להמתין', 'החלה להמתין', 'החלו להמתין') : `${did(n, who, 'החל', 'החלה', 'החלו')} לנוע במהירות קבועה של ${q(values.v!, 'm/s')}`),
      apply: (s, values) => {
        s[v] = values.v!
        s[a] = 0
      },
    },
  ]
  const turn: ChangeDef = {
    id: `${prefix}free`,
    name: (n) => named(n, `${by(n[who]!, 'נע', 'נעה', 'נעים')} בתאוצה קבועה, ו${by(n[who]!, 'יכול', 'יכולה', 'יכולים')} להתהפך ולחזור`),
    fields: [field('a', 'התאוצה', 'm/s²', -2, { note: 'מינוס: בכיוון השלילי.' })],
    text: (n, { a: value }) => `${the(n[who]!)} ${by(n[who]!, 'נע', 'נעה', 'נעים')} בתאוצה קבועה של ${q(value!, 'm/s²')}`,
    when: (n, { a: value }) => `${did(n, who, 'החל', 'החלה', 'החלו')} לנוע בתאוצה קבועה של ${q(value!, 'm/s²')}`,
    apply: (s, values) => void (s[a] = values.a!),
  }
  // ״מאט״ נגמר בעצירה. רק בתאוצה קבועה בלי ״מאט״ הגוף ממשיך אחרי העצירה לכיוון ההפוך
  return [...list, turn].map((change) => ({
    ...change,
    apply: (s, values, g) => {
      change.apply(s, values, g)
      s.turn = change === turn ? 1 : 0
    },
  }))
}

export const placed = (name: Name, x: number, v: number, sign = 'x') =>
  `${the(name)} ${by(name, 'נמצא', 'נמצאת', 'נמצאים')} במיקום ${sign} = ${q(x, 'm')}, ו${by(name, 'מהירותו', 'מהירותה', 'מהירותם')} ${q(v, 'm/s')}`

/** ״מתחיל לנוע ממנוחה בתאוצה קבועה של״, ״נע במהירות קבועה של״. בלי a: רק המהירות */
export function startMotion(name: Name, v0: number, a?: number): string[] {
  const who = the(name)
  if (still(v0)) return [a === undefined || still(a) ? `${who} ${by(name, 'נמצא', 'נמצאת', 'נמצאים')} במנוחה.` : `${who} ${by(name, 'מתחיל', 'מתחילה', 'מתחילים')} לנוע ממנוחה בתאוצה קבועה של ${q(a, 'm/s²')}.`]
  if (a !== undefined && still(a)) return [`${who} ${by(name, 'נע', 'נעה', 'נעים')} במהירות קבועה של ${q(v0, 'm/s')}.`]
  const first = `המהירות ההתחלתית של ${who} היא ${q(v0, 'm/s')}`
  if (a === undefined) return [`${first}.`]
  return [`${first}, ${a * v0 < 0 ? `ו${by(name, 'הוא מאט', 'היא מאטה', 'הם מאטים')} בתאוטה קבועה של ${q(Math.abs(a), 'm/s²')}` : `ו${by(name, 'תאוצתו', 'תאוצתה', 'תאוצתם')} קבועה: ${q(a, 'm/s²')}`}.`]
}
