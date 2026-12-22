import { items, type Item } from '../../content/items'
import { DIFFICULTIES, type Difficulty } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'

/*
 * כל חוקי המשחק במקום אחד: נקודות, רמות, ניצחונות וחפצים. אין כאן שמירה ואין עיצוב.
 * במסד נשמר כמה פעמים ניצחו, ולא כמה נקודות קיבלו. לכן שינוי במספרים כאן חל מיד גם על מה שכבר הושג.
 */

/** נקודות על ניצחון, כלומר תשובה נכונה בניסיון הראשון */
export const WIN_POINTS: Record<Difficulty, number> = { easy: 10, medium: 20, hard: 35, challenge: 50 }

/** החלק מהנקודות שמקבלים כשמנצחים אחרי רמז */
export const HINT_FACTOR = 0.5

/** כמה ניצחונות בתת נושא נותנים את החפץ שלו */
export const WINS_FOR_ITEM = 5

/** מכמה נקודות מתחילה רמה: 0, 100, 300, 600, 1000 וכן הלאה. כל רמה דורשת 100 נקודות יותר מקודמתה. */
export const levelStart = (level: number) => 50 * level * (level - 1)

export function levelOf(points: number) {
  let level = 1
  while (points >= levelStart(level + 1)) level++
  return level
}

export function winPoints(difficulty: Difficulty, hinted: boolean) {
  return Math.round(WIN_POINTS[difficulty] * (hinted ? HINT_FACTOR : 1))
}

function subtopicPoints(progress: SubtopicProgress) {
  let points = 0
  let counted = 0
  for (const difficulty of DIFFICULTIES) {
    const clean = progress.wins?.[difficulty] ?? 0
    const hinted = progress.hintedWins?.[difficulty] ?? 0
    points += clean * winPoints(difficulty, false) + hinted * winPoints(difficulty, true)
    counted += clean + hinted
  }
  // תשובות נכונות מלפני שהיו נקודות נשמרו בלי רמת קושי, ונחשבות קלות
  return points + (progress.correct - counted) * WIN_POINTS.easy
}

export interface GameState {
  points: number
  level: number
  /** נקודות שנצברו מתחילת הרמה הנוכחית */
  intoLevel: number
  /** כמה נקודות יש ברמה הנוכחית, מתחילתה ועד הרמה הבאה */
  levelSize: number
  wins: number
  losses: number
  /** אחוז הניצחונות, או null כשעוד לא ענו */
  rate: number | null
  /** רצף הניצחונות הארוך ביותר בתת נושא אחד */
  streak: number
  items: Item[]
}

/** מצב השחקן, מחושב כולו מההתקדמות שלו. */
export function gameState(progress: Record<string, SubtopicProgress>): GameState {
  const all = Object.values(progress)
  const answered = all.reduce((sum, p) => sum + p.answered, 0)
  const wins = all.reduce((sum, p) => sum + p.correct, 0)
  const points = all.reduce((sum, p) => sum + subtopicPoints(p), 0)
  const level = levelOf(points)
  return {
    points,
    level,
    intoLevel: points - levelStart(level),
    levelSize: levelStart(level + 1) - levelStart(level),
    wins,
    losses: answered - wins,
    rate: answered ? Math.round((wins / answered) * 100) : null,
    streak: Math.max(0, ...all.map((p) => p.bestStreak ?? 0)),
    items: items.filter((i) => i.subtopicId && (progress[i.subtopicId]?.correct ?? 0) >= WINS_FOR_ITEM),
  }
}

export interface Reward {
  points: number
  /** הרמה החדשה, אם עלו רמה */
  level: number | null
  items: Item[]
}

/** מה השתנה בין שני מצבים, כדי להראות את זה אחרי שאלה. */
export function rewardBetween(before: GameState, after: GameState): Reward {
  return {
    points: after.points - before.points,
    level: after.level > before.level ? after.level : null,
    items: after.items.filter((i) => !before.items.some((b) => b.id === i.id)),
  }
}
