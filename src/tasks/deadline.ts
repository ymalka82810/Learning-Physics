import { useEffect, useState } from 'react'
import { dayOf } from '../study/plan'
import type { Task } from './tasks'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** מתי מזכירים למי שעוד לא הגיש: יממה, שלוש שעות וחצי שעה לפני הסיום */
export const REMINDERS = [24 * HOUR, 3 * HOUR, HOUR / 2]

export const isClosed = (task: Task, now: number) => task.due !== null && task.due.toMillis() <= now

/** ההתראה האחרונה שהגיע זמנה, לפי המקום ב־REMINDERS. null כשעוד מוקדם, או כשהזמן נגמר */
export function reminderOf(task: Task, now: number): number | null {
  if (!task.due || isClosed(task, now)) return null
  const passed = REMINDERS.filter((before) => task.due!.toMillis() - now <= before).length
  return passed > 0 ? passed - 1 : null
}

/** ״3 שעות״, ״שעה״, ״12 דקות״ */
export function timeLeft(due: number, now: number): string {
  const minutes = Math.max(1, Math.floor((due - now) / MINUTE))
  if (minutes < 60) return minutes === 1 ? 'דקה' : `${minutes} דקות`
  const hours = Math.floor(minutes / 60)
  return hours === 1 ? 'שעה' : hours === 2 ? 'שעתיים' : `${hours} שעות`
}

/** ״היום, 20:00״ או ״30.12, 20:00״ */
export function showDue(due: Date, now = new Date()) {
  const time = due.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })
  return `${dayOf(due) === dayOf(now) ? 'היום' : `${due.getDate()}.${due.getMonth() + 1}`}, ${time}`
}

/** בתוך משפט: ״נפתח היום, 20:00״ או ״נפתח ב־30.12, 20:00״ */
export const onDue = (due: Date, now = new Date()) => (dayOf(due) === dayOf(now) ? '' : 'ב־') + showDue(due, now)

/** השעה עכשיו. מתעדכנת לבד, כדי שמטלה תיסגר גם כשהמסך פתוח */
export function useNow(every = 15_000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, every)
    // טיימרים נעצרים כשהטלפון נעול
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [every])
  return now
}
