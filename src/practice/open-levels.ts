import { DIFFICULTIES, type Difficulty } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'
import type { Subtopic } from '../questions/types'

/** כמה שאלות צריך להצליח ברמה כדי שהרמה הבאה תיפתח */
export const WINS_TO_OPEN = 3

export const levelsOf = (subtopic: Subtopic) => DIFFICULTIES.filter((d) => subtopic.templates.some((t) => t.difficulty === d))

const winsAt = (progress: SubtopicProgress | undefined, d: Difficulty) => (progress?.wins?.[d] ?? 0) + (progress?.hintedWins?.[d] ?? 0)

/**
 * הרמות שכבר פתוחות, לפי הסדר. הראשונה תמיד, וכל רמה נוספת אחרי שהצליחו מספיק בקודמת לה.
 * רמה שכבר הצליחו בה נשארת פתוחה, גם אצל מי שתרגל לפני שהיו נעילות.
 */
export function openLevels(levels: readonly Difficulty[], progress: SubtopicProgress | undefined): Difficulty[] {
  const reached = levels.findLastIndex((d, i) => i === 0 || winsAt(progress, d) > 0 || winsAt(progress, levels[i - 1]!) >= WINS_TO_OPEN)
  return levels.slice(0, reached + 1)
}
