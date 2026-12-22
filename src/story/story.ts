import { chapters } from '../../content/story'
import { findSubtopic } from '../../content/topics'
import { buildQuestion } from '../questions/engine'
import { newSeed } from '../questions/random'
import type { Question, Template } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'
import type { Chapter, Mission } from './mission'

export const MAX_STARS = 3

/** כל המשימות לפי סדר הסיפור */
export const missions: Mission[] = chapters.flatMap((c) => c.missions)

type Progress = Record<string, SubtopicProgress>

export const starsOf = (progress: Progress, subtopicId: string) => progress[subtopicId]?.stars ?? 0

/** הפרק שהסתיים עכשיו: בכל המשימות שלו יש כוכב, ולפני רגע עוד לא היה */
export function finishedChapter(before: Progress, after: Progress) {
  const done = (progress: Progress, chapter: Chapter) =>
    chapter.missions.length > 0 && chapter.missions.every((m) => starsOf(progress, m.subtopicId) > 0)
  return chapters.find((c) => done(after, c) && !done(before, c)) ?? null
}

/** המשימה הראשונה שעוד אין בה כוכב, או null כשסיימו את הסיפור */
export const currentMission = (progress: Progress) => missions.find((m) => starsOf(progress, m.subtopicId) === 0) ?? null

/** משימה פתוחה אם כבר סיימו אותה, או אם היא הבאה בתור */
export const isOpen = (progress: Progress, subtopicId: string) =>
  starsOf(progress, subtopicId) > 0 || currentMission(progress)?.subtopicId === subtopicId

/**
 * כוכב ראשון: סיימו את המשימה. שני: בניסיון הראשון ובלי רמז. שלישי: פתרו גם את האתגר.
 * האתגר נפתח אחרי שני כוכבים. כוכבים אף פעם לא יורדים.
 */
export function starsAfter(before: number, result: { challenge: boolean; correct: boolean; half: boolean }) {
  if (!result.correct) return before
  return Math.max(before, result.challenge ? MAX_STARS : result.half ? 1 : 2)
}

/** התבנית של המשימה. האתגר הוא השאלה הקשה של אותו תת נושא. */
export function missionTemplate(mission: Mission, challenge: boolean): Template {
  const { templates } = findSubtopic(mission.subtopicId)!.subtopic
  if (challenge) return templates.find((t) => t.difficulty === 'hard')!
  return { ...templates.find((t) => t.id === mission.templateId)!, text: mission.text }
}

/** שאלה למשימה. previous מונע חזרה על אותם מספרים. */
export function missionQuestion(source: Template, previous?: Question): Question {
  let question = buildQuestion(source, newSeed())
  for (let i = 0; i < 8 && question.text === previous?.text; i++) question = buildQuestion(source, newSeed())
  return question
}
