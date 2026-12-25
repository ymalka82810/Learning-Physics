import { skills } from '../../content/understanding/skills'
import { chapters } from '../../content/story'
import type { Daily, SubtopicProgress } from '../shared/types'
import { MAX_STARS, starsOf, coreMissions } from '../story/story'
import { EXTRA_KEY, solvedItem } from '../understanding/logic'
import { gameState } from './rules'

/*
 * תארים, מסגרות, גביעים, קלפים ורצף. הכול מחושב ממה שכבר שמור, בלי נקודות נוספות,
 * ולכן גם מה שהושג לפני שהיו תגמולים נספר.
 */

type Progress = Record<string, SubtopicProgress>

/*
 * סולם אחד של דרגות לכל תלמיד, לתמיד: תשעה שמות, ובכל אחד חמש דרגות (כוכב עד חמישה).
 * אחרי 45 הדרגות באות דרגות אגדה, בלי תקרה. הדרגה היא levelOf של הנקודות (src/game/rules.ts)
 */
export const TITLES = ['שוליה', 'תלמיד מחקר', 'עוזר מעבדה', 'נסיין', 'חוקר', 'ממציא', 'מדען', 'פרופסור', 'גאון'] as const

/** כמה דרגות יש לכל שם */
const STARS = 5
/** הדרגה האחרונה שיש לה שם וכוכבים */
export const LAST_NAMED = TITLES.length * STARS

/** המסגרת של התמונה: אחת לכל שם, ועוד אחת לאגדה */
export const frameOf = (level: number) => (level > LAST_NAMED ? TITLES.length : Math.floor((level - 1) / STARS))

export const titleOf = (level: number) =>
  level > LAST_NAMED ? `אגדה ${level - LAST_NAMED}` : `${TITLES[frameOf(level)]!} ${'★'.repeat(((level - 1) % STARS) + 1)}`

/** השם הבא והדרגה שבה מקבלים אותו, או null אצל מי שכבר אגדה */
export function nextTitle(level: number): [level: number, title: string] | null {
  if (level > LAST_NAMED) return null
  const next = frameOf(level) + 1
  return [next * STARS + 1, TITLES[next] ?? 'אגדה']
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
export const cardKey = (card: ScientistCard) => `card:${card.skillId}`
export const skinKey = (itemId: string) => `skin:${itemId}`

/** מפתח לכל פרס שמגיע לשחקן לפי ההתקדמות שלו עכשיו */
export function earnedAwards(progress: Progress) {
  return [
    ...trophies(progress).flatMap((trophy, i) => (trophy ? [trophyKey(i, 'done'), ...(trophy === 'gold' ? [trophyKey(i, 'gold')] : [])] : [])),
    ...CARDS.filter((card) => hasCard(progress, card)).map(cardKey),
    ...gameState(progress).items.map((item) => skinKey(item.id)),
  ]
}

/**
 * מה צריך לשמור עכשיו, או null כשאין. בפעם הראשונה כל מה שכבר הושג נשמר כפתוח, בלי מתנות.
 * מי שקיבל גביע ישר בזהב לא מקבל מתנה נפרדת על הגביע הרגיל.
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
  return Object.keys(updates).length ? updates : null
}

/** המתנות שעוד לא נפתחו */
export const waitingAwards = (saved: SavedAwards | undefined) => Object.keys(saved ?? {}).filter((key) => !saved![key])

/** הגביע שמוצג באוסף: לפי ההתקדמות, או לפי מה שכבר נשמר */
export function ownedTrophy(progress: Progress, saved: SavedAwards | undefined, chapter: number): Trophy {
  const now = trophies(progress)[chapter]!
  if (now === 'gold' || (saved && trophyKey(chapter, 'gold') in saved)) return 'gold'
  return now ?? (saved && trophyKey(chapter, 'done') in saved ? 'done' : null)
}

export const ownsCard = (progress: Progress, saved: SavedAwards | undefined, card: ScientistCard) =>
  hasCard(progress, card) || (!!saved && cardKey(card) in saved)

export interface ScientistCard {
  skillId: string
  /** הדמות ב־src/play/Scientists.tsx */
  who: string
  name: string
  fact: string
}

export const CARDS: readonly ScientistCard[] = [
  { skillId: 'intuition', who: 'newton', name: 'ניוטון', fact: 'את שלושת חוקי התנועה פרסם ב־1687, בספר פרינקיפיה.' },
  { skillId: 'diagrams', who: 'hooke', name: 'הוק', fact: 'חוק הוק: כוח הקפיץ גדל ביחס ישר להתארכות שלו.' },
  { skillId: 'reading', who: 'archimedes', name: 'ארכימדס', fact: 'ניסח את חוק המנוף ואת חוק הציפה.' },
  { skillId: 'formula', who: 'pythagoras', name: 'פיתגורס', fact: 'המשפט שנקרא על שמו היה מוכר בבבל הרבה לפניו.' },
  { skillId: 'signs', who: 'kepler', name: 'קפלר', fact: 'גילה שכוכבי הלכת נעים באליפסות, והשמש באחד המוקדים.' },
  { skillId: 'graphs', who: 'galileo', name: 'גלילאו', fact: 'חקר נפילה בעזרת כדורים במישור משופע, כי נפילה ישרה הייתה מהירה מדי למדידה.' },
  { skillId: 'math', who: 'einstein', name: 'איינשטיין', fact: 'פרס הנובל ניתן לו על האפקט הפוטואלקטרי, ולא על היחסות.' },
  { skillId: 'check', who: 'curie', name: 'מארי קירי', fact: 'קיבלה פרס נובל בשני מדעים שונים: פיזיקה וכימיה.' },
]

/** קלף מקבלים אחרי שענו נכון על כל השאלות בנושא שלו. אפשר לנסות שוב */
export function hasCard(progress: Progress, card: ScientistCard) {
  const skill = skills.find((s) => s.id === card.skillId)
  return !!skill && skill.items.every((i) => solvedItem(progress[EXTRA_KEY], i.id))
}

/**
 * הקלפים לפי הכלל הקודם (ענו על כל השאלות, גם לא נכון). משמש רק בשמירה הראשונה בחשבון,
 * כדי שמי שכבר היה לו קלף לא יאבד אותו
 */
export function oldCards(progress: Progress) {
  const answered = progress[EXTRA_KEY]?.extra ?? {}
  return CARDS.filter((card) => skills.find((s) => s.id === card.skillId)?.items.every((i) => answered[i.id] !== undefined)).map(cardKey)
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
