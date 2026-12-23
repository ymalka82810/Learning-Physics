import { DIFFICULTIES, type Subtopic } from '../../src/questions/types'
import { extras, stageExtras } from '.'

/** מוסיף לתת נושא את השאלות בסגנון הספר, מהקלה לקשה. הסדר של השאלות הקודמות לא משתנה */
export function withExtras(s: Subtopic): Subtopic {
  const added = [...extras, ...stageExtras].filter((e) => e.subtopicId === s.id).map((e) => e.template)
  return added.length
    ? { ...s, templates: [...s.templates, ...added].sort((a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty)) }
    : s
}
