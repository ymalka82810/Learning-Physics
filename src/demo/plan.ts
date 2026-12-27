import { addResult, EMPTY } from '../practice/mastery'
import { hasSections, MAX_STARS, missions, missionQuestion } from '../story/story'
import type { DayActivity, SubtopicProgress } from '../shared/types'

/*
 * מה קורה לתלמידים של הכיתה לדוגמה ביום אחד. הכול נגזר מהשם ומהתאריך, בלי הגרלה אמיתית,
 * כדי שאפשר יהיה לבדוק, וכדי שאותו יום לא ייראה אחרת בכל פעם.
 */

export interface Pupil {
  id: string
  name: string
  /** כמה מהימים מתרגלים, בין 0 ל־1 */
  keen: number
  /** כמה שלבים ביום כזה */
  pace: number
  /** הסיכוי להצליח בלי עזרה */
  skill: number
  /** אחרי כמה דקות מגישים מטלה. null: לא מגישים */
  delay: number | null
}

export const PUPILS: Pupil[] = [
  { id: 'demo-noa', name: 'נועה (לדוגמה)', keen: 0.9, pace: 3, skill: 0.9, delay: 2 },
  { id: 'demo-itay', name: 'איתי (לדוגמה)', keen: 0.7, pace: 2, skill: 0.75, delay: 60 },
  { id: 'demo-tamar', name: 'תמר (לדוגמה)', keen: 0.6, pace: 2, skill: 0.8, delay: 15 },
  { id: 'demo-omer', name: 'עומר (לדוגמה)', keen: 0.5, pace: 2, skill: 0.55, delay: 60 * 24 },
  { id: 'demo-maya', name: 'מאיה (לדוגמה)', keen: 0.45, pace: 1, skill: 0.65, delay: 60 * 30 },
  { id: 'demo-dani', name: 'דני (לדוגמה)', keen: 0.2, pace: 1, skill: 0.4, delay: null },
]

/** אותו קלט נותן תמיד אותו מספר בין 0 ל־1 */
export function chance(...parts: (string | number)[]) {
  let h = 2166136261
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32
}

export interface DayResult {
  progress: Record<string, SubtopicProgress>
  /** מתי תרגלו באותו יום. ריק כשלא תרגלו */
  hours: DayActivity
  /** השלבים שנפתרו, מהראשון לאחרון */
  solved: { templateId: string; subtopicId: string; correct: boolean; hint: boolean }[]
}

/** יום אחד של תלמיד: ממשיך בסיפור לפי הסדר, ומדי פעם מתרגל */
export function studyDay(pupil: Pupil, day: string, before: Record<string, SubtopicProgress>): DayResult {
  const result: DayResult = { progress: before, hours: {}, solved: [] }
  if (chance(pupil.id, day, 'active') >= pupil.keen) return result
  const progress = { ...before }
  const open = missions.filter((m) => !m.bonus && !progress[m.subtopicId]?.stages?.[m.templateId])
  const count = 1 + Math.floor(chance(pupil.id, day, 'count') * pupil.pace)
  for (const mission of open.slice(0, count)) {
    const { subtopicId, templateId } = mission
    const hint = chance(pupil.id, templateId, 'hint') > pupil.skill
    const missed = chance(pupil.id, templateId, 'miss') > pupil.skill
    const stars = MAX_STARS - Number(hint) - Number(missed)
    const difficulty = missionQuestion(mission).difficulty
    // מי שטעה בניסיון הראשון רואה את זה באחוזי ההצלחה, ואז מצליח
    const before = progress[subtopicId] ?? EMPTY
    const start = missed ? addResult(before, { correct: false, difficulty, half: false, story: true }) : before
    const next = addResult(start, { correct: true, difficulty, half: hint || missed, story: true })
    progress[subtopicId] = {
      ...next,
      stages: { ...next.stages, [templateId]: stars },
      tries: { ...next.tries, [templateId]: 1 + Number(missed) },
      // בשלב עם סעיפים הנקודות לפי החלק שנפתר
      ...(hasSections(templateId) && { sections: { ...next.sections, [templateId]: stars / MAX_STARS } }),
    }
    if (missed) result.solved.push({ templateId, subtopicId, correct: false, hint: false })
    result.solved.push({ templateId, subtopicId, correct: true, hint })
  }
  if (result.solved.length === 0) return result
  const hour = 16 + Math.floor(chance(pupil.id, day, 'hour') * 6)
  result.progress = progress
  const right = result.solved.filter((s) => s.correct).length
  result.hours = { [hour]: { minutes: 6 * right, answered: result.solved.length, correct: right } }
  return result
}

/** מה כתוב בצ'אט של הכיתה לדוגמה, לפי הסדר */
export const LINES = [
  'הצלחתי את השלב עם הגשר!',
  'מישהו הבין איך קוראים את השיפוע בגרף?',
  'כן, זה פשוט השינוי במקום חלקי הזמן.',
  'יש עוד זמן להגיש את המטלה?',
  'התפוח השלישי ממש קשה להשגה.',
  'עשיתי את החזרה היומית, ממליץ.',
  'למה יוצאת לי תאוצה שלילית?',
  'כי המהירות קטנה. זה בסדר גמור.',
]
