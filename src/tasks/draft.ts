import { auth } from '../shared/firebase'
import { G } from '../physics/dynamics'
import type { Item, Stem } from './tasks'

/** מטלה או מבחן בזמן ההכנה */
export interface Draft {
  title: string
  items: Item[]
  /** פתיח של שאלה חדשה, עד שנשמר לה סעיף ראשון */
  stem?: Stem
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
  ...(exam && { noHints: true, noFormulas: true }),
})

/**
 * טיוטה אחת לכל סוג, ולא לכל כיתה: כך מטלה ששוכפלה אפשר לשלוח גם אחרי שמחליפים כיתה.
 * נשמרת במכשיר, כדי שגם סגירה של האתר באמצע לא תמחק עבודה.
 */
const keyOf = (exam: boolean) => `${exam ? 'exam' : 'task'}-draft-${auth.currentUser?.uid ?? ''}`

export function loadDraft(exam: boolean): Draft {
  try {
    const saved = localStorage.getItem(keyOf(exam))
    return saved ? { ...emptyDraft(exam), ...(JSON.parse(saved) as Partial<Draft>) } : emptyDraft(exam)
  } catch {
    return emptyDraft(exam)
  }
}

export const saveDraft = (exam: boolean, draft: Draft) => localStorage.setItem(keyOf(exam), JSON.stringify(draft))
export const clearDraft = (exam: boolean) => localStorage.removeItem(keyOf(exam))

const moment = (day: string, time: string, or: string) => (day ? new Date(`${day}T${time || or}`) : null)
export const opensOf = (d: Draft) => moment(d.opensDay, d.opensTime, '00:00')
export const dueOf = (d: Draft) => moment(d.day, d.time, '23:59')

/** מה לא בסדר בזמנים, או null */
export function timesProblem(d: Draft, now: number): string | null {
  const [opens, due] = [opensOf(d), dueOf(d)]
  if (due && due.getTime() <= now) return 'מועד הסיום כבר עבר. צריך לבחור מועד מאוחר יותר.'
  if (due && opens && opens >= due) return 'מועד הפתיחה צריך להיות לפני מועד הסיום.'
  return null
}
