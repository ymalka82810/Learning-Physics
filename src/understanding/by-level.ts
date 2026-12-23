import type { Difficulty } from '../questions/types'
import type { Item } from './types'

/** בחירה ותרשים באות לפני ציור וניחוש, ואלה לפני מציאת טעות וסידור פתרון */
const DEPTH: Record<Item['kind'], number> = { choice: 0, diagram: 0, graph: 1, guess: 1, number: 1, mistake: 2, order: 2 }

/** שאלות ההבנה של תת נושא מתחלקות בין רמות התרגול שלו, מהפשוטות למורכבות. כל שאלה שייכת לרמה אחת */
export function conceptsAt(items: readonly Item[], levels: readonly Difficulty[], level: Difficulty): Item[] {
  const sorted = [...items].sort((a, b) => DEPTH[a.kind] - DEPTH[b.kind])
  return sorted.filter((_, i) => levels[Math.floor((i * levels.length) / sorted.length)] === level)
}

/** אילו מהן באות לפני השאלה שמספרה at בסבב (מ־0): אחת לפני כל שאלה, ומה שנשאר לפני האחרונה */
export const conceptsBefore = (concepts: readonly Item[], at: number, length: number) =>
  at < length - 1 ? concepts.slice(at, at + 1) : concepts.slice(at)
