import { items, type Item } from '../../content/items'
import type { Skins } from '../engine/vehicles'
import { DIFFICULTIES, type Difficulty } from '../questions/types'
import type { Profile, SubtopicProgress } from '../shared/types'

/*
 * כל חוקי המשחק במקום אחד: נקודות, רמות, ניצחונות וסקינים. אין כאן שמירה ואין עיצוב.
 * במסד נשמר כמה פעמים ניצחו, ולא כמה נקודות קיבלו. לכן שינוי במספרים כאן חל מיד גם על מה שכבר הושג.
 */

/** נקודות על ניצחון, כלומר תשובה נכונה באחד משני הניסיונות */
export const WIN_POINTS: Record<Difficulty, number> = { easy: 1000, medium: 2500, hard: 5000, challenge: 10000 }

/** החלק מהנקודות שמקבלים כשמנצחים אחרי רמז או בניסיון השני */
export const HALF_FACTOR = 0.5

/** כמה ניצחונות בתת נושא נותנים את הסקין שלו */
export const WINS_FOR_ITEM = 5

/** נקודות שכל סקין מוסיף, בנוסף לנקודות על הניצחונות */
export const ITEM_POINTS = 10000

/** מכמה נקודות מתחילה רמה: 0, 5,000, 15,000, 30,000, 50,000 וכן הלאה. כל רמה דורשת 5,000 נקודות יותר מקודמתה. */
export const levelStart = (level: number) => 2500 * level * (level - 1)

export function levelOf(points: number) {
  let level = 1
  while (points >= levelStart(level + 1)) level++
  return level
}

export function winPoints(difficulty: Difficulty, half: boolean) {
  return Math.round(WIN_POINTS[difficulty] * (half ? HALF_FACTOR : 1))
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

/** 12500 מוצג כ־12,500 */
export const formatPoints = (points: number) => points.toLocaleString('en-US')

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
  const owned = items.filter((i) => i.subtopicId && (progress[i.subtopicId]?.correct ?? 0) >= WINS_FOR_ITEM)
  const points = all.reduce((sum, p) => sum + subtopicPoints(p), 0) + owned.length * ITEM_POINTS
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
    items: owned,
  }
}

/** הסקינים שמוצגים בשאלות: רק כאלה שנבחרו וגם הושגו. */
export function activeSkins(profile: Pick<Profile, 'progress' | 'skins'>): Skins {
  const chosen = gameState(profile.progress).items.filter((i) => profile.skins?.[i.kind] === i.id)
  return Object.fromEntries(chosen.map((i) => [i.kind, i.id]))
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
