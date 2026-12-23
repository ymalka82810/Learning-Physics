import { halvesAfterSolution, practiceHalves } from '../game/rules'
import type { Difficulty } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'

export const EMPTY: SubtopicProgress = { answered: 0, correct: 0, recent: '' }

export interface Result {
  correct: boolean
  difficulty: Difficulty
  /** אחרי רמז או בניסיון השני */
  half: boolean
  /** שלב בסיפור. הנקודות שלו לפי התפוחים, ולכן הוא לא נספר כתרגול */
  story?: boolean
  /** החזרה היומית. יש לה נקודות משלה, והיא לא מנצלת את התקרה של התרגול */
  daily?: boolean
}

export function addResult(progress: SubtopicProgress = EMPTY, { correct, difficulty, half, story, daily }: Result): SubtopicProgress {
  const streak = correct ? (progress.streak ?? 0) + 1 : 0
  const practice = practiceHalves(progress)
  const next: SubtopicProgress = {
    ...progress,
    answered: progress.answered + 1,
    correct: progress.correct + (correct ? 1 : 0),
    recent: (progress.recent + (correct ? '1' : '0')).slice(-10),
    practice,
    streak,
    bestStreak: Math.max(progress.bestStreak ?? 0, streak),
  }
  if (correct) {
    const kind = half ? 'hintedWins' : 'wins'
    next[kind] = { ...progress[kind], [difficulty]: (progress[kind]?.[difficulty] ?? 0) + 1 }
    if (daily) next.daily = (progress.daily ?? 0) + (half ? 1 : 2)
    else if (!story) next.practice = { ...practice, [difficulty]: (practice[difficulty] ?? 0) + (half ? 1 : 2) }
  }
  return next
}

/** פתיחת פתרון בתרגול מורידה נקודות */
export function afterSolution(progress: SubtopicProgress = EMPTY, difficulty: Difficulty): SubtopicProgress {
  const practice = practiceHalves(progress)
  return { ...progress, practice: { ...practice, [difficulty]: halvesAfterSolution(practice[difficulty] ?? 0) } }
}

export interface Mastery {
  level: 'none' | 'started' | 'improving' | 'strong'
  label: string
  /** בין 0 ל־1, למד ההתקדמות */
  ratio: number
}

/** שליטה נקבעת לפי עשר התשובות האחרונות, ודורשת לפחות חמש. */
export function mastery(progress: SubtopicProgress = EMPTY): Mastery {
  const count = progress.recent.length
  if (count === 0) return { level: 'none', label: 'עוד לא התחלת', ratio: 0 }
  const right = [...progress.recent].filter((r) => r === '1').length
  const ratio = right / Math.max(count, 5)
  if (count < 5) return { level: 'started', label: 'בתחילת הדרך', ratio }
  if (ratio >= 0.8) return { level: 'strong', label: 'שליטה טובה', ratio }
  if (ratio >= 0.5) return { level: 'improving', label: 'בדרך הנכונה', ratio }
  return { level: 'started', label: 'כדאי לחזק', ratio }
}
