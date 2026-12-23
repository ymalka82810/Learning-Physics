import { doc, increment, setDoc } from 'firebase/firestore'
import { useEffect, useSyncExternalStore } from 'react'
import { db } from '../shared/firebase'
import type { DayActivity, HourActivity } from '../shared/types'
import { addDays, dayOf } from './plan'

/*
 * מתי תרגלו וכמה. נשמר מסמך אחד לכל יום, וממנו מנהל הכיתה רואה שעות פעילות.
 * תקלה כאן אף פעם לא עוצרת את המשחק.
 */

function add(uid: string, what: HourActivity, now = new Date()) {
  const counts = Object.fromEntries(Object.entries(what).map(([key, n]) => [key, increment(n)]))
  setDoc(doc(db, 'users', uid, 'days', dayOf(now)), { hours: { [now.getHours()]: counts } }, { merge: true }).catch((e) =>
    console.warn('activity', e),
  )
}

export const countAnswer = (uid: string, correct: boolean) => add(uid, { answered: 1, correct: correct ? 1 : 0 })

/** בלי נגיעה במסך יותר מזה, כנראה הלכו לעשות משהו אחר. מספיק ארוך כדי לפתור במחברת */
export const IDLE_MS = 3 * 60_000
const TICK_MS = 15_000
/** שומרים כל שתי דקות, ולא כל רגע, כדי לא לבזבז כתיבות */
const SAVE_EVERY = 2

/* זמן נספר רק כשיש שאלה על המסך. כל מסך שאלה מודיע על עצמו, ולא מנחשים לפי הכתובת */
let exercises = 0
const watchers = new Set<() => void>()
const changed = () => watchers.forEach((notify) => notify())

/** נקרא ממסך של שאלה: כל עוד הוא מוצג, הזמן הוא זמן תרגול */
export function useInExercise(on = true) {
  useEffect(() => {
    if (!on) return
    exercises++
    changed()
    return () => {
      exercises--
      changed()
    }
  }, [on])
}

const subscribe = (notify: () => void) => {
  watchers.add(notify)
  return () => void watchers.delete(notify)
}
export const useSolving = () => useSyncExternalStore(subscribe, () => exercises > 0)

/** סופר את הזמן שבו מתרגלים באמת: המסך מוצג, ונגעו בו לאחרונה */
export function usePracticeTime(uid: string, on: boolean) {
  useEffect(() => {
    if (!on) return
    let touched = Date.now()
    let last = Date.now()
    let minutes = 0
    const save = () => {
      if (minutes > 0) add(uid, { minutes: Math.round(minutes * 100) / 100 })
      minutes = 0
    }
    const count = () => {
      const now = Date.now()
      // מכשיר שנרדם מחזיר פער גדול, והוא לא זמן תרגול
      if (now - touched < IDLE_MS) minutes += Math.min(now - last, TICK_MS * 2) / 60_000
      last = now
    }
    const tick = () => {
      if (document.hidden) return
      count()
      if (minutes >= SAVE_EVERY) save()
    }
    const touch = () => {
      touched = Date.now()
    }
    const visibility = () => {
      if (document.hidden) {
        count()
        save()
      } else last = touched = Date.now()
    }
    const timer = setInterval(tick, TICK_MS)
    const events = ['pointerdown', 'keydown', 'scroll'] as const
    for (const e of events) window.addEventListener(e, touch, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    return () => {
      if (!document.hidden) count()
      save()
      clearInterval(timer)
      for (const e of events) window.removeEventListener(e, touch)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [uid, on])
}

export interface Totals {
  minutes: number
  answered: number
  correct: number
}

/** התלמיד כותב את המספרים האלה בעצמו, ולכן לא סומכים על הצורה שלהם */
const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0)

export function totals(days: DayActivity[]): Totals {
  const sum = { minutes: 0, answered: 0, correct: 0 }
  for (const day of days)
    for (const hour of Object.values(day)) {
      sum.minutes += num(hour?.minutes)
      sum.answered += num(hour?.answered)
      sum.correct += num(hour?.correct)
    }
  return sum
}

/** כמה דקות תרגלו בכל שעה ביממה, 24 מספרים */
export const minutesByHour = (days: DayActivity[]) =>
  Array.from({ length: 24 }, (_, h) => days.reduce((sum, day) => sum + num(day[h]?.minutes), 0))

/** הימים האחרונים עד היום, מהישן לחדש */
export const lastDays = (today: string, count: number) => Array.from({ length: count }, (_, i) => addDays(today, i - count + 1))

/** 75 מוצג כ־1:15 שעות */
export function showMinutes(minutes: number) {
  if (minutes <= 0) return '0 דק׳'
  const whole = Math.max(1, Math.round(minutes))
  if (whole < 60) return `${whole} דק׳`
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')} שעות`
}
