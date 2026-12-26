import { chapters } from '../../content/story'
import { GOALS, goalKey, reachedCount } from '../../content/grove'
import type { Profile } from '../shared/types'
import { chapterApples } from '../story/story'
import { usePlayers } from './card'

/** תפוחי הסיפור שאספו עד עכשיו. אלה שנספרים למטע */
export const storyApples = (progress: Profile['progress']) => chapters.reduce((sum, chapter) => sum + chapterApples(progress, chapter), 0)

export interface Grove {
  total: number
  members: number
  /** כמה יעדים עברו */
  done: number
}

/**
 * המטע של הכיתה, לפי הכרטיסים של התלמידים. me הוא התלמיד שמחובר, והתפוחים שלו נלקחים מההתקדמות העדכנית
 * ולא מהכרטיס; מורה לא תורם. null עד שהכרטיסים נטענו.
 */
export function useGrove(classId: string | null, me?: { uid: string; apples: number }): Grove | null {
  const { players } = usePlayers(classId)
  if (!players) return null
  const others = me ? players.filter((p) => p.uid !== me.uid) : players
  const total = others.reduce((sum, p) => sum + (p.apples ?? 0), me?.apples ?? 0)
  const members = others.length + (me ? 1 : 0)
  return { total, members, done: reachedCount(total, members) }
}

/** כמה תוספות מצוירות במטע: לפי הכיתה, ואף פעם לא פחות ממה שכבר קיבלתי */
export const shownGoals = (grove: Grove, saved: Profile['awards']) =>
  Math.max(grove.done, ...GOALS.filter((g) => saved && goalKey(g.n) in saved).map((g) => g.n))
