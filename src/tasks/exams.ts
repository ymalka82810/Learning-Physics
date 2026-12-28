import type { Timestamp } from 'firebase/firestore'
import type { Time } from '../shared/types'
import { gradeFrom, itemPoints, verdictOf, type Answers, type Rules, type Verdict } from './marking'
import type { Typed } from './Section'
import type { Slot } from './slots'
import type { Item } from './tasks'

/**
 * מבחן. הפרטים במסמך classes/<כיתה>/exams/<מבחן>, השאלות ב־paper/items שמתחתיו, ורק מי שהתחיל קורא אותן,
 * ולכל תלמיד דף תשובות משלו ב־sheets/<תלמיד>. נשמר רק מה שענו, והציון מחושב ממנו.
 */
export interface Exam {
  id: string
  title: string
  /** כמה דקות יש מרגע שמתחילים */
  minutes: number
  /** כמה שאלות */
  count: number
  /** כמה שאלות, כשיש בהן כמה סעיפים. count הוא מספר הסעיפים */
  questions?: number
  /** מתי אפשר להתחיל, או null כשאפשר מיד */
  opens: Timestamp | null
  /** מתי המבחן ננעל לכולם, או null */
  due: Timestamp | null
  /** ה־g שמחשבים איתו במבחן. חסר כשהוא לא משפיע על אף תשובה, ובמבחנים מלפני שהמורה קבע אותו */
  g?: number
  noHints?: boolean
  noFormulas?: boolean
  /** טעות נגררת מורידה ניקוד */
  carried?: 'deduct'
  /** כמה אחוזים מותר לסטות מהתשובה. חסר: אחוז אחד */
  tolerance?: number
  /** כל תלמיד רואה את התשובות לבחירה בסדר אחר */
  shuffle?: boolean
  /** כמה גרסאות עם מספרים שונים יש, כשיש יותר מאחת */
  versions?: number
  /** אחרי ״ידוע כי״ אי אפשר לשנות את הסעיפים הקודמים באותה שאלה */
  lock?: boolean
  createdAt: Time
}

/** השאלות של מבחן. versions הן הגרסאות הנוספות, אחרי זו שהמורה כתב */
export interface Paper {
  items: Item[]
  versions?: { items: Item[] }[]
}

export interface Sheet {
  startedAt: Timestamp | null
  /** לפי מספר השאלה, מ־0 */
  answers: Answers
  submittedAt?: Timestamp | null
  /** איזו גרסה התלמיד קיבל, מ־0 */
  version?: number
  /** תשובות שננעלו לפני ״ידוע כי״. null: שדה שננעל ריק */
  frozen?: Record<string, number | null>
  /** ניקוד שהמורה קבע ביד */
  marks?: Record<string, number>
  /** ההסבר שהתלמיד כתב, לפי מספר הסעיף */
  notes?: Record<string, string>
}

/** השאלות שהתלמיד קיבל, לפי הגרסה שלו */
export const itemsFor = (paper: Paper, sheet: Pick<Sheet, 'version'> | undefined) => paper.versions?.[(sheet?.version ?? 0) - 1]?.items ?? paper.items

/** מה שנבדק: התשובות, ובמקום שננעל התשובה שהייתה ברגע הנעילה */
export function finalAnswers(sheet: Sheet): Answers {
  const all: Answers = { ...sheet.answers }
  for (const [id, value] of Object.entries(sheet.frozen ?? {})) {
    if (value === null) delete all[id]
    else all[id] = value
  }
  return all
}

/** מה שהשתנה בדף התשובות מאז השמירה הקודמת, ולא כל הדף: אותו מבחן יכול להיות פתוח בשני מכשירים. answers: null כשהתשובה נמחקה */
export interface Change {
  answers: Record<string, number | null>
  frozen: Record<string, number | null>
}

/** הדף אחרי השינוי. מה שכבר ננעל לא משתנה */
export function changed(sheet: Sheet, { answers, frozen }: Change): Sheet {
  const all: Answers = { ...sheet.answers }
  for (const [id, value] of Object.entries(answers)) {
    if (value === null) delete all[id]
    else all[id] = value
  }
  const locks = { ...frozen, ...sheet.frozen }
  return { ...sheet, answers: all, ...(Object.keys(locks).length > 0 && { frozen: locks }) }
}

