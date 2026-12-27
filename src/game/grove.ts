import { chapters } from '../../content/story'
import { PER_GOAL, reachedCount, smallPlants } from '../../content/grove'
import type { Profile } from '../shared/types'
import { chapterApples } from '../story/story'
import { usePlayers, useSeenPlayers, type Player } from './card'

/** תפוחי הסיפור שאספו עד עכשיו. אלה שנספרים למטע */
export const storyApples = (progress: Profile['progress']) => chapters.reduce((sum, chapter) => sum + chapterApples(progress, chapter), 0)

export interface Grove {
  total: number
  members: number
  /** כמה יעדים וכמה צמחים קטנים מצוירים. כל מי שמסתכל על הכיתה רואה אותו דבר */
  done: number
  small: number
  /** התלמידים, ממי שאסף הכי הרבה תפוחים */
  ranking: (Player & { apples: number })[]
}

/** התלמיד שמחובר. התפוחים שלו נלקחים מההתקדמות העדכנית ולא מהכרטיס */
export interface Me {
  uid: string
  apples: number
}

export function groveOf(players: readonly Player[], me?: Me): Grove {
  const ranking = players
    .map((p) => ({ ...p, apples: p.uid === me?.uid ? me.apples : (p.apples ?? 0) }))
    .sort((a, b) => b.apples - a.apples || a.name.localeCompare(b.name, 'he'))
  // מי שהכרטיס שלו עוד לא נשמר נספר, ואין לו שורה בדירוג
  const unsaved = me && !players.some((p) => p.uid === me.uid)
  const total = ranking.reduce((sum, p) => sum + p.apples, unsaved ? me.apples : 0)
  const members = ranking.length + (unsaved ? 1 : 0)
  // מה שצמח לא יורד: כל תלמיד שומר בכרטיס שלו את הגבוה ביותר שהכיתה הגיעה אליו
  const small = Math.max(smallPlants(total, members, reachedCount(total, members)), ...ranking.map((p) => p.grown ?? 0))
  return { total, members, done: Math.floor(small / PER_GOAL), small, ranking }
}

/** המטע של הכיתה, לפי הכרטיסים של התלמידים. מורה לא תורם. null עד שהכרטיסים נטענו */
export function useGrove(classId: string | null, me?: Me): Grove | null {
  const { players } = usePlayers(classId)
  return players && groveOf(players, me)
}

/** כמו useGrove, בלי להתחבר לכל הכיתה: למסכים שלא מציגים את המטע עצמו (useSeenPlayers) */
export function useSeenGrove(classId: string | null, uid: string, me?: Me): Grove | null {
  const players = useSeenPlayers(classId, uid)
  return players && groveOf(players, me)
}

/*
 * כמה תוספות כבר ראיתי צומחות, לפי כיתה ומשתמש. נשמר במכשיר: מי שנכנס ממכשיר אחר יראה את הצמיחה שוב.
 */
const seenKey = (uid: string, classId: string) => `grove/${uid}/${classId}`
export function seenGoals(uid: string, classId: string) {
  try {
    return Number(localStorage.getItem(seenKey(uid, classId))) || 0
  } catch {
    return 0
  }
}
export function markSeen(uid: string, classId: string, done: number) {
  try {
    localStorage.setItem(seenKey(uid, classId), String(done))
  } catch {
    // בלי מקום לשמור, הצמיחה תוצג שוב בכניסה הבאה
  }
}

/* וכך גם לצמחים הקטנים */
const smallKey = (uid: string, classId: string) => `grove-small/${uid}/${classId}`
export function seenSmall(uid: string, classId: string) {
  try {
    return Number(localStorage.getItem(smallKey(uid, classId))) || 0
  } catch {
    return 0
  }
}
export function markSmall(uid: string, classId: string, count: number) {
  try {
    localStorage.setItem(smallKey(uid, classId), String(count))
  } catch {
    // כמו ביעדים
  }
}
