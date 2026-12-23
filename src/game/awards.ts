import { skills } from '../../content/understanding/skills'
import { chapters } from '../../content/story'
import type { Daily, SubtopicProgress } from '../shared/types'
import { MAX_STARS, starsOf, coreMissions } from '../story/story'
import { EXTRA_KEY } from '../understanding/logic'

/*
 * תארים, מסגרות, גביעים, קלפים ורצף. הכול מחושב ממה שכבר שמור, בלי נקודות נוספות,
 * ולכן גם מה שהושג לפני שהיו תגמולים נספר.
 */

type Progress = Record<string, SubtopicProgress>

/** מאיזו רמה כל תואר. המקום ברשימה הוא גם המסגרת של התמונה */
export const TITLES: readonly (readonly [level: number, title: string])[] = [
  [1, 'שוליה'],
  [3, 'עוזר מעבדה'],
  [6, 'חוקר'],
  [10, 'מדען'],
  [15, 'פרופסור'],
]

export const frameOf = (level: number) => TITLES.findLastIndex(([from]) => level >= from)
export const titleOf = (level: number) => TITLES[frameOf(level)]![1]
/** התואר הבא והרמה שבה מקבלים אותו, או null אצל מי שכבר בתואר האחרון */
export const nextTitle = (level: number) => TITLES[frameOf(level) + 1] ?? null

/** גביע לפרק: done כשיש תפוח בכל שלב שלו, gold כשיש שלושה בכולם */
export type Trophy = 'done' | 'gold' | null

export const trophies = (progress: Progress): Trophy[] =>
  chapters.map((chapter) => {
    const lowest = Math.min(...coreMissions(chapter).map((m) => starsOf(progress, m)))
    return lowest === MAX_STARS ? 'gold' : lowest > 0 ? 'done' : null
  })

/** מפתח לכל גביע וקלף שיש לשחקן. לפיהם יודעים מה חדש ומגיע לו טקס קבלה */
export function earnedAwards(progress: Progress) {
  return [
    ...trophies(progress).flatMap((trophy, i) => (trophy ? [`trophy:${i}:done`, ...(trophy === 'gold' ? [`trophy:${i}:gold`] : [])] : [])),
    ...CARDS.filter((card) => hasCard(progress, card)).map((card) => `card:${card.skillId}`),
  ]
}

/** מה שעוד לא נראה. מי שקיבל גביע ישר בזהב לא מקבל טקס נפרד על הגביע הרגיל */
export function newAwards(seen: readonly string[], earned: readonly string[]) {
  const fresh = earned.filter((key) => !seen.includes(key))
  return fresh.filter((key) => !(key.endsWith(':done') && fresh.includes(key.replace(':done', ':gold'))))
}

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

/** קלף מקבלים אחרי שענו על כל השאלות בנושא שלו, גם אם לא על כולן נכון */
export function hasCard(progress: Progress, card: ScientistCard) {
  const answered = progress[EXTRA_KEY]?.extra ?? {}
  const skill = skills.find((s) => s.id === card.skillId)
  return !!skill && skill.items.every((i) => answered[i.id] !== undefined)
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
