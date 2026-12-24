import { by, f, q, the } from './say'
import type { Name, Start, State, Step, Topic } from './types'

/*
 * על איזה חלק של התנועה שואלים. ״בקטע זה״ לא אומר לתלמיד כלום כשהיו כמה שינויים,
 * ולכן כל שאלה אומרת מאיזה רגע ועד איזה רגע: ״מרגע שהחל לפעול הכוח הנגדי ועד לעצירה״.
 * נכתב רק מה שנתון בשאלה, אף פעם לא זמן שהתלמיד צריך לחשב.
 */

/** רגע, כהמשך של ״ברגע״: ״העצירה״, או ״שהרכב החל להאט״. השם מסומן, כי הוא מיותר כשהוא כבר כתוב בשאלה */
export const did = (names: Name[], who: number, male: string, female: string, plural: string) => `ש‹${the(names[who]!)}› ${by(names[who]!, male, female, plural)}`

/** מאיפה מודדים: הרגע האחרון שיש לו שם, וכמה זמן נתון עבר מאז. null: תחילת התנועה */
export interface Clock {
  mark: string | null
  since: number
  /** הזמן מתחילת התנועה, כשכל מה שקדם נתון בשניות. null: תלוי במה שהתלמיד מחשב */
  total: number | null
  /** השינוי או האירוע האחרון. ממנו והלאה הכוחות והתאוצה כמו עכשיו */
  state: string | null
  /** כמה פעמים כל רגע כבר קרה */
  seen: Record<string, number>
}
export const newClock = (): Clock => ({ mark: null, since: 0, total: 0, state: null, seen: {} })

/** מה כותבים במקום ״בסוף הקטע״, ״בקטע זה״ וכו׳ */
export interface When {
  first: string
  at: string
  span: string
  whole: string
  /** השאלה על משך הקטע ועל הזמן הכולל, והשם הקצר שלהן */
  dt: [ask: string, label: string]
  t: [ask: string, label: string]
  state: string
  /** רגע או טווח בתוך הקטע, בשניות מתחילתו */
  after: (t: number) => string
  between: (from: number, to: number) => string
}

const TIMES = ['', '', 'השנייה', 'השלישית', 'הרביעית', 'החמישית', 'השישית']
/** ״שהחל להאט״ בפעם השנייה חייב להיות שונה מהראשון */
const numbered = (clock: Clock, mark: string) => {
  const count = (clock.seen[mark] = (clock.seen[mark] ?? 0) + 1)
  return count > 1 ? `${mark} בפעם ${TIMES[count] ?? `ה־${count}`}` : mark
}
const START = 'מתחילת התנועה'
const until = (mark: string) => (mark.startsWith('ה') ? `ועד ל${mark.slice(1)}` : `ועד ${mark}`)

/** רושם את השינוי שבתחילת הסעיף */
export function changed(clock: Clock, topic: Topic, start: Start, step: Step, t: number, moving = false, was?: State) {
  const change = step.type === 'change' ? topic.changes.find((c) => c.id === step.change?.id) : undefined
  if (!change?.when) return
  clock.state = numbered(clock, change.when(start.names, step.change!.values, was))
  // גוף שכבר נע בהתחלה: ״לאחר 2 s מרגע שהחל להאט״, ולא ״מתחילת התנועה״
  if (t > 0 || moving) Object.assign(clock, { mark: clock.state, since: 0 })
}

