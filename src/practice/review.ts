import { findSubtopic } from '../../content/topics'
import { buildQuestion, isClose } from '../questions/engine'
import type { Question } from '../questions/types'
import { findings, hasSections, partLetter, practiceMission, sceneIsOpen, sectionQuestion, sectionsIntro } from '../story/story'
import { type Task, type Work } from '../tasks/tasks'
import { missesOf, slotScore, solutionOpen } from '../tasks/grade'
import { slotQuestion, slotsOf } from '../tasks/slots'
import type { AnswerDoc } from './history'

/** מה שצריך להציג ליד סעיף כדי שיהיה אפשר להבין אותו: הפתיח עם הנתונים, ומה שנמצא בסעיפים שלפניו */
export function sectionContext(templateId: string, seed: number, part: number) {
  const mission = practiceMission(templateId)
  const question = sectionQuestion(mission, part, seed)
  return {
    intro: sectionsIntro(mission, seed),
    known: findings(mission, question.numbers, part).map((f) => ({ ...f, letter: partLetter(templateId, f.at) })),
    sceneOpen: { asking: sceneIsOpen(mission, part), done: sceneIsOpen(mission, part + 1) },
  }
}

/** שאלה שלא הצליחו בה, עם מה שענו */
export interface Mistake {
  key: string
  /** מתי, במילישניות */
  at: number
  /** הנושא, או שם המטלה */
  title: string
  /** חסר בשאלה שמורה כתב */
  subtopicId?: string
  /** באיזה סעיף, בשאלה עם סעיפים. מ־0 */
  part?: number
  /** המטלה והמקום של השאלה בה, כשהטעות ממטלה */
  task?: { id: string; at: number }
  question: Question
  /** null כשפתחו את הפתרון בלי לענות, או כשנגמר הזמן */
  given: number | null
}

/** אותה שאלה, או אותו סעיף, עם מספרים אחרים או שמורים */
export function rebuild(subtopicId: string, templateId: string, seed: number, part: number | null, numbers?: Record<string, number>): Question | null {
  const source = findSubtopic(subtopicId)?.subtopic.templates.find((t) => t.id === templateId)
  if (!source) return null
  if (part === null) return buildQuestion(numbers ? { ...source, numbers: () => numbers } : source, seed)
  const mission = hasSections(templateId) ? practiceMission(templateId) : null
  if (!mission?.sections?.parts[part]) return null
  return sectionQuestion(mission, part, seed)
}

/** מה שלא הצליחו בתשובה שמורה אחת */
export function mistakesIn(doc: AnswerDoc): Mistake[] {
  const title = findSubtopic(doc.subtopicId)?.subtopic.title
  if (!title) return []
  const at = doc.at?.toMillis() ?? 0
  const base = { at, title, subtopicId: doc.subtopicId }
  // גם שאלות שיש רק בתרגול, ולא באף שלב בסיפור
  const mission = hasSections(doc.templateId) ? practiceMission(doc.templateId) : undefined
  if (doc.parts) {
    // שאלה שהסעיפים שלה השתנו מאז לא משוחזרת
    if (doc.parts.length !== mission?.sections?.parts.length) return []
    return doc.parts.flatMap((part, i) => {
      if (part.correct) return []
      const question = rebuild(doc.subtopicId, doc.templateId, doc.seed, i)
      return question ? [{ ...base, key: `${doc.id}/${i}`, part: i, question, given: part.value }] : []
    })
  }
  if (doc.correct) return []
  // שאלה שלמה, או תשובה ישנה של שאלה עם סעיפים, שבה נשמר רק הסעיף האחרון. התשובה הצפויה מבדילה ביניהן
  const whole = rebuild(doc.subtopicId, doc.templateId, doc.seed, null, doc.numbers)
  if (!whole) return []
  const lastIndex = (mission?.sections?.parts.length ?? 0) - 1
  const last = lastIndex >= 0 && !isClose(whole.answer, doc.expected) ? rebuild(doc.subtopicId, doc.templateId, doc.seed, lastIndex) : null
  const section = last && isClose(last.answer, doc.expected) ? last : null
  return [{ ...base, key: doc.id, ...(section && { part: lastIndex }), question: section ?? whole, given: doc.value }]
}

/** מה שלא נפתר במטלות, אחרי שמותר לראות את הפתרון. במטלות ישנות הפתרון כבר הוצג אחרי הניסיון השני */
export function taskMistakes(tasks: Task[], work: Record<string, Work>, now = Date.now()): Mistake[] {
  return tasks.flatMap((task) =>
    task.items.flatMap((item, i) => {
      const mine = work[task.id]
      if (!mine || (!solutionOpen(task, mine, now) && mine.results[i] !== 0)) return []
      return slotsOf(task.items, i).flatMap((slot) => {
        const score = slotScore(task, mine, slot)
        const question = score === 0 && slotQuestion(task.items, slot)
        if (!question) return []
        const miss = missesOf(mine, slot).at(-1)
        return [
          {
            key: `${task.id}/${slot.id}`,
            at: miss?.at ?? task.createdAt?.toMillis() ?? 0,
            title: task.title,
            task: { id: task.id, at: i },
            ...(item.kind === 'site' && { subtopicId: item.subtopicId }),
            question,
            given: miss?.value ?? null,
          },
        ]
      })
    }),
  )
}

export const allMistakes = (docs: AnswerDoc[], tasks: Task[], work: Record<string, Work>) =>
  [...docs.flatMap(mistakesIn), ...taskMistakes(tasks, work)].sort((a, b) => b.at - a.at)
