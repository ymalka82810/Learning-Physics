import { showAnswer } from '../questions/engine'
import { lawOf, quantityOf, showGiven, solveLaw } from './laws'
import type { Question } from '../questions/types'
import { questionOf, type Item, type LawItem, type OwnItem } from './tasks'

/*
 * שאלה בסעיפים: כל סעיף הוא שאלה ברשימה, ו־part אומר שהוא ממשיך את זו שלפניו.
 * סעיף יכול לקחת כמות מהתשובה של סעיף קודם (from), וגם אז נשמר המספר עצמו ב־values.
 */

const LETTERS = 'אבגדהוזחטיכלמנ'

export const isPart = (items: Item[], i: number) => i > 0 && items[i]?.kind === 'own' && !!(items[i] as OwnItem).part

/** המקום של השאלה הפותחת */
export function headOf(items: Item[], i: number) {
  while (isPart(items, i)) i--
  return i
}

const hasParts = (items: Item[], i: number) => isPart(items, i) || isPart(items, i + 1)

/** "3", ובשאלה בסעיפים "3 ב" */
export function numberOf(items: Item[], i: number) {
  const head = headOf(items, i)
  const number = items.slice(0, head + 1).filter((_, j) => !isPart(items, j)).length
  return hasParts(items, i) ? `${number} ${LETTERS[i - head] ?? i - head + 1}׳` : String(number)
}

const indexOfId = (items: Item[], id: string) => items.findIndex((item) => item.kind === 'own' && item.id === id)

/** מה סעיף קודם שווה, כשאפשר להשתמש בו כמספר */
function valueOf(item: Item): number | null {
  if (item.kind === 'own' && item.by === 'words') return null
  return questionOf(item)?.answer ?? null
}

/** הסעיפים שלפני i שאפשר לקחת מהם מספר */
export function sourcesBefore(items: Item[], i: number) {
  return items.slice(headOf(items, Math.max(0, i - 1)), i).flatMap((item, k) => {
    const at = headOf(items, Math.max(0, i - 1)) + k
    const value = valueOf(item)
    return item.kind === 'own' && item.id && value !== null ? [{ id: item.id, at, value }] : []
  })
}

/**
 * מעדכן אחרי כל שינוי ברשימה: מספרים שנלקחו מסעיף קודם מחושבים מחדש,
 * וקישור לסעיף שנמחק או שכבר לא לפניו נמחק, והמספר האחרון נשאר.
 */
export function relink(items: Item[]): Item[] {
  const done: Item[] = []
  for (const [i, original] of items.entries()) {
    // השאלה הראשונה ברשימה לא יכולה להמשיך שאלה אחרת
    const item = i === 0 && original.kind === 'own' && original.part ? withoutPart(original) : original
    if (item.kind !== 'own' || item.by !== 'law' || !item.from) {
      done.push(item)
      continue
    }
    const values = { ...item.values }
    const from: Record<string, string> = {}
    for (const [sign, id] of Object.entries(item.from)) {
      const at = indexOfId(done, id)
      const value = at >= 0 && headOf(items, at) === headOf(items, i) ? valueOf(done[at]!) : null
      if (value === null) continue
      values[sign] = value
      from[sign] = id
    }
    const { from: _, ...rest } = item
    done.push({ ...rest, values, ...(Object.keys(from).length > 0 && { from }) })
  }
  return done
}

const withoutPart = ({ part: _, ...item }: OwnItem) => item as OwnItem

/** במבחן לא מגלים תשובה של סעיף קודם: המספר יורד מהנתונים, ובמקומו כתוב מאיפה לוקחים אותו */
export function hideLinked(items: Item[], i: number): Question | null {
  const item = items[i]!
  const question = questionOf(item)
  if (!question?.math || item.kind !== 'own' || item.by !== 'law' || !item.from) return question
  const law = lawOf(item.law)!
  const links = Object.entries(item.from).filter(([, id]) => indexOfId(items, id) >= 0)
  const hidden = links.map(([sign]) => showGiven(quantityOf(law, sign), item.values[sign]!))
  const notes = links.map(([sign, id]) => {
    const at = indexOfId(items, id)
    return `את ${sign} לוקחים מהתשובה שלכם לסעיף ${LETTERS[at - headOf(items, at)]}׳.`
  })
  return { ...question, math: question.math.filter((line) => !hidden.includes(line)), text: [question.text, ...notes].join(' ') }
}

/** מה הייתה התשובה אילו הסעיפים הקודמים היו כמו שהתלמיד ענה */
function carriedAnswer(items: Item[], answers: Record<string, number>, i: number): number | null {
  const item = items[i]!
  if (item.kind !== 'own' || item.by !== 'law' || !item.from || item.wrong) return null
  const values = { ...item.values }
  for (const [sign, id] of Object.entries(item.from)) {
    const at = indexOfId(items, id)
    const given = answers[at]
    if (at < 0 || given === undefined || (items[at] as OwnItem).by === 'words' || (items[at] as LawItem).wrong) return null
    values[sign] = given
  }
  const law = lawOf(item.law)
  return (law && solveLaw(law, item.find, values)?.value) ?? null
}

/** טעות נגררת: התשובה לא נכונה, אבל היא בדיוק מה שיוצא מהתשובה הקודמת של התלמיד */
export function isCarried(items: Item[], answers: Record<string, number>, i: number): boolean {
  const value = answers[i]
  const carried = carriedAnswer(items, answers, i)
  if (value === undefined || carried === null) return false
  // התשובה שהתקבלה לפי התשובה הקודמת, גם כשהתלמיד עיגל
  return Math.abs(value - carried) <= Math.max(Math.abs(carried) * 0.01, 1e-9) || showAnswer(value) === showAnswer(carried)
}

/** מספר למזהה של סעיף */
export const newId = () => Math.random().toString(36).slice(2, 10)
