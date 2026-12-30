import { canPaint, items, sourcesOf, specialItems, type Item, type Tier } from '../../content/items'
import { paints, RANKS_PER_PAINT } from '../../content/paints'
import { ownsSpecial } from './awards'
import { bonuses } from '../../content/understanding/bonus'
import type { Skins } from '../engine/vehicles'
import { DIFFICULTIES, type Difficulty } from '../questions/types'
import type { Profile, SubtopicProgress } from '../shared/types'
import { MAX_STARS, missions, missionTemplate, savedShare } from '../story/story'

/*
 * כל חוקי המשחק במקום אחד: נקודות, רמות, ניצחונות וסקינים. אין כאן שמירה ואין עיצוב.
 * במסד נשמרים תפוחים ותשובות נכונות, ולא כמה נקודות קיבלו. לכן שינוי במספרים כאן חל מיד גם על מה שכבר הושג.
 */

/** כמה שווה שלב במפה עם כל התפוחים. הנקודות לפי התפוחים, ולכן חזרה על שלב מוסיפה רק את ההפרש */
export const WIN_POINTS: Record<Difficulty, number> = { easy: 1000, medium: 2500, hard: 5000, challenge: 10000 }

/** תשובה נכונה בתרגול שווה חמישית משלב באותו קושי */
export const PRACTICE_FACTOR = 0.2

/** כמה תשובות נכונות נותנות נקודות בתרגול, בכל תת נושא ובכל קושי. אחריהן מתרגלים בלי נקודות */
export const PAID_PRACTICE = 5

/**
 * תשובה נכונה בחזרה היומית. אותו סכום בכל קושי, כי השאלות מוגרלות ולא נבחרות.
 * אין תקרה, כי ממילא יש רק שלוש שאלות ביום
 */
export const DAILY_POINTS = 500

/** תשובה בניסיון הראשון בתרגול ההשלמות. בניסיון השני חצי. כל שאלה משלמת פעם אחת */
export const EXTRA_POINTS = 200

/** שלב בונוס שווה כמו שלב בינוני במפה */
export const BONUS_DIFFICULTY: Difficulty = 'medium'

/** הנקודות מהגרסה הראשונה של משחק הזוגות, למי ששיחק בה. היום השיא עצמו הוא הנקודות (src/games/pairs.ts) */
const MEMORY_POINTS: Record<string, number> = { name: 600, case: 900, other: 1200 }

/** הנקודות לפי השיא: עד טעות אחת הכול, עד ארבע שני שלישים, ויותר מזה שליש */
export const memoryPoints = (level: string, mistakes: number) => ((MEMORY_POINTS[level] ?? 0) * (mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1)) / 3

/** כמה תשובות נכונות בתת נושא צריך לכל רמה של הסקין שלו, מרגיל ועד יהלום */
export const TIER_WINS = [5, 10, 20, 30, 45, 60, 80] as const

/** כמה ניצחונות בתת נושא נותנים את הסקין שלו */
export const WINS_FOR_ITEM = TIER_WINS[0]

/** נקודות שכל סקין מוסיף, בנוסף לנקודות על הניצחונות */
export const ITEM_POINTS = 10000

/** כמה נקודות בין דרגת אגדה לדרגת אגדה */
const LEGEND_STEP = 250_000
/** אגדה 1: הדרגה שאחרי האחרונה שיש לה שם */
const FIRST_LEGEND = 46

/**
 * מכמה נקודות מתחילה דרגה: 0, 5,000, 15,000, 30,000, 50,000 וכן הלאה. כל דרגה דורשת 5,000 נקודות יותר מקודמתה,
 * עד אגדה 1. משם כל דרגת אגדה דורשת אותו דבר
 */
export const levelStart = (level: number): number =>
  level > FIRST_LEGEND ? levelStart(FIRST_LEGEND) + (level - FIRST_LEGEND) * LEGEND_STEP : 2500 * level * (level - 1)

export function levelOf(points: number) {
  let level = 1
  while (points >= levelStart(level + 1)) level++
  return level
}

/** הנקודות על שלב, לפי התפוחים שיש בו */
export const stagePoints = (difficulty: Difficulty, stars: number) => Math.round((WIN_POINTS[difficulty] * stars) / MAX_STARS)

