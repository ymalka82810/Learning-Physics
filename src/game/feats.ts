import { achievements, type Medal } from '../../content/achievements'
import { scientists } from '../../content/scientists'
import { skills } from '../../content/understanding/skills'
import { bonuses } from '../../content/understanding/bonus'
import type { Outcome } from '../practice/round'
import type { Daily, SubtopicProgress } from '../shared/types'
import type { Mission } from '../story/mission'
import { MAX_STARS, missions, starsOf } from '../story/story'
import { EXTRA_KEY, extraOf } from '../understanding/logic'
import type { Item } from '../understanding/types'

/*
 * הספירה של ההישגים. מה שאפשר לחשב ממה שכבר שמור מחושב (תפוחים, שאלות הבנה, סטים, ימים ברצף),
 * והשאר נספר ב־progress.understanding.counts. מדליה שהתקבלה נשמרת ב־awards ונשארת לתמיד.
 */

type Progress = Record<string, SubtopicProgress>

/** מה קרה בשאלה שנגמרה, לפי מה שחשוב להישגים */
export interface Feat {
  /** הסעיפים לפי הסדר, או תשובה אחת */
  outcomes: readonly Outcome[]
  /** שלב בסיפור: התפוחים בניסיון הזה, ומספר הניסיון, מ־0 */
  stage?: { mission: Mission; stars: number; run: number }
  /** פתרו שאלה דומה לאחת שנכשלה */
  again?: boolean
}

/** השלבים שצריך להשלים ברצף בשביל ״ניוטון היה גאה״ */
export const forceStages = missions.filter((m) => m.subtopicId.startsWith('newton-'))
const PROUD = 'proud:'
/** מאיזה ניסיון זה נחשב ״לא מוותרים״ */
const STUBBORN_TRIES = 5

/** יחסים שנוצרים כששוכחים להמיר: קמ״ש ומטר לשנייה, ק״מ ומטר, דקות ושניות, שעות ושניות, מטר וסנטימטר, גרם וק״ג */
const UNIT_RATIOS = [3.6, 1000, 60, 3600, 100]

/** התשובה השגויה היא התשובה הנכונה ביחידות אחרות */
export function unitSlip(wrong: number, answer: number) {
  if (!wrong || !answer) return false
  const ratio = Math.abs(wrong / answer)
  return UNIT_RATIOS.some((r) => [r, 1 / r].some((k) => Math.abs(ratio / k - 1) < 0.01))
}

/** ההתקדמות של EXTRA_KEY אחרי שאלה, או null כשאין מה לשמור. before היא ההתקדמות לפני השאלה */
export function withFeat(before: Progress, { outcomes, stage, again }: Feat): SubtopicProgress | null {
  const extra = extraOf(before)
  const counts = { ...extra.counts }
  const add = (key: string, by = 1) => (counts[key] = (counts[key] ?? 0) + by)
  for (const o of outcomes) {
    if (o.won && !o.hint) add('smooth')
    if (o.units && o.won) counts.mars = 1
    if (o.won && o.points === 1) {
      add('row')
      counts.aim = Math.max(counts.aim ?? 0, counts.row!)
    } else if (counts.row) counts.row = 0
  }
  if (again && outcomes.every((o) => o.won)) add('reaction')
  if (stage) {
    const { mission, stars, run } = stage
    const had = starsOf(before, mission)
    if (stars > 0 && had === 0 && run > 0) add('reaction')
    if (stars === MAX_STARS && had < MAX_STARS && run + 1 >= STUBBORN_TRIES) counts.stubborn = 1
    if (forceStages.includes(mission) && !counts.proud) {
      if (stars === MAX_STARS) counts[PROUD + mission.templateId] = 1
      // פספוס אחד מתחיל את הרצף מחדש, וכשהוא הושלם אין צורך ברשימה
      const done = forceStages.every((m) => counts[PROUD + m.templateId])
      if (stars < MAX_STARS || done) for (const key of Object.keys(counts)) if (key.startsWith(PROUD)) delete counts[key]
      if (done) counts.proud = 1
    }
  }
  return JSON.stringify(counts) === JSON.stringify(extra.counts ?? {}) ? null : { ...extra, counts }
}

const byKind = (kind: Item['kind']) => skills.flatMap((s) => s.items).filter((i) => i.kind === kind)
const [spots, graphs, guesses] = [byKind('mistake'), byKind('graph'), byKind('guess')]

export interface FeatSource {
  progress: Progress
  awards?: Record<string, boolean>
  daily?: Daily
}

/** כמה כבר יש בכל הישג. streak הוא הרצף היומי, כי הוא תלוי ביום */
export function featCounts({ progress, awards }: FeatSource, streak: number): Record<string, number> {
  const extra = progress[EXTRA_KEY]
  const counts = extra?.counts ?? {}
  const solved = (items: Item[], first = false) =>
    items.filter(({ id }) => (extra?.extra?.[id] ?? 0) >= (first ? 2 : 1) || (!first && extra?.extra?.[`again:${id}`] !== undefined)).length
  return {
    days: streak,
    smooth: counts.smooth ?? 0,
    aim: counts.aim ?? 0,
    orchard: missions.filter((m) => starsOf(progress, m) === MAX_STARS).length + bonuses.filter((b) => extra?.stages?.[b.id] === MAX_STARS).length,
    reaction: counts.reaction ?? 0,
    spy: solved(spots),
    painter: solved(graphs),
    seer: solved(guesses, true),
    collector: scientists.filter((s) => s.cards.every((c) => awards && `card:${c.id}` in awards)).length,
  }
}

export const featKey = (id: string, medal: Medal) => `ach:${id}:${medal}`
export const hiddenKey = (id: string) => `ach:${id}`

const HIDDEN = ['mars', 'stubborn', 'proud']

/** המפתחות של כל המדליות שמגיעות עכשיו */
export function earnedFeats(source: FeatSource, streak: number): string[] {
  const now = featCounts(source, streak)
  const counts = source.progress[EXTRA_KEY]?.counts ?? {}
  return [
    ...achievements.flatMap((a) => a.targets.flatMap((need, i) => (now[a.id]! >= need ? [featKey(a.id, (i + 1) as Medal)] : []))),
    ...HIDDEN.filter((id) => counts[id]).map(hiddenKey),
  ]
}

/** האם המדליה הזאת נותנת גם קלף נדיר: כסף, זהב והישג נסתר */
export const givesRare = (key: string) => key.startsWith('ach:') && !key.endsWith(':1')

/** המדליה הגבוהה ביותר שכבר התקבלה, או 0 */
export const medalOf = (awards: Record<string, boolean> | undefined, id: string) =>
  ([3, 2, 1] as const).find((m) => awards && featKey(id, m) in awards) ?? 0

/** כמה הישגים כבר הושגו. מדליה ששודרגה היא אותה מדליה, ולכן כל הישג נספר פעם אחת */
export const medalCount = (awards: Record<string, boolean> | undefined) =>
  achievements.filter(({ id }) => medalOf(awards, id) > 0).length + HIDDEN.filter((id) => awards && hiddenKey(id) in awards).length

/** כמה פריטים קיימים כרגע באתר בשביל הישג, כשזה מוגבל. undefined כשאין גבול */
export const availableOf = (id: string): number | undefined =>
  ({ spy: spots.length, painter: graphs.length, seer: guesses.length, collector: scientists.length, orchard: missions.length + bonuses.length })[id]
