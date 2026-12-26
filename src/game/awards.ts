import { allCards, guests, scientists, type Scientist, type ScientistCard } from '../../content/scientists'
import { bonuses } from '../../content/understanding/bonus'
import { skills } from '../../content/understanding/skills'
import { chapters } from '../../content/story'
import { WORLD_KEY } from '../../content/worlds'
import type { Daily, Profile, SubtopicProgress } from '../shared/types'
import { MAX_STARS, starsOf, coreMissions } from '../story/story'
import { EXTRA_KEY, solvedItem } from '../understanding/logic'
import { earnedFeats, featKey, givesRare } from './feats'
import { gameState, paintsAt, tiersOf, TOP_TIER } from './rules'
import { items } from '../../content/items'
import { achievements } from '../../content/achievements'
import { goalKey } from '../../content/grove'
import { GOLD_FRAME, pictureFrames, setFrame, SPROUT_FRAME, TREE_FRAME, WORLD_FRAME } from '../../content/frames'

/*
 * תארים, מסגרות, גביעים, קלפים ורצף. הכול מחושב ממה שכבר שמור, בלי נקודות נוספות,
 * ולכן גם מה שהושג לפני שהיו תגמולים נספר.
 */

type Progress = Record<string, SubtopicProgress>

/*
 * סולם אחד של דרגות לכל תלמיד, לתמיד: תשעה שמות, ובכל אחד חמש רמות.
 * אחרי 45 הדרגות באות דרגות אגדה, בלי תקרה. הדרגה היא levelOf של הנקודות (src/game/rules.ts)
 */
export const TITLES = ['שוליה', 'תלמיד מחקר', 'עוזר מעבדה', 'נסיין', 'חוקר', 'ממציא', 'מדען', 'פרופסור', 'גאון'] as const

/** כמה רמות יש לכל שם */
const TIERS = 5
/** הדרגה האחרונה שיש לה שם */
export const LAST_NAMED = TITLES.length * TIERS

/** המסגרת של התמונה: אחת לכל שם, ועוד אחת לאגדה */
export const frameOf = (level: number) => (level > LAST_NAMED ? TITLES.length : Math.floor((level - 1) / TIERS))

/** הרמה בתוך השם, 1 עד 5. לפיה נקבע החומר של התגית. לאגדה תמיד הגבוהה */
export const tierOf = (level: number) => (level > LAST_NAMED ? TIERS : ((level - 1) % TIERS) + 1)

export const titleOf = (level: number) =>
  level > LAST_NAMED ? `אגדה ${level - LAST_NAMED}` : `${TITLES[frameOf(level)]!}, רמה ${tierOf(level)}`

/** השם הבא והדרגה שבה מקבלים אותו, או null אצל מי שכבר אגדה */
export function nextTitle(level: number): [level: number, title: string] | null {
  if (level > LAST_NAMED) return null
  const next = frameOf(level) + 1
  return [next * TIERS + 1, TITLES[next] ?? 'אגדה']
}

/** גביע לפרק: done כשיש תפוח בכל שלב שלו, gold כשיש שלושה בכולם */
export type Trophy = 'done' | 'gold' | null

export const trophies = (progress: Progress): Trophy[] =>
  chapters.map((chapter) => {
    const lowest = Math.min(...coreMissions(chapter).map((m) => starsOf(progress, m)))
    return lowest === MAX_STARS ? 'gold' : lowest > 0 ? 'done' : null
  })

/*
 * פרס שהתקבל נשמר בחשבון (profile.awards) ונשאר לתמיד, גם אם אחר כך נוספו שלבים או שאלות.
 * false הוא מתנה שעוד לא נפתחה, true פרס שכבר נפתח. המפתחות נשמרים במסד, ולכן לא משנים את צורתם.
 */
export type SavedAwards = Record<string, boolean>

