import { chapters } from '../../content/story'
import type { Chapter, Mission } from './mission'

/*
 * תת־העולם של פרק: שרשראות הבונוס שלו, מחוץ לדרך הראשית. במפה יש להן כניסה אחת.
 * שלבי ההבנה (★) הם לא חלק מזה, והם נשארים בצד הדרך.
 */

export const worldStages = (chapter: Chapter): Mission[] => chapter.missions.filter((m) => m.bonus)

/** בפרק הראשון אלה הכלים המתמטיים, ובשאר אתגרים לתלמידים חזקים */
export const worldName = (chapter: Chapter) =>
  worldStages(chapter).every((m) => m.subtopicId.startsWith('math-')) ? 'עולם המתמטיקה' : 'עולם האתגרים'

/** העולם שבו נמצא השלב: המספר שלו (מ־1), ומקום השלב בתוכו (מ־1). null לשלב מהדרך הראשית */
export function worldOf(id: string) {
  for (const [i, chapter] of chapters.entries()) {
    const at = worldStages(chapter).findIndex((m) => m.templateId === id)
    if (at >= 0) return { number: i + 1, place: at + 1, name: worldName(chapter), path: `story/world/${i + 1}` }
  }
  return null
}
