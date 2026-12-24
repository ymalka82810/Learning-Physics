import { G_OPTIONS } from '../physics/dynamics'
import { isClose } from '../questions/engine'
import { diagnose, nearly, otherGravity, plainSlip, RIGHT, ROUND, rounded, UNKNOWN, close, type Found } from './chain/diagnose'
import { rightAnswer } from './grade'
import { isCarried } from './parts'
import { chainOf, itemAt, slotsOf, type Slot } from './slots'
import { questionOf, type Item } from './tasks'

/*
 * בדיקת התשובות של תלמיד אחד. אותו קוד רץ אצל התלמיד ואצל המורה.
 */

/** תשובות לפי מזהה של שדה */
export type Answers = Record<string, number>

export interface Rules {
  /** טעות נגררת מורידה ניקוד. בלי זה היא לא מורידה */
  carried?: 'deduct'
  /** כמה אחוזים מותר לסטות. בלי זה אחוז אחד */
  tolerance?: number
  /** במטלה כל תלמיד מחשב עם ה־g שבחר, ולכן כולם מתקבלים */
  anyG?: boolean
}

export interface Verdict extends Found {
  /** כמה מהניקוד של השדה, 0 עד 1 */
  points: number
}

function check(items: Item[], slot: Slot, answers: Answers, rules: Rules, at: number): Found {
  const mine = answers[slot.id]!
  const tolerance = (rules.tolerance ?? 1) / 100
  const item = items[slot.at]!
  if (item.kind === 'chain') {
    const chain = chainOf(items, slot.at)!
    const answer = chain.solved[chain.index]!.answers.find((a) => a.key === slot.key)!
    // רק מה שענו באותה שאלה, והסעיפים שלה נספרים מ־0
    const given = Object.fromEntries(
      Object.entries(answers).flatMap(([id, value]) => {
        const i = itemAt(id) - chain.head
        return i >= 0 && i <= chain.index && id.includes(':') ? [[`${i}:${id.slice(id.indexOf(':') + 1)}`, value]] : []
      }),
    )
    return diagnose(chain, answer, mine, given, tolerance)
  }
  const question = questionOf(item)!
  const words = item.kind === 'own' && item.by === 'words'
  if (rightAnswer(item, mine, at)) return RIGHT
  if (item.kind === 'site' && item.g !== undefined) {
    // כשהמורה קבע g השאלה לא מכירה ערכים אחרים, ולכן מחשבים אותם כאן
    const other = G_OPTIONS.find((g) => g !== item.g && isClose(mine, questionOf({ ...item, g, american: false })!.answer))
    if (other) return otherGravity(other, item.g)
  }
  if (words) return { ...UNKNOWN, teacher: 'תשובה לא נכונה.' }
  if (rounded(mine, question.answer) || close(mine, question.answer, tolerance)) return ROUND
  if (isCarried(items, answers, slot.at)) return { kind: 'carried', teacher: 'טעות נגררת: החישוב נכון, לפי התשובה הקודמת.', student: 'הדרך כאן נכונה, אבל המספר שלקחתם מהסעיף הקודם לא נכון.' }
  const known = question.mistakes.find((m) => isClose(mine, m.value))
  if (known) return { kind: 'slip', teacher: known.explain, student: known.explain }
  return plainSlip(mine, question.answer, question.unit) ?? (close(mine, question.answer, 0.05) ? nearly(mine, question.answer) : UNKNOWN)
}

const credit = (found: Found, rules: Rules) =>
  found.kind === 'right' || found.kind === 'round' || (found.kind === 'carried' && rules.carried !== 'deduct') || (found.kind === 'otherG' && rules.anyG) ? 1 : 0

/** undefined כשלא ענו. at: מתי ענו, במילישניות, בשביל שאלה שתוקנה אחרי השליחה */
export function verdictOf(items: Item[], slot: Slot, answers: Answers, rules: Rules, at = Infinity): Verdict | undefined {
  if (answers[slot.id] === undefined) return undefined
  const found = check(items, slot, answers, rules, at)
  return { ...found, points: credit(found, rules) }
}

/** הניקוד שהמורה קבע ביד, לפי מזהה של שדה */
export type Marks = Record<string, number>

/** הניקוד על סעיף, 0 עד 1. מתחלק שווה בין השדות. שאלה שהוסרה מהאתר לא נחשבת נגד התלמיד */
export function itemPoints(items: Item[], i: number, points: (slot: Slot) => number): number {
  const slots = slotsOf(items, i)
  return slots.length ? slots.reduce((sum, slot) => sum + points(slot), 0) / slots.length : 1
}

/** ציון 0 עד 100. לכל סעיף אותו משקל */
export const gradeFrom = (items: Item[], points: (slot: Slot) => number) =>
  items.length ? Math.round((items.reduce((sum, _, i) => sum + itemPoints(items, i, points), 0) / items.length) * 100) : 0
