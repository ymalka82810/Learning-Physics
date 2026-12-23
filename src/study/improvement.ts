import type { DayActivity } from '../shared/types'
import { addDays } from './plan'
import { lastDays, totals, type Totals } from './activity'

/** כמה ימים בכל תקופה שמשווים */
export const PERIOD = 7

/** שבעה ימים שנגמרים ביום end */
export const periodTotals = (days: Record<string, DayActivity>, end: string): Totals =>
  totals(lastDays(end, PERIOD).map((day) => days[day] ?? {}))

/** השבועות האחרונים, מהישן לחדש. end הוא היום האחרון בכל שבוע */
export function weeks(days: Record<string, DayActivity>, today: string, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const end = addDays(today, (i - count + 1) * PERIOD)
    return { from: addDays(end, 1 - PERIOD), end, ...periodTotals(days, end) }
  })
}

export const successRate = ({ correct, answered }: Pick<Totals, 'correct' | 'answered'>) =>
  answered > 0 ? Math.round((Math.min(correct, answered) / answered) * 100) : null

export interface TopicChange {
  subtopicId: string
  before: number
  now: number
}

/** כמה תשובות צריך בנושא בכל תקופה כדי שיהיה מה להשוות */
export const ENOUGH = 3

/**
 * שינוי באחוז ההצלחה בכל נושא, בין השבוע האחרון לבין כל מה שלפניו.
 * מהשיפור הגדול לירידה הגדולה.
 */
export function topicChanges(answers: readonly { subtopicId: string; correct: boolean; at: number }[], since: number): TopicChange[] {
  const found = new Map<string, { before: boolean[]; now: boolean[] }>()
  for (const { subtopicId, correct, at } of answers) {
    const topic = found.get(subtopicId) ?? { before: [], now: [] }
    topic[at >= since ? 'now' : 'before'].push(correct)
    found.set(subtopicId, topic)
  }
  const rate = (list: boolean[]) => Math.round((list.filter(Boolean).length / list.length) * 100)
  return [...found]
    .filter(([, t]) => t.before.length >= ENOUGH && t.now.length >= ENOUGH)
    .map(([subtopicId, t]) => ({ subtopicId, before: rate(t.before), now: rate(t.now) }))
    .sort((a, b) => b.now - b.before - (a.now - a.before))
}
