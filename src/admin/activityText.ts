import type { Time } from '../shared/types'
import { addDays, dayOf, showDay } from '../study/plan'

/** ״היום, 17:20״ */
export function lastSeen(at: Time | undefined, now = new Date()) {
  if (!at) return 'אין'
  const date = at.toDate()
  const today = dayOf(now)
  const day = dayOf(date)
  const time = date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })
  return `${day === today ? 'היום' : day === addDays(today, -1) ? 'אתמול' : showDay(day)}, ${time}`
}

export const percent = (correct: number, answered: number) => (answered > 0 ? `${Math.round((Math.min(correct, answered) / answered) * 100)}%` : 'אין עדיין')
