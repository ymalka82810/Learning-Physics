import type { SubtopicProgress } from '../shared/types'

export const EMPTY: SubtopicProgress = { answered: 0, correct: 0, recent: '' }

export function addResult(progress: SubtopicProgress = EMPTY, correct: boolean): SubtopicProgress {
  return {
    answered: progress.answered + 1,
    correct: progress.correct + (correct ? 1 : 0),
    recent: (progress.recent + (correct ? '1' : '0')).slice(-10),
  }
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
