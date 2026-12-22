import { topics } from '../../content/topics'
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'
import { mastery } from './mastery'

/** כמה שאלות יש בסבב */
export const ROUND_LENGTH = 5

/** מה קרה בשאלה עד עכשיו */
export interface Attempt {
  /** התשובות השגויות, לפי הסדר */
  wrong: number[]
  hint: boolean
}
export const NEW_ATTEMPT: Attempt = { wrong: [], hint: false }

/** בכל שאלה שני ניסיונות. השני, או תשובה אחרי רמז, שווה חצי */
export const TRIES = 2
export const isHalf = ({ wrong, hint }: Attempt) => hint || wrong.length > 0

export interface Outcome {
  won: boolean
  points: number
}

/** סבב שנשמר בלשונית, כדי שרענון לא יחליף את השאלה באמצע החישוב */
export interface SavedRound {
  outcomes: Outcome[]
  /** השאלה שעוד לא נגמרה, או null אם צריך לבחור חדשה */
  open: (Attempt & { templateId: string; seed: number }) | null
}

export const roundKey = (uid: string, subtopicId: string, difficulty: Difficulty) => `round/${uid}/${subtopicId}/${difficulty}`

export function loadRound(key: string): SavedRound {
  const saved = sessionStorage.getItem(key)
  return saved ? (JSON.parse(saved) as SavedRound) : { outcomes: [], open: null }
}
export const saveRound = (key: string, round: SavedRound) => sessionStorage.setItem(key, JSON.stringify(round))
export const clearRound = (key: string) => sessionStorage.removeItem(key)

const openSubtopics = () => topics.flatMap((t) => t.subtopics).filter((s) => s.templates.length > 0)

/** מה כדאי לעשות אחרי סבב. null פירושו עוד סבב באותה רמה. */
export function afterRound(subtopicId: string, difficulty: Difficulty, wins: number): { label: string; path: string } | null {
  if (wins <= ROUND_LENGTH / 2) return { label: 'לחזור להסבר', path: `practice/${subtopicId}/learn` }
  if (wins < ROUND_LENGTH - 1) return null
  const all = openSubtopics()
  const at = all.findIndex((s) => s.id === subtopicId)
  const harder = DIFFICULTIES.slice(DIFFICULTIES.indexOf(difficulty) + 1).find((d) =>
    all[at]?.templates.some((t) => t.difficulty === d),
  )
  if (harder) return { label: `לעלות לרמה ${DIFFICULTY_NAMES[harder]}`, path: `practice/${subtopicId}/${harder}` }
  const next = all[at + 1]
  return next ? { label: `לנושא הבא: ${next.title}`, path: `practice/${next.id}/learn` } : null
}

/** הנושא הראשון שעוד לא התחילו, חוץ מהנושא שכבר מוצג */
export function nextSubtopic(progress: Record<string, SubtopicProgress>, except?: string) {
  return openSubtopics().find((s) => s.id !== except && mastery(progress[s.id]).level === 'none') ?? null
}
