import { chapters } from '../../content/story'
import { findSubtopic } from '../../content/topics'
import { buildQuestion } from '../questions/engine'
import { newSeed } from '../questions/random'
import type { Question, Template } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'
import type { Chapter, Mission } from './mission'

export const MAX_STARS = 3

/** כל השלבים לפי סדר המפה */
export const missions: Mission[] = chapters.flatMap((c) => c.missions)

type Progress = Record<string, SubtopicProgress>

/** מי ששיחק כשהיה שלב אחד לתת נושא שמר stars. התפוחים האלה נחשבים בכל השלבים של תת הנושא, כדי שאף אחד לא יחזור אחורה. */
export function starsOf(progress: Progress, { subtopicId, templateId }: Mission) {
  const saved = progress[subtopicId]
  return Math.max(saved?.stages?.[templateId] ?? 0, saved?.stars ?? 0)
}

/** תת נושאים שנוספו למפה אחרי שאנשים כבר התקדמו בה */
const ADDED = new Set(['units-1', 'fall-1', 'fall-2', 'fall-3'])

/** שלב שנוסף מאחורי מי שכבר עבר אותו: הוא פתוח, אבל לא חוסם. עובר אותו מי שיש לו תפוח בשלב ותיק שמעליו */
function isSkippable(progress: Progress, mission: Mission) {
  if (!ADDED.has(mission.subtopicId)) return false
  return missions.slice(missions.indexOf(mission) + 1).some((later) => !ADDED.has(later.subtopicId) && starsOf(progress, later) > 0)
}

const isBehind = (progress: Progress, mission: Mission) => starsOf(progress, mission) > 0 || isSkippable(progress, mission)

/** הפרק שהסתיים עכשיו: בכל השלבים שלו יש תפוח, ולפני רגע עוד לא היה */
export function finishedChapter(before: Progress, after: Progress) {
  const done = (progress: Progress, chapter: Chapter) => chapter.missions.every((m) => isBehind(progress, m))
  return chapters.find((c) => done(after, c) && !done(before, c)) ?? null
}

/** השלב הראשון שעוד צריך לעבור, או null כשעברו את כל המפה */
export const currentMission = (progress: Progress) => missions.find((m) => !isBehind(progress, m)) ?? null

/** שלב פתוח אם כבר עברו אותו או את המקום שלו, או אם הוא הבא בתור */
export const isOpen = (progress: Progress, mission: Mission) =>
  isBehind(progress, mission) || currentMission(progress) === mission

/** כל עזרה מורידה תפוח: רמז, או ניסיון ראשון שגוי. תפוחים של שלב אף פעם לא יורדים. */
export function starsAfter(before: number, result: { correct: boolean; hint: boolean; missed: boolean }) {
  if (!result.correct) return before
  return Math.max(before, MAX_STARS - Number(result.hint) - Number(result.missed))
}

/** התבנית של השלב. בשלבים עם עלילה מלאה השאלה מנוסחת בתוך הסיפור. */
export function missionTemplate(mission: Mission): Template {
  const source = findSubtopic(mission.subtopicId)!.subtopic.templates.find((t) => t.id === mission.templateId)!
  return mission.text ? { ...source, text: mission.text } : source
}

/** שאלה לשלב. previous מונע חזרה על אותם מספרים. */
export function missionQuestion(source: Template, previous?: Question): Question {
  let question = buildQuestion(source, newSeed())
  for (let i = 0; i < 8 && question.text === previous?.text; i++) question = buildQuestion(source, newSeed())
  return question
}