/** מה שמוצג בשדות: מה שנכתב כאן ועוד לא נשמר, ובכל השאר מה ששמור בדף, גם אם נענה במכשיר אחר */
export function withSheet(typed: Typed, sheet: Sheet, unsaved: { has: (id: string) => boolean }): Typed {
  const next: Typed = { answers: { ...typed.answers }, texts: { ...typed.texts }, other: { ...typed.other } }
  const saved = finalAnswers(sheet)
  for (const id of new Set([...Object.keys(typed.answers), ...Object.keys(saved)])) {
    if (saved[id] === typed.answers[id] || (unsaved.has(id) && !(id in (sheet.frozen ?? {})))) continue
    if (saved[id] === undefined) delete next.answers[id]
    else next.answers[id] = saved[id]
    next.texts[id] = String(saved[id] ?? '')
    next.other[id] = false
  }
  return next
}

export const MINUTES = [15, 30, 45, 60, 90, 120]
/** הזמן הארוך ביותר שאפשר לתת למבחן */
export const MAX_MINUTES = 300

export const minutesProblem = (minutes: number) =>
  Number.isInteger(minutes) && minutes >= 1 && minutes <= MAX_MINUTES ? null : `זמן למבחן: בין דקה אחת ל־${MAX_MINUTES / 60} שעות, במספרים שלמים.`

/** שעון: 45:00, ומשעה ומעלה 2:05:00 */
export function clockName(seconds: number) {
  const two = (n: number) => String(n).padStart(2, '0')
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}

/** מתי נגמר הזמן של מי שהתחיל */
export function endsAt(exam: Exam, sheet: Sheet, now = Date.now()) {
  const own = (sheet.startedAt?.toMillis() ?? now) + exam.minutes * 60_000
  return Math.min(own, exam.due?.toMillis() ?? Infinity)
}

/** waiting: עוד לא נפתח. open: אפשר להתחיל. missed: ננעל בלי שהתחילו. running: באמצע. done: הוגש או שנגמר הזמן */
export function examState(exam: Exam, sheet: Sheet | undefined, now: number): 'waiting' | 'open' | 'missed' | 'running' | 'done' {
  if (sheet) return sheet.submittedAt !== undefined || endsAt(exam, sheet, now) <= now ? 'done' : 'running'
  if (exam.due && exam.due.toMillis() <= now) return 'missed'
  return exam.opens && exam.opens.toMillis() > now ? 'waiting' : 'open'
}

const answeredAt = (sheet: Sheet) => sheet.startedAt?.toMillis() ?? 0
/** למה התשובה התקבלה או לא. undefined כשלא ענו */
export const examVerdict = (items: Item[], sheet: Sheet, slot: Slot, rules: Rules = {}): Verdict | undefined => verdictOf(items, slot, finalAnswers(sheet), rules, answeredAt(sheet))
/** הניקוד על שדה אחד, 0 עד 1. מה שהמורה קבע ביד קודם לבדיקה */
export const slotPoints = (items: Item[], sheet: Sheet, slot: Slot, rules: Rules = {}) => sheet.marks?.[slot.id] ?? examVerdict(items, sheet, slot, rules)?.points ?? 0

/** הניקוד על סעיף, 0 עד 1 */
export const examPoints = (items: Item[], sheet: Sheet, i: number, rules: Rules = {}) => itemPoints(items, i, (slot) => slotPoints(items, sheet, slot, rules))
export const isExamRight = (items: Item[], sheet: Sheet, i: number, rules: Rules = {}) => examPoints(items, sheet, i, rules) === 1
export const examGrade = (items: Item[], sheet: Sheet, rules: Rules = {}) => gradeFrom(items, (slot) => slotPoints(items, sheet, slot, rules))

/** התשובות הנכונות מוצגות רק אחרי שהמבחן ננעל לכולם, כדי שלא יעברו למי שעוד לא עשה אותו */
export const answersOpen = (exam: Exam, now: number) => !exam.due || exam.due.toMillis() <= now

export function examStatus(exam: Exam, now: number) {
  if (exam.due && exam.due.toMillis() <= now) return 'נסגר'
  return exam.opens && exam.opens.toMillis() > now ? 'עוד לא נפתח' : 'פתוח'
}