/** הנקודות על התרגול בקושי אחד. תשובה מלאה היא שני חצאים, ותשובה אחרי רמז או טעות היא חצי אחד */
export const practicePoints = (difficulty: Difficulty, halves: number) =>
  Math.round((WIN_POINTS[difficulty] * PRACTICE_FACTOR * Math.min(halves, PAID_PRACTICE * 2)) / 2)

/** הנקודות על החזרה היומית, לפי החצאים שנצברו בה */
export const dailyPoints = (halves: number) => Math.round((DAILY_POINTS * halves) / 2)

/** הנקודות על שלב עם סעיפים: החלק שהושג מהשלב, לפי משקלי הסעיפים */
export const sectionPoints = (difficulty: Difficulty, share: number) => Math.round(WIN_POINTS[difficulty] * Math.min(share, 1))

const STAGES = missions.map((mission) => ({ mission, difficulty: missionTemplate(mission).difficulty }))

/**
 * כמה חצאים נצברו בתרגול, לפי קושי. מי ששיחק לפני שהתרגול נספר לבד שמר רק ניצחונות
 * של הסיפור והתרגול יחד, ולכן מורידים מהם ניצחון אחד על כל שלב שיש בו תפוחים.
 */
export function practiceHalves(progress: SubtopicProgress): Partial<Record<Difficulty, number>> {
  if (progress.practice) return progress.practice
  const halves: Partial<Record<Difficulty, number>> = {}
  let counted = 0
  for (const difficulty of DIFFICULTIES) {
    const clean = progress.wins?.[difficulty] ?? 0
    const hinted = progress.hintedWins?.[difficulty] ?? 0
    halves[difficulty] = clean * 2 + hinted
    counted += clean + hinted
  }
  // תשובות נכונות מלפני שהיו נקודות נשמרו בלי רמת קושי, ונחשבות קלות
  halves.easy! += (progress.correct - counted) * 2
  for (const { mission, difficulty } of STAGES) {
    const stars = progress.stages?.[mission.templateId] ?? 0
    if (stars > 0) halves[difficulty] = Math.max(0, halves[difficulty]! - (stars === MAX_STARS ? 2 : 1))
  }
  return halves
}

function allPoints(progress: Record<string, SubtopicProgress>) {
  let points = 0
  for (const { mission, difficulty } of STAGES) points += sectionPoints(difficulty, savedShare(progress, mission))
  for (const bonus of bonuses) points += sectionPoints(BONUS_DIFFICULTY, progress.understanding?.sections?.[bonus.id] ?? 0)
  for (const subtopic of Object.values(progress)) {
    for (const halves of Object.values(subtopic.extra ?? {})) points += Math.round((EXTRA_POINTS * halves) / 2)
    points += dailyPoints(subtopic.daily ?? 0)
    // משחק הזוגות ופגיעה במטרה משלמים רק על שיפור השיא, ולכן חזרות לא צוברות
    for (const record of Object.values(subtopic.records ?? {})) points += record
    for (const [level, mistakes] of Object.entries(subtopic.memory ?? {})) points += Math.max(0, memoryPoints(level, mistakes) - (subtopic.records?.[`all:${level}`] ?? 0))
    const halves = practiceHalves(subtopic)
    for (const difficulty of DIFFICULTIES) points += practicePoints(difficulty, halves[difficulty] ?? 0)
  }
  return points
}

/** 12500 מוצג כ־12,500 */
export const formatPoints = (points: number) => points.toLocaleString('en-US')
/** כמות נקודות כפי שהיא מוצגת. מבודדת, כדי שבתוך עברית ה־pts יישאר אחרי המספר */
export const pts = (points: number) => `\u2066${formatPoints(points)} pts\u2069`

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
  /** הרמה של כל סקין שהושג, לפי המזהה שלו */
  tiers: Record<string, Tier>
}

/** רמת הסקין לפי מספר התשובות הנכונות בתת הנושא שלו */
const tierOf = (wins: number) => Math.max(1, TIER_WINS.filter((need) => wins >= need).length) as Tier

/** כמה תשובות נכונות נספרות לסקין, בכל תתי הנושאים שלו */
export const itemWins = (progress: Record<string, SubtopicProgress>, item: Item) =>
  sourcesOf(item).reduce((sum, id) => sum + (progress[id]?.correct ?? 0), 0)

