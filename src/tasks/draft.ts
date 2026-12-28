import { auth } from '../shared/firebase'
import { G } from '../physics/dynamics'
import type { Start } from './chain/types'
import { newSeed } from '../questions/random'
import type { Item } from './tasks'
import { makeVersions } from './makeVersions'
import { minutesProblem } from './exams'

/** מטלה או מבחן בזמן ההכנה */
export interface Draft {
  title: string
  items: Item[]
  /** ההתחלה של שאלה מחושבת חדשה, עד שנשמר לה סעיף ראשון */
  chain?: Start
  /** מתי זה מופיע אצל התלמידים. יום ריק: מיד */
  opensDay: string
  opensTime: string
  /** עד מתי. יום ריק: בלי הגבלה */
  day: string
  time: string
  noHints?: boolean
  noFormulas?: boolean
  /** במבחן: תאוצת הכובד שכולם מחשבים איתה */
  g: number
  /** במבחן: כמה דקות מרגע שמתחילים */
  minutes: number
  /** טעות נגררת מורידה ניקוד */
  carried?: 'deduct'
  /** כמה אחוזים מותר לסטות */
  tolerance: number
  /** במטלה: כדי לחזור ולתקן צריך אישור */
  askFirst?: boolean
  /** במבחן: אחרי ״ידוע כי״ מותר לתקן את הסעיפים הקודמים */
  allowFix?: boolean
  /** במבחן: כל תלמיד רואה את התשובות לבחירה בסדר אחר */
  shuffle?: boolean
  /** במבחן: כמה גרסאות עם מספרים שונים, כולל זו של המורה */
  versions: number
  /** הגרסאות הנוספות, ולאילו שאלות הן נבנו */
  extra?: { of: string; list: Item[][] }
}

/** במבחן הרמזים והנוסחאות כבויים, עד שהמורה מדליק */
export const emptyDraft = (exam: boolean): Draft => ({
  title: '',
  items: [],
  opensDay: '',
  opensTime: '08:00',
  day: '',
  time: '20:00',
  g: G,
  minutes: 45,
  tolerance: 1,
  versions: 1,
  ...(exam && { noHints: true, noFormulas: true }),
})

/**
 * טיוטה אחת לכל סוג, ולא לכל כיתה: כך מטלה ששוכפלה אפשר לשלוח גם אחרי שמחליפים כיתה.
 * נשמרת במכשיר, כדי שגם סגירה של האתר באמצע לא תמחק עבודה.
 */
const keyOf = (exam: boolean) => `${exam ? 'exam' : 'task'}-draft-${auth.currentUser?.uid ?? ''}`

export function loadDraft(exam: boolean): Draft {
  try {
    const draft = { ...emptyDraft(exam), ...(JSON.parse(localStorage.getItem(keyOf(exam)) ?? 'null') as Partial<Draft> | null) }
    return Array.isArray(draft.items) ? draft : emptyDraft(exam)
  } catch {
    return emptyDraft(exam)
  }
}

export const saveDraft = (exam: boolean, draft: Draft) => localStorage.setItem(keyOf(exam), JSON.stringify(draft))
export const clearDraft = (exam: boolean) => localStorage.removeItem(keyOf(exam))

const moment = (day: string, time: string, or: string) => (day ? new Date(`${day}T${time || or}`) : null)
export const opensOf = (d: Draft) => moment(d.opensDay, d.opensTime, '00:00')
export const dueOf = (d: Draft) => moment(d.day, d.time, '23:59')

/** מה לא בסדר במועדים עצמם, או null. גם כשמשנים אותם אחרי השליחה */
export function orderProblem(opens: Date | null, due: Date | null): string | null {
  // שדה התאריך מאפשר להקליד שנה בת חמש ספרות
  if ([opens, due].some((time) => time && Number.isNaN(time.getTime()))) return 'התאריך לא תקין. בדקו את השנה.'
  if (due && opens && opens >= due) return 'מועד הפתיחה צריך להיות לפני מועד הסיום.'
  return null
}

/** מה לא בסדר בזמנים, או null */
export function timesProblem(d: Draft, now: number): string | null {
  const [opens, due] = [opensOf(d), dueOf(d)]
  if (due && due.getTime() <= now) return 'מועד הסיום כבר עבר. צריך לבחור מועד מאוחר יותר.'
  return orderProblem(opens, due) ?? minutesProblem(d.minutes)
}

const printOf = (items: Item[], versions: number) => JSON.stringify([versions, items])
/** הגרסאות הנוספות של השאלות האלה. נבנות מחדש כשמשהו בשאלות השתנה */
export function extraOf(draft: Draft, items: Item[]): NonNullable<Draft['extra']> {
  const of = printOf(items, draft.versions)
  return draft.extra?.of === of ? draft.extra : { of, list: draft.versions > 1 ? makeVersions(items, draft.versions - 1, newSeed()) : [] }
}
export const hasRecap = (items: Item[]) => items.some((item) => item.kind === 'chain' && item.step.recap)