/** הניסוחים של הסעיף, ומקדם את השעון לסופו */
export function whenOf(clock: Clock, topic: Topic, start: Start, step: Step): When {
  const { mark, since } = clock
  const rel = mark ? `מרגע ${mark}` : START
  const after = (t: number) => `לאחר ${q(since + t, 's')} ${rel}`
  const between = (from: number, to: number) => (since + from ? `בין ${q(since + from, 's')} ל־${q(since + to, 's')} ${rel}` : `במשך ${q(to, 's')} ${rel}`)
  const from = since ? (mark ? `מ־${q(since, 's')} לאחר ${mark}` : `מהרגע t = ${q(since, 's')}`) : rel
  const base = { first: since ? after(0) : mark ? `ברגע ${mark}` : 'בתחילת התנועה', state: clock.state ? `לאחר ${clock.state}` : '', after, between }
  const end = step.end && topic.ends.find((e) => e.id === step.end!.id)
  const timeSince = (whole: string): [string, string] => [`כמה זמן חלף ${whole}?`, `הזמן ${whole}`]
  if (!end) return { ...base, at: '', span: '', whole: START, dt: timeSince(START), t: timeSince(START) }

  const value = step.end!.value
  const absolute = end.id === 'atTime'
  if (end.id === 'time' || (absolute && !mark)) {
    const dt = absolute ? value - since : value
    const total = clock.total === null ? null : clock.total + dt
    Object.assign(clock, { since: since + dt, total })
    const long = `${START} ועד ${q(since + dt, 's')} לאחר ${mark}`
    const whole = !mark ? `במשך ${q(since + dt, 's')} ${START}` : total === null ? long : `במשך ${q(total, 's')} ${START}`
    return {
      ...base,
      at: after(dt),
      span: between(0, dt),
      whole,
      // המשך כתוב בסעיף עצמו, ולכן אין רגע שצריך להסביר
      dt: ['כמה זמן נמשכה התנועה שמתוארת בסעיף הזה?', 'משך התנועה בסעיף'],
      t: mark ? timeSince(long) : ['כמה זמן חלף בסך הכול מתחילת התנועה?', `הזמן ${START}`],
    }
  }
  if (absolute) {
    Object.assign(clock, { mark: null, since: value, total: value })
    const [to, whole] = [`${q(value, 's')} ${START}`, `במשך ${q(value, 's')} ${START}`]
    return { ...base, at: `לאחר ${to}`, span: `${from} ועד ${to}`, whole, dt: timeSince(`${from} ועד ${to}`), t: ['כמה זמן חלף בסך הכול מתחילת התנועה?', `הזמן ${START}`] }
  }
  if (end.id === 'dist') {
    // ממשיכים אחרי זמן נתון, ולכן הדרך נוספת על מה שכבר עבר
    const more = since > 0 || !!mark
    const mine = numbered(clock, end.when!(start.names, value).replace('דרך של', more ? 'דרך נוספת של' : 'דרך של'))
    const full = more ? mine : `${mine} ${rel}`
    Object.assign(clock, { mark: full, since: 0, total: null })
    const whole = `${START} ועד ${mine}`
    return { ...base, at: `לאחר ${full}`, span: `${from} ועד ${mine}`, whole, dt: timeSince(`${from} ועד ${mine}`), t: timeSince(whole) }
  }
  const mine = numbered(clock, end.when!(start.names, value))
  Object.assign(clock, { mark: mine, since: 0, total: null, state: mine })
  const [span, whole] = [`${from} ${until(mine)}`, `${START} ${until(mine)}`]
  return { ...base, at: `ברגע ${mine}`, span, whole, dt: timeSince(span), t: timeSince(whole) }
}

/** שם שכבר כתוב בשאלה, או מיד לפני כן, לא נכתב שוב */
const named = (text: string, names: Name[]) => {
  const rest = text.replace(/‹[^›]*›/g, '')
  const written = names.map(the).filter((name) => rest.includes(name))
  let last = written.length === 1 ? written[0] : ''
  return text.replace(/‹([^›]*)› ?/g, (_, name: string) => {
    if (name === last) return ''
    last = name
    return `${name} `
  })
}

/** כותב את הרגע או את הטווח במקום ״הקטע״ */
export function told(text: string, when: When, names: Name[], timed = true): string {
  const span = timed ? when.span : when.state
  return named(
    text
      .replace(`${START} עד סוף הקטע`, when.whole)
      .replace('בסוף הקטע', when.at)
      .replace('בתחילת הקטע', when.first)
      .replace(/ בקטע(?: זה)?(?![א-ת])/, span && ` ${span}`),
    names,
  )
}
/** שם הגוף מיד אחרי הגודל: ״ההעתק של הרכב מרגע ש...״ */
export const labelOf = (label: string, name: Name) => label.replace(/(?= (?:בסוף הקטע|בקטע|מתחילת התנועה))|$/, ` של ${the(name)}`)

/** ״הכוח משתנה ל־0״ הוא כוח שהפסיק לפעול */
export const forceNow = (what: string, value: number) => (f(value) === '0' ? `${what} מפסיק לפעול` : `גודל ${what} משתנה ל־${q(value, 'N')}`)
export const forceThen = (what: string, value: number) => (f(value) === '0' ? `ש${what} הפסיק לפעול` : `שגודל ${what} השתנה ל־${q(value, 'N')}`)