/** מצב השחקן, מחושב כולו מההתקדמות שלו. */
export function gameState(progress: Record<string, SubtopicProgress>): GameState {
  const all = Object.values(progress)
  const answered = all.reduce((sum, p) => sum + p.answered, 0)
  const wins = all.reduce((sum, p) => sum + p.correct, 0)
  const owned = items.filter((i) => itemWins(progress, i) >= WINS_FOR_ITEM)
  const points = allPoints(progress) + owned.length * ITEM_POINTS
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
    tiers: Object.fromEntries(owned.map((i) => [i.id, tierOf(itemWins(progress, i))])),
  }
}

/** מה ששמור כשביקשו לראות בשאלות את הציור הרגיל */
export const PLAIN_LOOK = 'plain'

/**
 * הסקינים שמוצגים בשאלות, אחד לכל סוג כלי: מה שנבחר וגם הושג, ואם לא בחרו כלום, הסקין שהושג ברמה הגבוהה ביותר.
 * סקין מיוחד מוצג רק כשבוחרים בו.
 */
export function activeSkins(profile: Pick<Profile, 'progress' | 'skins' | 'awards'>): Skins {
  const { skins } = profile
  const tiers = tiersOf(profile)
  const owned = [...items, ...specialItems].filter((i) => (i.special ? ownsSpecial(profile, i.special) : tiers[i.id]))
  const best = [...items].filter((i) => tiers[i.id]).sort((a, b) => tiers[b.id]! - tiers[a.id]!)
  const chosen = [...new Set(owned.map((i) => i.kind))].flatMap((kind) => {
    const want = skins?.[kind]
    if (want === PLAIN_LOOK) return []
    // בחירה שכבר לא שלהם לא משאירה את הכלי בלי סקין
    const item = owned.find((i) => i.kind === kind && i.id === want) ?? best.find((i) => i.kind === kind)
    return item ? [item] : []
  })
  return Object.fromEntries(
    chosen.map((i) => {
      const paint = canPaint(i) && ownsPaint(profile, skins?.paints?.[i.id]) ? skins?.paints?.[i.id] : undefined
      return [i.kind, { id: i.id, tier: tiers[i.id] ?? SPECIAL_TIER, ...(paint && { paint }) }]
    }),
  )
}

/** סקין מיוחד זוהר ומנצנץ כמו רמת פלטינה */
export const SPECIAL_TIER: Tier = 6
export const TOP_TIER: Tier = 7

/** הרמה של כל סקין שהושג, עם מה שנוסף לו על גביעי פרקים */
export function tiersOf({ progress, skins }: Pick<Profile, 'progress' | 'skins'>): Record<string, Tier> {
  const { tiers } = gameState(progress)
  return Object.fromEntries(Object.entries(tiers).map(([id, tier]) => [id, withBoost(skins, id, tier)]))
}
export const withBoost = (skins: Profile['skins'], id: string, tier: Tier) => Math.min(TOP_TIER, tier + (skins?.boosts?.[id] ?? 0)) as Tier

/** צבע נפתח על כל חמש דרגות, לפי הסדר */
export const paintsAt = (level: number) => paints.filter((p) => p.id * RANKS_PER_PAINT <= level)
export const ownsPaint = ({ progress }: Pick<Profile, 'progress'>, id: number | undefined) => paintsAt(gameState(progress).level).some((p) => p.id === id)

export interface Reward {
  points: number
  /** הרמה החדשה, אם עלו רמה */
  level: number | null
  items: Item[]
  /** סקינים שכבר היו ועלו עכשיו רמה */
  upgrades: { item: Item; tier: Tier }[]
}

/** מה השתנה בין שני מצבים, כדי להראות את זה אחרי שאלה. */
export function rewardBetween(before: GameState, after: GameState): Reward {
  return {
    points: after.points - before.points,
    level: after.level > before.level ? after.level : null,
    items: after.items.filter((i) => !before.items.some((b) => b.id === i.id)),
    upgrades: after.items
      .filter((i) => before.tiers[i.id] !== undefined && after.tiers[i.id]! > before.tiers[i.id]!)
      .map((item) => ({ item, tier: after.tiers[item.id]! })),
  }
}
