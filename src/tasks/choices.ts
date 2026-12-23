import { isClose, roundAnswer, showAnswer } from '../questions/engine'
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
 */
export function wrongAnswers(answer: number, numbers: number[], seed: number, known: number[] = []): number[] {
  const pairs = numbers.flatMap((p, i) => numbers.slice(i + 1).flatMap((q) => [p * q, p / q, q / p]))
  const sensible = pairs.filter((n) => n * answer > 0 && Math.abs(n / answer) >= 0.1 && Math.abs(n / answer) <= 10)
  const around = answer === 0 ? [1, 2, 5, 10, -1] : [2, 0.5, 1.5, 0.75, 1.25, 3].map((k) => answer * k)
  const found: number[] = []
  for (const n of [...known, ...shuffle(sensible, seed), ...shuffle(around, seed + 1)].map(roundAnswer)) {
    if (found.length === WRONG) break
    if (Number.isFinite(n) && !near(n, answer) && found.every((f) => !near(f, n))) found.push(n)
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

export const mixed = <T,>(list: T[], seed: number) => shuffle(list, seed)
