import { G } from '../physics/dynamics'
import { groupDigits, showAnswer } from '../questions/engine'
import { createRng } from '../questions/random'
import type { Choice, Question, Step as Line } from '../questions/types'
import { wrongOptions } from './chain/diagnose'
import { givensOf, leadText, recapText, solve } from './chain/engine'
import type { ChainItem, Solved, Start, Step } from './chain/types'
import { wrongProblem } from './choices'
import { headOf, isPart } from './parts'
import { questionOf, type Item } from './tasks'

/*
 * שדות התשובה של סעיף. בשאלה רגילה יש אחד, ובשאלה בסעיפים יכולים להיות כמה.
 * לפי המזהה של השדה נשמרות התשובות: "3" לשאלה רגילה, ו־"3:v" לגודל אחד בסעיף.
 */
export interface Slot {
  id: string
  at: number
  /** הגודל ששואלים עליו. ריק בשאלה רגילה */
  key: string
  /** בקצרה, לרשימות: ״המהירות בסוף הקטע״ */
  label: string
  /** השאלה המלאה. ריק כשהיא כבר כתובה בשאלה עצמה */
  ask: string
  unit: string
  value: number
  how: Line[]
  choices?: Choice[]
  /** ליד התשובות לבחירה יש גם ״אחר״ */
  other?: boolean
  /** מסמנים כמה מתוך רשימה */
  marks?: string[]
  /** נקודה בגרף שהתלמיד בונה */
  graphAt?: number
}

/** שאלה בסעיפים שלמה, מחושבת, מנקודת המבט של אחד הסעיפים */
export interface Chain {
  head: number
  start: Start
  steps: Step[]
  /** המקום של הסעיף בשאלה, מ־0 */
  index: number
  g: number
  solved: Solved[]
}

const chains = new WeakMap<Item[], Map<string, Omit<Chain, 'index'>>>()

export function chainOf(items: Item[], i: number): Chain | null {
  if (items[i]?.kind !== 'chain') return null
  const head = headOf(items, i)
  const first = items[head] as ChainItem
  if (!first.start) return null
  const g = first.g ?? G
  const saved = chains.get(items) ?? new Map<string, Omit<Chain, 'index'>>()
  chains.set(items, saved)
  const key = `${head}/${g}`
  if (!saved.has(key)) {
    const steps = [first.step]
    for (let j = head + 1; isPart(items, j); j++) steps.push((items[j] as ChainItem).step)
    saved.set(key, { head, start: first.start, steps, g, solved: solve(first.start, steps, g) })
  }
  return { ...saved.get(key)!, index: i - head }
}

/** למה אי אפשר לשלוח את הסעיף, או null */
export const chainProblem = (items: Item[], i: number) => {
  const chain = chainOf(items, i)
  return chain ? chain.solved[chain.index]!.problem : null
}

function choicesOf(chain: Chain, item: ChainItem, k: number): Choice[] | undefined {
  const answer = chain.solved[chain.index]!.answers[k]!
  if (answer.words) return answer.words.map((label, value) => ({ value, label })).filter((c) => c.label.trim())
  if (item.step.mode !== 'choice' || answer.marks) return undefined
  // שינוי בסעיף קודם יכול להפוך תשובה שהמורה כתב לנכונה, ואז חוזרים להצעות של האתר
  const own = item.step.wrong?.[answer.key]
  const wrong = own && !wrongProblem(answer.value, own) ? own : wrongOptions(chain, answer, item.seed + k)
  return [answer.value, ...wrong].sort((p, q) => p - q).map((value) => ({ value, label: showAnswer(value) }))
}

const slots = new WeakMap<Item[], Map<string, Slot[]>>()

/** השדות של סעיף. ריק כשהשאלה כבר לא קיימת באתר */
export function slotsOf(items: Item[], i: number): Slot[] {
  const item = items[i]
  if (!item) return []
  const saved = slots.get(items) ?? new Map<string, Slot[]>()
  slots.set(items, saved)
  const key = `${i}/${G}`
  if (!saved.has(key)) saved.set(key, build(items, i, item))
  return saved.get(key)!
}

function build(items: Item[], i: number, item: Item): Slot[] {
  if (item.kind !== 'chain') {
    const question = questionOf(item)
    return question ? [{ id: String(i), at: i, key: '', label: '', ask: '', unit: question.unit, value: question.answer, how: question.solution, choices: question.choices }] : []
  }
  const chain = chainOf(items, i)
  if (!chain) return []
  return chain.solved[chain.index]!.answers.map((a, k) => ({
    id: `${i}:${a.key}`,
    at: i,
    key: a.key,
    label: a.label,
    ask: a.key === 'words' ? '' : a.ask,
    unit: a.unit,
    value: a.value,
    how: a.how,
    choices: choicesOf(chain, item, k),
    ...(item.step.mode === 'choice' && item.step.other && !a.words && !a.marks && { other: true }),
    marks: a.marks,
    graphAt: a.graphAt,
  }))
}

