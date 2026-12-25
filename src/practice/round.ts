import { topics } from '../../content/topics'
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../questions/types'

/** כמה שאלות יש בסבב. בכל שאלה כמה סעיפים */
export const ROUND_LENGTH = 3

/** שאלה עם סעיפים נחשבת הצלחה כשהושגה לפחות חצי מהשאלה, לפי משקלי הסעיפים */
export const isWin = (share: number) => share >= 0.5 - 1e-9

/** מה קרה בשאלה עד עכשיו */
export interface Attempt {
  /** התשובות השגויות, לפי הסדר */
  wrong: number[]
  hint: boolean
}
export const NEW_ATTEMPT: Attempt = { wrong: [], hint: false }

/** בכל שאלה שני ניסיונות. השני, או תשובה אחרי רמז, שווה פחות */
export const TRIES = 2
export const isHalf = ({ wrong, hint }: Attempt) => hint || wrong.length > 0

export interface Outcome {
  won: boolean
  points: number
  /** בסעיף של שאלה: מה ענו ואם נעזרו ברמז, כדי לשמור אותו כשהשאלה נגמרת */
  value?: number | null
  hint?: boolean
  /** לפני התשובה הנכונה ענו אותה ביחידות אחרות */
  units?: boolean
}

/** סבב שנשמר בלשונית. שאלה שיצאו ממנה באמצע לא ממשיכים (untouched) */
export interface SavedRound {
  outcomes: Outcome[]
  /** השאלה שעוד לא נגמרה, או null אם צריך לבחור חדשה */
  open: OpenQuestion | null
}

export interface OpenQuestion extends Attempt {
  templateId: string
  seed: number
  /** בסיפור: כמה ניסיונות היו לפני זה */
  run?: number
  /** בתרגול: הסעיפים שכבר נגמרו בשאלה הזאת */
  sections?: Outcome[]
}

export const roundKey = (uid: string, subtopicId: string, difficulty: Difficulty) => `round/${uid}/${subtopicId}/${difficulty}`

export function loadRound(key: string): SavedRound {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as SavedRound | null
    if (Array.isArray(saved?.outcomes)) return saved
  } catch {
    // מה שנשמר פגום, ומתחילים מחדש
  }
  return { outcomes: [], open: null }
}
export const saveRound = (key: string, round: SavedRound) => sessionStorage.setItem(key, JSON.stringify(round))
export const clearRound = (key: string) => sessionStorage.removeItem(key)

/** הסבב בלי שאלה שכבר התחילו לענות עליה (רמז, טעות או סעיף שנגמר) */
export const untouched = (round: SavedRound): SavedRound =>
  round.open && (isHalf(round.open) || round.open.sections?.length) ? { ...round, open: null } : round

const openSubtopics = () => topics.flatMap((t) => t.subtopics).filter((s) => s.templates.length > 0)

/** מה כדאי לעשות אחרי סבב. null פירושו עוד סבב באותה רמה. */
export function afterRound(
  subtopicId: string,
  difficulty: Difficulty,
  wins: number,
  /** הרמות שפתוחות בתת הנושא אחרי הסבב */
  open: readonly Difficulty[],
): { label: string; path: string } | null {
  if (wins <= ROUND_LENGTH / 2) return { label: 'לחזור להסבר', path: `practice/${subtopicId}/learn` }
  const all = openSubtopics()
  const at = all.findIndex((s) => s.id === subtopicId)
  const harder = DIFFICULTIES.slice(DIFFICULTIES.indexOf(difficulty) + 1).find((d) =>
    all[at]?.templates.some((t) => t.difficulty === d),
  )
  if (harder) return open.includes(harder) ? { label: `לעלות לרמה ${DIFFICULTY_NAMES[harder]}`, path: `practice/${subtopicId}/${harder}` } : null
  if (wins < ROUND_LENGTH) return null
  const next = all[at + 1]
  return next ? { label: `לנושא הבא: ${next.title}`, path: `practice/${next.id}/learn` } : null
}
