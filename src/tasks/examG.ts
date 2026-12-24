import { G_OPTIONS, withG } from '../physics/dynamics'
import { buildQuestion } from '../questions/engine'
import { findSubtopic } from '../../content/topics'
import { wrongAnswers, wrongProblem } from './choices'
import { usesG } from './chain/engine'
import { GRAVITY } from './laws'
import { relink } from './parts'
import { chainOf } from './slots'
import { questionOf, type Item } from './tasks'

/*
 * במבחן המורה קובע את g לכולם. הוא נשמר בכל שאלה מהאתר, ולכן גם הציון, הדוח והתצוגה מחושבים לפיו בכל מכשיר.
 * בשאלה שהמורה כתב g הוא אחד הנתונים, וכתוב בה במפורש.
 */

/** רושם את g בשאלות מהאתר ובשאלות בסעיפים */
export const stampG = (items: Item[], g: number): Item[] => items.map((item) => (item.kind === 'own' ? item : { ...item, g }))

/** המורה החליף את g: גם שאלות שכתב עם ה־g הקודם מתעדכנות. g אחר, למשל של הירח, נשאר */
export function changeG(items: Item[], from: number, to: number): Item[] {
  const next = relink(items.map((item) => (item.kind === 'own' && item.by === 'law' && item.values[GRAVITY] === from ? { ...item, values: { ...item.values, [GRAVITY]: to } } : item)))
  // התשובה זזה מעט, ותשובה שגויה באמריקאית יכולה להתקרב אליה מדי
  return next.map((item) => {
    if (item.kind !== 'own' || item.by !== 'law' || !item.wrong) return item
    const answer = questionOf(item)?.answer
    if (answer === undefined || !wrongProblem(answer, item.wrong)) return item
    return { ...item, wrong: wrongAnswers(answer, Object.values(item.values), item.seed) }
  })
}

/** האם התשובות במבחן תלויות ב־g. במבחן על מהירות בלבד אין מה להזהיר */
export const needsG = (items: Item[], g: number) =>
  items.some((item, i) => {
    if (item.kind === 'chain') return !!item.start && usesG(item.start, chainOf(items, i)?.steps)
    if (item.kind === 'own') return item.by === 'law' && item.values[GRAVITY] === g
    const source = findSubtopic(item.subtopicId)?.subtopic.templates.find((t) => t.id === item.templateId)
    if (!source) return false
    const [first, ...rest] = G_OPTIONS.map((option) => withG(option, () => buildQuestion(source, item.seed)))
    return rest.some((q) => q.answer !== first!.answer || q.text !== first!.text)
  })