export const allSlots = (items: Item[]) => items.flatMap((_, i) => slotsOf(items, i))
/** המקום ברשימה, מתוך מזהה של שדה */
export const itemAt = (id: string) => Number(id.split(':')[0])

/** מה שנענה, במילים או כמספר עם יחידה */
export function slotLabel(slot: Slot, value: number): string {
  if (slot.marks) return slot.marks.filter((_, i) => Math.floor(value / 2 ** i) % 2).join(', ') || 'שום דבר'
  const chosen = slot.choices?.find((c) => c.value === value)?.label ?? showAnswer(value)
  return `${chosen}${slot.unit === '°' ? '°' : slot.unit ? ` ${slot.unit}` : ''}`
}

/** סדר התשובות אצל תלמיד אחד. ״אחר״ לא ברשימה, ולכן תמיד נשאר אחרון */
export function shuffled(choices: Choice[], slotId: string, who: string): Choice[] {
  let seed = 7
  for (const letter of `${who}/${slotId}`) seed = (seed * 31 + letter.charCodeAt(0)) >>> 0
  const rng = createRng(seed)
  return choices
    .map((choice) => ({ choice, at: rng() }))
    .sort((p, q) => p.at - q.at)
    .map((p) => p.choice)
}

/** ״ידוע כי״ בראש הסעיף, או ריק */
export function recapOf(items: Item[], i: number): string {
  const chain = chainOf(items, i)
  const step = chain?.steps[chain.index]
  if (!chain || !step?.recap || chain.index === 0) return ''
  // המצב לפני השינוי של הסעיף: סוף הסעיף האחרון שהייתה בו תנועה
  return recapText(chain.start, chain.solved[chain.index - 1]!.after)
}

/** הטקסט של הסעיף: מה קורה, נתון נוסף ושאלה במילים */
export function sectionText(items: Item[], i: number): string[] {
  const chain = chainOf(items, i)
  if (!chain) return []
  const step = chain.steps[chain.index]!
  const solved = chain.solved[chain.index]!
  return [leadText(chain.start, step, solved, chain.index), step.note?.trim() ?? '', step.words?.text.trim() ?? ''].filter(Boolean)
}

/**
 * מה שצריך לזכור מסעיף שכבר עבר: מה קרה בו, הנתונים שנוספו בו ומה שנאמר ב״ידוע כי״. בלי התשובות.
 * own: טקסט שהמורה כתב
 */
export function pastText(items: Item[], i: number): { text: string; own: boolean }[] {
  const chain = chainOf(items, i)
  if (!chain) return []
  const step = chain.steps[chain.index]!
  const own = [step.note?.trim(), step.words?.text.trim()]
  // ב״מה אם״ אין סיפור משלו, ובלי השאלה לא ברור על מה התשובה
  const asked = step.type === 'whatif' ? slotsOf(items, i).map((slot) => slot.ask) : []
  return [recapOf(items, i), ...sectionText(items, i), ...asked].filter(Boolean).map((text) => ({ text, own: own.includes(text) }))
}

/** שאלה אחת מתוך סעיף, שלמה ועומדת בפני עצמה: לתרגול חוזר של טעויות ולקישורי עזרה */
export function slotQuestion(items: Item[], slot: Slot): Question | null {
  const item = items[slot.at]!
  if (item.kind !== 'chain') return questionOf(item)
  const chain = chainOf(items, slot.at)
  if (!chain || slot.marks) return null
  const { start, index, g } = chain
  const before = index > 0 ? recapText(start, chain.solved[index - 1]!.after) : ''
  // מה קרה בסעיפים הקודמים, כי זמן של קטע מלפניהם נחוץ לפעמים. בלי השאלות במילים שלהם
  const earlier = Array.from({ length: index }, (_, k) => slot.at - index + k).flatMap((i) => {
    const past = chainOf(items, i)!
    const step = past.steps[past.index]!
    return [leadText(past.start, step, past.solved[past.index]!, past.index), step.note?.trim() ?? '']
  })
  return {
    templateId: 'own',
    seed: item.seed,
    difficulty: 'medium',
    numbers: {},
    hint: '',
    mistakes: [],
    otherG: [],
    text: groupDigits([start.story, ...givensOf(start, g, chain.steps), ...earlier, before, ...sectionText(items, slot.at), slot.ask].filter(Boolean).join('\n')),
    ...(start.image && { image: start.image }),
    unit: slot.unit,
    answer: slot.value,
    ...(slot.choices && { choices: slot.choices }),
    solution: slot.how,
  }
}

/** השם הקצר של סעיף ברשימות */
export function titleOf(items: Item[], i: number): string {
  const item = items[i]!
  if (item.kind !== 'chain') return questionOf(item)?.text ?? 'שאלה שהוסרה מהאתר'
  return [...sectionText(items, i), ...slotsOf(items, i).map((s) => s.ask)].filter(Boolean).join(' ')
}
