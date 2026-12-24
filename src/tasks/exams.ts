import type { Timestamp } from 'firebase/firestore'
import type { Time } from '../shared/types'
import { rightAnswer } from './grade'
import { isCarried } from './parts'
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
  createdAt: Time
}

export interface Sheet {
  startedAt: Timestamp | null
  /** לפי מספר השאלה, מ־0 */
  answers: Record<string, number>
  submittedAt?: Timestamp | null
}

export const MINUTES = [15, 30, 45, 60, 90, 120]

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

export const isExamRight = (items: Item[], sheet: Sheet, i: number) => {
  const value = sheet.answers[i]
  return value !== undefined && (rightAnswer(items[i]!, value, sheet.startedAt?.toMillis() ?? 0) || isCarried(items, sheet.answers, i))
}

export const examGrade = (items: Item[], sheet: Sheet) => Math.round((items.filter((_, i) => isExamRight(items, sheet, i)).length / items.length) * 100)

/** התשובות הנכונות מוצגות רק אחרי שהמבחן ננעל לכולם, כדי שלא יעברו למי שעוד לא עשה אותו */
export const answersOpen = (exam: Exam, now: number) => !exam.due || exam.due.toMillis() <= now

export function examStatus(exam: Exam, now: number) {
  if (exam.due && exam.due.toMillis() <= now) return 'נסגר'
  return exam.opens && exam.opens.toMillis() > now ? 'עוד לא נפתח' : 'פתוח'
}
