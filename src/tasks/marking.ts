import { G_OPTIONS } from '../physics/dynamics'
import { isClose } from '../questions/engine'
import { signNote, type Asked } from '../questions/sign'
import { diagnose, nearly, otherGravity, plainSlip, RIGHT, ROUND, rounded, UNKNOWN, close, type Found } from './chain/diagnose'
import { givensOf, leadText } from './chain/engine'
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
  found.kind === 'right' || found.kind === 'round' || (found.kind === 'carried' && rules.carried !== 'deduct') || (found.kind === 'otherG' && rules.anyG) || found.kind === 'sign' ? 1 : 0

/** מה נשאל ומה התלמיד רואה, כדי לדעת אם השאלה קבעה כיוון */
function askedOf(items: Item[], slot: Slot): { asked: Asked; expected: number } | null {
  if (slot.marks || slot.choices) return null
  const item = items[slot.at]!
  if (item.kind === 'chain') {
    const { start, steps, solved, index, g } = chainOf(items, slot.at)!
    const answer = solved[index]!.answers.find((a) => a.key === slot.key)!
    if (answer.words || answer.marks) return null
    const told = steps.slice(0, index + 1).map((step, i) => leadText(start, step, solved[i]!, i))
    return { asked: { ask: answer.ask, context: [start.story, ...givensOf(start, g, steps), ...told].join('\n'), unit: answer.unit }, expected: answer.value }
  }
  if (item.kind === 'own' && item.by === 'words') return null
  const question = questionOf(item)!
  return { asked: { ask: question.text, context: question.text, unit: question.unit }, expected: question.answer }
}

/** תשובה שנפסלה רק בגלל הסימן, כשהשאלה לא קבעה כיוון */
function bySign(items: Item[], slot: Slot, mine: number, rules: Rules): Found | null {
  const found = askedOf(items, slot)
  const note = found && signNote(found.asked, mine, found.expected, (rules.tolerance ?? 1) / 100)
  return note ? { kind: 'sign', teacher: 'המספר נכון, עם סימן אחר. השאלה לא קבעה כיוון, ולכן ניתן ניקוד.', student: note } : null
}

/** undefined כשלא ענו. at: מתי ענו, במילישניות, בשביל שאלה שתוקנה אחרי השליחה */
export function verdictOf(items: Item[], slot: Slot, answers: Answers, rules: Rules, at = Infinity): Verdict | undefined {
  if (answers[slot.id] === undefined) return undefined
  const checked = check(items, slot, answers, rules, at)
  const found = credit(checked, rules) ? checked : (bySign(items, slot, answers[slot.id]!, rules) ?? checked)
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
