import { isClose, showAnswer } from '../questions/engine'
import type { Question } from '../questions/types'
import { isClosed } from './deadline'
import { isDone, labelOf, questionOf, type Item, type Task, type Work } from './tasks'

/** גם תשובה לפי g אחר מתקבלת, כי הציון מחושב במכשיר של מי שקורא אותו, ולאו דווקא עם אותו g */
const isRight = (question: Question, value: number) => isClose(value, question.answer) || question.otherG.some((o) => isClose(value, o.value))

/** האם value, שניתן בזמן at, הוא התשובה הנכונה לשאלה כפי שהיא היום */
export function rightAnswer(item: Item, value: number, at: number) {
  const question = questionOf(item)
  if (!question) return true
  // בתשובות במילים נשמר מקום ברשימה, ואם השאלה תוקנה אחר כך המקום מתייחס לרשימה הקודמת
  if (item.kind === 'own' && item.by === 'words' && item.fixed && at < item.fixed) return item.was?.[value] === item.options[0]
  return isRight(question, value)
}

/** מה נענה, במילים. גם למי שענה לפני שהתשובות תוקנו */
export function givenLabel(item: Item, value: number, at: number) {
  if (item.kind === 'own' && item.by === 'words' && item.fixed && at < item.fixed) return item.was?.[value] ?? showAnswer(value)
  const question = questionOf(item)
  return question ? labelOf(question, value) : showAnswer(value)
}

/**
 * הניקוד על שאלה, בחצאים, או undefined כשעוד לא ענו.
 * תיקון של המורה רק מעלה: מי שנפסל וענה את מה שנכון אחרי התיקון מקבל את השאלה, ומי שקיבל לא מאבד.
 */
export function pointsOf(task: Pick<Task, 'items'>, work: Work | undefined, i: number): number | undefined {
  const result = work?.results[i]
  const item = task.items[i]
  if (result === undefined || result > 0 || !item || item.kind !== 'own' || !item.fixed) return result
  return work!.misses.some((m) => m.question === i && rightAnswer(item, m.value, m.at)) ? 2 : result
}

export const rightCount = (task: Pick<Task, 'items'>, work: Work | undefined) => task.items.filter((_, i) => (pointsOf(task, work, i) ?? 0) > 0).length

/** ציון מ־0 עד 100. שאלה שנפתרה אחרי רמז או טעות שווה חצי, ושאלה בלי תשובה שווה אפס */
export const gradeOf = (task: Pick<Task, 'items'>, work: Work | undefined) =>
  Math.round((task.items.reduce((sum, _, i) => sum + (pointsOf(task, work, i) ?? 0), 0) / (task.items.length * 2)) * 100)

/** הציון, כשהוא כבר סופי: כל השאלות נענו, או שהזמן נגמר. null לפני כן */
export const finalGrade = (task: Task, work: Work | undefined, now: number) => (isDone(task, work) || isClosed(task, now) ? gradeOf(task, work) : null)