export const trophyKey = (chapter: number, level: 'done' | 'gold') => `trophy:${chapters[chapter]!.land}:${level}`
export const cardKey = (card: ScientistCard) => `card:${card.id}`
/** גביע העולם: על גביע בכל הפרקים שלו */
export const worldKey = `world:${WORLD_KEY}`
export const paintKey = (id: number) => `paint:${id}`
export const skinKey = (itemId: string) => `skin:${itemId}`

/** מפתח לכל פרס שמגיע לשחקן לפי ההתקדמות שלו עכשיו */
export function earnedAwards(progress: Progress, saved?: SavedAwards, streak = 0) {
  return [
    ...trophies(progress).flatMap((trophy, i) => (trophy ? [trophyKey(i, 'done'), ...(trophy === 'gold' ? [trophyKey(i, 'gold')] : [])] : [])),
    ...(chapters.every((_, i) => ownedTrophy(progress, saved, i)) ? [worldKey] : []),
    ...allCards.filter((card) => hasCard(progress, card)).map(cardKey),
    ...gameState(progress).items.map((item) => skinKey(item.id)),
    ...earnedFeats({ progress, awards: saved }, streak),
    ...paintsAt(gameState(progress).level).map((p) => paintKey(p.id)),
  ]
}

/**
 * מה צריך לשמור עכשיו, או null כשאין. בפעם הראשונה כל מה שכבר הושג נשמר כפתוח, בלי מתנות.
 * מי שקיבל גביע ישר בזהב לא מקבל מתנה נפרדת על הגביע הרגיל, ומי שהגיע לכמה מדליות יחד פותח רק את הגבוהה.
 */
export function awardUpdates(saved: SavedAwards | undefined, earned: readonly string[], before: readonly string[] = []): SavedAwards | null {
  if (!saved) return Object.fromEntries([...earned, ...before].map((key) => [key, true]))
  const updates: SavedAwards = {}
  for (const key of earned) if (!(key in saved)) updates[key] = false
  for (const key of Object.keys(updates))
    if (key.startsWith('trophy:') && key.endsWith(':gold')) {
      const done = key.replace(/:gold$/, ':done')
      if (!saved[done]) updates[done] = true
    }
  for (const { id } of achievements)
    for (const medal of [2, 1] as const) if (updates[featKey(id, medal)] === false && featKey(id, (medal + 1) as 2 | 3) in updates) updates[featKey(id, medal)] = true
  return Object.keys(updates).length ? updates : null
}

/** המתנות שעוד לא נפתחו. כרטיס שלא נשאר בשבילו קלף, ושדרוג בלי סקין שאפשר לשדרג, לא מוצגים ומחכים */
export function waitingAwards(progress: Progress, saved: SavedAwards | undefined, skins?: Profile['skins']) {
  const left = { rare: cardsLeft(progress, saved, true).length, plain: cardsLeft(progress, saved).length }
  const upgrades = upgradable({ progress, skins }).length > 0
  return Object.keys(saved ?? {}).filter((key) => !saved![key] && (isBoost(key) ? upgrades : !isTicket(key) || left[isRare(key) ? 'rare' : 'plain']-- > 0))
}

/** הגביע שמוצג באוסף: לפי ההתקדמות, או לפי מה שכבר נשמר */
export function ownedTrophy(progress: Progress, saved: SavedAwards | undefined, chapter: number): Trophy {
  const now = trophies(progress)[chapter]!
  if (now === 'gold' || (saved && trophyKey(chapter, 'gold') in saved)) return 'gold'
  return now ?? (saved && trophyKey(chapter, 'done') in saved ? 'done' : null)
}

export const ownsCard = (progress: Progress, saved: SavedAwards | undefined, card: ScientistCard) =>
  hasCard(progress, card) || (!!saved && cardKey(card) in saved)

/** הנושאים שבהם לומדים חיכוך. מי שעסק באחד מהם רואה על התגית שלו את מקדמי החיכוך */
const FRICTION = ['newton-8', 'newton-10']

export const knowsFriction = (progress: Progress) => hasMet(progress, { subtopics: FRICTION })

