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
  /** בתרגול עם סעיפים: החלק מהשאלה שנפתר, בין 0 ל־1. הנקודות לפיו, גם כשרוב השאלה לא נפתר */
  share?: number
  /** מבחן לדוגמה. נספר בסטטיסטיקה, ולא נותן נקודות תרגול */
  exam?: boolean
  /** החזרה היומית. יש לה נקודות משלה, והיא לא מנצלת את התקרה של התרגול */
  daily?: boolean
}

export function addResult(progress: SubtopicProgress = EMPTY, { correct, difficulty, half, story, exam, share, daily }: Result): SubtopicProgress {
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
  }
  const halves = share !== undefined ? share * 2 : !correct ? 0 : half ? 1 : 2
  if (daily && halves > 0) next.daily = (progress.daily ?? 0) + halves
  else if (!story && !exam && halves > 0) next.practice = { ...practice, [difficulty]: (practice[difficulty] ?? 0) + halves }
  return next
}

/** פתיחת פתרון בתרגול מורידה נקודות. part הוא החלק של הסעיף מהשאלה */
export function afterSolution(progress: SubtopicProgress = EMPTY, difficulty: Difficulty, part = 1): SubtopicProgress {
  const practice = practiceHalves(progress)
  return { ...progress, practice: { ...practice, [difficulty]: halvesAfterSolution(practice[difficulty] ?? 0, part) } }
}

/** הניסיון שמספרו run בשלב התחיל להיספר. קריאה חוזרת באותו ניסיון לא משנה כלום */
export const countTry = (progress: SubtopicProgress = EMPTY, templateId: string, run: number): SubtopicProgress => ({
  ...progress,
  tries: { ...progress.tries, [templateId]: Math.max(progress.tries?.[templateId] ?? 0, run + 1) },
})

export const addUnderstood = (progress: SubtopicProgress = EMPTY, firstTry: boolean): SubtopicProgress => ({
  ...progress,
  understood: ((progress.understood ?? '') + (firstTry ? '1' : '0')).slice(-10),
})

/** הטעויות בתשובות האחרונות, מהשאלות ומשאלות ההבנה יחד */
export function mistakes(progress: SubtopicProgress = EMPTY) {
  const all = progress.recent + (progress.understood ?? '')
  return { wrong: [...all].filter((r) => r === '0').length, total: all.length }
}

/** תת נושא להשלמה: לפחות שתי טעויות, והן לפחות 40% מהתשובות האחרונות */
export function isWeak(progress: SubtopicProgress = EMPTY) {
  const { wrong, total } = mistakes(progress)
  return wrong >= 2 && wrong * 5 >= total * 2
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
