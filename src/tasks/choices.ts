import { groupDigits, isClose, parseAnswer, roundAnswer, showAnswer } from '../questions/engine'
import { createRng } from '../questions/random'

/** כמה תשובות שגויות יש בשאלה אמריקאית */
export const WRONG = 3

function shuffle<T>(list: T[], seed: number): T[] {
  const rng = createRng(seed)
  return list
    .map((item) => ({ item, at: rng() }))
    .sort((p, q) => p.at - q.at)
    .map((p) => p.item)
}

const near = (p: number, q: number) => Math.abs(p - q) <= Math.max(Math.abs(p), Math.abs(q)) * 0.05 || showAnswer(p) === showAnswer(q)

/**
 * תשובות שגויות שנראות הגיוניות: קודם טעויות מוכרות, אחר כך מה שיוצא מפעולה לא נכונה על אותם מספרים,
 * ובסוף מספרים קרובים. אף אחת לא קרובה מדי לתשובה הנכונה או לאחרת.
 * accepted: תשובות נוספות שמתקבלות, למשל לפי g אחר.
 */
export function wrongAnswers(answer: number, numbers: number[], seed: number, known: number[] = [], accepted: number[] = []): number[] {
  const pairs = numbers.flatMap((p, i) => numbers.slice(i + 1).flatMap((q) => [p * q, p / q, q / p]))
  const sensible = pairs.filter((n) => n * answer > 0 && Math.abs(n / answer) >= 0.1 && Math.abs(n / answer) <= 10)
  const around = answer === 0 ? [1, 2, 5, 10, -1] : [2, 0.5, 1.5, 0.75, 1.25, 3].map((k) => answer * k)
  const found: number[] = []
  for (const n of [...known, ...shuffle(sensible, seed), ...shuffle(around, seed + 1)].map(roundAnswer)) {
    if (found.length === WRONG) break
    if (Number.isFinite(n) && ![answer, ...accepted].some((right) => near(n, right)) && found.every((f) => !near(f, n))) found.push(n)
  }
  return found
}

/** מה לא בסדר בתשובות השגויות שהמורה כתב, או null */
export function wrongProblem(answer: number, wrong: (number | null)[]): string | null {
  if (wrong.some((n) => n === null)) return 'צריך למלא את שלוש התשובות השגויות.'
  const all = wrong as number[]
  if (all.some((n) => isClose(n, answer) || showAnswer(n) === showAnswer(answer))) return 'אחת התשובות השגויות קרובה מדי לתשובה הנכונה.'
  if (new Set(all.map(showAnswer)).size < all.length) return 'שתי תשובות שגויות זהות.'
  return null
}

/** ״25 m/s״ או ״-3״: מספר, ואחריו יחידה אם יש. null כשהתשובה במילים */
export function numberAnswer(text: string): { value: number; unit: string } | null {
  const found = /^\s*([-−]?\d[\d,]*(?:\.\d+)?)(\s*(?:[^\d\s/.,:*^+\-−=×].*)?)$/.exec(text)
  const value = found ? parseAnswer(found[1]!) : null
  return value === null ? null : { value, unit: found![2]!.trimEnd() }
}

/**
 * שאלה שהמורה כתב, שהתשובה הנכונה בה היא מספר: ממלאים את השדות הריקים בתשובות שגויות עם אותה יחידה,
 * ומסדרים את המספרים מהקטן לגדול, כדי שהנכונה לא תהיה תמיד ראשונה. מה שהמורה כתב נשאר.
 */
export function completeOptions(options: string[], right: number, numbers: number[], seed: number): { options: string[]; right: number } | null {
  const correct = numberAnswer(options[right] ?? '')
  if (!correct) return null
  const written = options.map((text) => text.trim()).filter(Boolean)
  const taken = written.flatMap((text) => numberAnswer(text)?.value ?? [])
  const wanted = WRONG + 1 - written.length
  if (wanted <= 0) return null
  // כמה הצעות יותר מהנדרש, כי חלקן קרובות למה שכבר כתוב
  const spare = [4, 0.25, 0.6, 1.75, 2.5].map((k) => (correct.value === 0 ? k * 4 : correct.value * k))
  const more: number[] = []
  for (const n of [...wrongAnswers(correct.value, numbers, seed), ...spare].map(roundAnswer)) {
    if (more.length < wanted && !near(n, correct.value) && [...taken, ...more].every((old) => !near(old, n))) more.push(n)
  }
  const all = [...written, ...more.map((n) => `${groupDigits(showAnswer(n))}${correct.unit}`)]
  const sorted = all.every(numberAnswer) ? [...all].sort((p, q) => numberAnswer(p)!.value - numberAnswer(q)!.value) : all
  return { options: sorted, right: sorted.indexOf(options[right]!.trim()) }
}

export const mixed = <T,>(list: T[], seed: number) => shuffle(list, seed)