/** האם כבר עסקו באחד הנושאים של המדען, בסיפור או בתרגול */
export const hasMet = (progress: Progress, { subtopics }: Pick<Scientist, 'subtopics'>) =>
  subtopics.some((id) => {
    const p = progress[id]
    return !!p && (p.answered > 0 || !!p.understood || Object.values(p.stages ?? {}).some((stars) => stars > 0))
  })

export const isGuest = (card: ScientistCard) => guests.includes(card)

/** הקלפים שבאוסף: כל הסטים, ושל אורחים רק מה שכבר התקבל */
export const collectionCards = (progress: Progress, saved: SavedAwards | undefined) =>
  allCards.filter((card) => !isGuest(card) || ownsCard(progress, saved, card))

/** קלף שמגיע לפי ההתקדמות: הראשון של מדען שפגשו, או על כל השאלות בנושא שלו, כשענו עליהן נכון. אורחים לא מגיעים */
export function hasCard(progress: Progress, card: ScientistCard) {
  if (isGuest(card)) return false
  if (card.kind === 'first') return hasMet(progress, scientists.find((s) => s.cards.includes(card))!)
  const skill = skills.find((s) => s.id === card.skillId)
  return !!skill && skill.items.every((i) => solvedItem(progress[EXTRA_KEY], i.id))
}

/*
 * כרטיס הוא זכות לקלף שעוד לא נבחר: על שלב בונוס (בוחרים אחד משלושה), על כל דרגה שנייה (חבילה),
 * ועל מדליה של כסף או זהב והישג נסתר (קלף נדיר).
 * הוא נשמר כמו מתנה: false מחכה, true נוצל. כרטיס ניתן רק כשיש קלף בשבילו,
 * ומי שהקלפים שלו נגמרו יקבל אותו כשיפגוש מדען חדש. לכן אין קלף כפול, ושום כרטיס לא הולך לאיבוד.
 */
export const isTicket = (key: string) => key.startsWith('pick:') || key.startsWith('rank:') || isRare(key)
export const isRare = (key: string) => key.startsWith('rare:')

/** שדרוג על גביע פרק: בוחרים סקין אחד שעולה רמה */
export const isBoost = (key: string) => key.startsWith('boost:')
export const upgradable = (profile: Pick<Profile, 'progress' | 'skins'>) => {
  const tiers = tiersOf(profile)
  return items.filter((i) => tiers[i.id] && tiers[i.id]! < TOP_TIER)
}

/** כל כמה דרגות מקבלים קלף */
export const RANKS_PER_CARD = 2

const earnedTickets = (progress: Progress) => [
  ...bonuses.filter((b) => (progress[EXTRA_KEY]?.stages?.[b.id] ?? 0) > 0).map((b) => `pick:${b.id}`),
  ...Array.from({ length: Math.floor(gameState(progress).level / RANKS_PER_CARD) }, (_, i) => `rank:${(i + 1) * RANKS_PER_CARD}`),
]

/** הקלפים שכרטיס יכול לתת עכשיו: של מדענים שכבר פגשו, בלי מה שכבר יש. נדירים רק בכרטיס שלהם */
export const cardsLeft = (progress: Progress, saved: SavedAwards | undefined, rare = false) =>
  scientists.filter((s) => hasMet(progress, s)).flatMap((s) => s.cards.filter((card) => (rare ? card.kind === 'rare' : !card.kind) && !ownsCard(progress, saved, card)))

/** הכרטיסים החדשים, או null כשאין. מי שעוד אין לו שמירה מקבל אותם מיד אחריה */
export function ticketUpdates(progress: Progress, saved: SavedAwards | undefined): SavedAwards | null {
  if (!saved) return null
  const pick = (rare: boolean, earned: string[]) => {
    const waiting = Object.keys(saved).filter((key) => isTicket(key) && isRare(key) === rare && !saved[key]).length
    return earned.filter((key) => !(key in saved)).slice(0, Math.max(0, cardsLeft(progress, saved, rare).length - waiting))
  }
  const boosts = chapters.filter((_, i) => ownedTrophy(progress, saved, i)).map((c) => `boost:${c.land}`).filter((key) => !(key in saved))
  const fresh = [...boosts, ...pick(false, earnedTickets(progress)), ...pick(true, Object.keys(saved).filter(givesRare).map((key) => key.replace('ach:', 'rare:')))]
  return fresh.length ? Object.fromEntries(fresh.map((key) => [key, false])) : null
}

