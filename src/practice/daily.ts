import { topics } from '../../content/topics'
import { createRng, pick } from '../questions/random'
import { DIFFICULTIES } from '../questions/types'
import type { Daily, DailyQuestion } from '../shared/types'
import { dailyShown, isStudied, playable, type StudyPlan } from '../study/plan'

/** כמה שאלות יש בחזרה היומית */
export const DAILY_LENGTH = 3

/** איפה עומדת החזרה של היום. null כשהמורה כיבה אותה, או כשאין ממה להגריל כי עוד לא נפתח אף נושא */
export function dailyState(daily: Daily | undefined, plan: StudyPlan | null, day: string) {
  if (!dailyShown(plan)) return null
  const today = daily?.day === day ? daily : null
  if (!today && !playable.some((s) => isStudied(plan, s.id, day))) return null
  const done = today?.results.length ?? 0
  const all = today?.questions.length ?? DAILY_LENGTH
  return { today, done, all, finished: today !== null && done >= all }
}

/** של איזה יום החזרה שעל המסך. מסך שנשאר פתוח מאתמול לא דורס חזרה חדשה יותר, שכבר התחילו במקום אחר */
export const reviewDay = (opened: string, daily: Daily | undefined, today: string) =>
  daily && daily.day > opened && daily.day <= today ? daily.day : opened

/** מספר קבוע לכל טקסט, כדי שאותו תלמיד יקבל באותו יום את אותה הגרלה בכל מכשיר */
function hash(text: string) {
  let h = 2166136261
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0)!, 16777619)
  return h >>> 0
}

/**
 * מגריל את השאלות של היום מתוך מה שהכיתה למדה. קודם מנושאים שונים, אחר כך מתתי נושאים שונים,
 * ורק כשאין מספיק חוזרים על תת נושא עם שאלה אחרת. מהקלה לקשה.
 */
export function drawDaily(uid: string, day: string, plan: StudyPlan | null): DailyQuestion[] {
  const rng = createRng(hash(`${uid}/${day}`))
  const pool = topics.flatMap((topic) =>
    topic.subtopics
      .filter((s) => isStudied(plan, s.id, day))
      .flatMap((s) => s.templates.map((template) => ({ topicId: topic.id, subtopicId: s.id, template }))),
  )
  const drawn: typeof pool = []
  while (drawn.length < DAILY_LENGTH) {
    const left = pool.filter((p) => !drawn.includes(p))
    if (left.length === 0) break
    const otherSubtopic = left.filter((p) => drawn.every((d) => d.subtopicId !== p.subtopicId))
    const otherTopic = otherSubtopic.filter((p) => drawn.every((d) => d.topicId !== p.topicId))
    const from = [otherTopic, otherSubtopic, left].find((list) => list.length > 0)!
    // קודם תת נושא ואז שאלה, כדי שתת נושא עם הרבה שאלות לא יופיע יותר מאחרים
    const subtopicId = pick(rng, [...new Set(from.map((p) => p.subtopicId))])
    drawn.push(pick(rng, from.filter((p) => p.subtopicId === subtopicId)))
  }
  return drawn
    .sort((a, b) => DIFFICULTIES.indexOf(a.template.difficulty) - DIFFICULTIES.indexOf(b.template.difficulty))
    .map((p) => ({ subtopicId: p.subtopicId, templateId: p.template.id, seed: Math.floor(rng() * 0xffffffff) }))
}
