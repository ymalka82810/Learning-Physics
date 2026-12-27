import { choiceSeed } from '../../content/extra/chained'
import { groupDigits } from '../questions/engine'
import type { Numbers } from '../questions/types'
import type { Mission } from '../story/mission'
import { MAP_SEED, partLetter, sectionQuestion } from '../story/story'
import type { ChainItem } from '../tasks/chain/types'
import { sectionText, slotsOf } from '../tasks/slots'

/** סעיף שכבר נגמר: מה קרה בו, ומה יצא */
export interface Past {
  /** המקום ב־parts של התשובה הראשונה בסעיף */
  at: number
  letter: string
  lines: string[]
  /** הטקסט בא ממנוע השאלות המתגלגלות */
  chain: boolean
  results: { at: number; text: string; math?: string }[]
}

/** הסעיפים של שאלה מתגלגלת, בצורה שבה מסכי המטלות מציירים אותם */
export function chainItems(mission: Mission, numbers: Numbers) {
  const chain = mission.chain!(numbers)
  return { chain, items: chain.steps.map((s, i): ChainItem => ({ kind: 'chain', seed: choiceSeed(i), step: s, ...(i ? { part: true } : { start: chain.start }) })) }
}

/**
 * כל מה שהיה בשאלה לפני הסעיף שבו התשובה שמספרה before. לא רק מה שהסעיף מצהיר שהוא צריך (uses):
 * זמן של קטע או תוצאה מלפני שני סעיפים נחוצים לפעמים, והתלמיד צריך לראות את כולם.
 */
export function history(mission: Mission, before: number, seed = MAP_SEED): Past[] {
  const { parts } = mission.sections!
  const { numbers } = sectionQuestion(mission, before, seed)
  const chain = mission.chain ? chainItems(mission, numbers) : null
  // בשאלה מתגלגלת יש לסעיף כמה תשובות, ובשאלה רגילה כל תשובה היא סעיף
  const sectionOf = (i: number) => (chain ? parts[i]!.section! : i)
  const past: Past[] = []
  for (let i = 0; i < before && sectionOf(i) < sectionOf(before); i++) {
    const section = sectionOf(i)
    const question = sectionQuestion(mission, i, seed)
    let entry = past.at(-1)
    if (!entry || sectionOf(entry.at) !== section) {
      const lines = chain ? sectionText(chain.items, section) : [question.text]
      entry = { at: i, letter: partLetter(mission.templateId, i), lines, results: [], chain: !!chain }
      past.push(entry)
    }
    // ב״מה אם״ אין סיפור משלו, והתוצאה לבדה הייתה נקראת כאילו זה קרה באמת
    if (chain && chain.chain.steps[section]!.type === 'whatif') entry.lines.push(slotsOf(chain.items, section)[i - entry.at]!.ask)
    const { text, math } = parts[i]!.found(numbers)
    entry.results.push({ at: i, text, math: math && groupDigits(math) })
  }
  return past
}