/** עד count קלפים שונים מתוך הרשימה, בסדר אקראי */
export function drawCards(from: readonly ScientistCard[], count: number, random: () => number = Math.random) {
  const left = [...from]
  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(Math.floor(random() * left.length), 1)[0]!)
}

/** האם מותר להשתמש במסגרת. rank-3 היא המסגרת של השם השלישי, ומי שעבר אותו יכול לחזור אליה */
export function ownsFrame({ progress, awards }: Pick<Profile, 'progress' | 'awards'>, id: string) {
  if (id.startsWith('rank-')) return Number(id.slice(5)) <= frameOf(gameState(progress).level)
  if (!awards || !pictureFrames.some((f) => f.id === id)) return false
  if (id === SPROUT_FRAME) return goalKey(1) in awards && !(goalKey(3) in awards)
  if (id === TREE_FRAME) return goalKey(3) in awards
  if (id === WORLD_FRAME) return worldKey in awards
  if (id === GOLD_FRAME) return achievements.some((a) => featKey(a.id, 3) in awards)
  return !!scientists.find((s) => setFrame(s.id) === id)?.cards.every((card) => ownsCard(progress, awards, card))
}

/** המסגרת שנבחרה, אם היא באמת הושגה. בלעדיה מוצגת המסגרת של הדרגה */
export const chosenFrame = (profile: Pick<Profile, 'progress' | 'awards' | 'skins'>) => {
  let frame = profile.skins?.frame
  // מי שבחר את הנבט מקבל אחרי השדרוג את העץ הפורח
  if (frame === SPROUT_FRAME && ownsFrame(profile, TREE_FRAME)) frame = TREE_FRAME
  return frame && ownsFrame(profile, frame) ? frame : undefined
}

/** סקין מיוחד: מגיע עם מסגרת, או על יעד של המטע הכיתתי (class:N) */
export const ownsSpecial = (profile: Pick<Profile, 'progress' | 'awards'>, special: string) =>
  special.startsWith('class:') ? !!profile.awards && special in profile.awards : ownsFrame(profile, special)

/** האם הקלף הזה משלים את הסט של המדען שלו */
export const completesSet = (progress: Progress, saved: SavedAwards | undefined, card: ScientistCard) => {
  const set = scientists.find((s) => s.cards.includes(card))
  return !!set && set.cards.every((c) => c === card || ownsCard(progress, saved, c))
}

/**
 * הקלפים לפי הכלל הקודם (ענו על כל השאלות, גם לא נכון). משמש רק בשמירה הראשונה בחשבון,
 * כדי שמי שכבר היה לו קלף לא יאבד אותו
 */
export function oldCards(progress: Progress) {
  const answered = progress[EXTRA_KEY]?.extra ?? {}
  return allCards.filter((card) => skills.find((s) => s.id === card.skillId)?.items.every((i) => answered[i.id] !== undefined)).map(cardKey)
}

/** היום שלפני day, באותה צורה: 2026-12-23 */
export function dayBefore(day: string) {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

const finished = (daily: Daily) => daily.questions.length > 0 && daily.results.length >= daily.questions.length

/** כמה ימים ברצף, עד אתמול או עד היום, גמרו את החזרה היומית */
export function streakOf(daily: Daily | undefined, today: string) {
  if (!daily) return 0
  const before = daily.streak ?? 0
  if (daily.day === today) return before + Number(finished(daily))
  return daily.day === dayBefore(today) && finished(daily) ? before + 1 : 0
}
