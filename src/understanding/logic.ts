import { createRng } from '../questions/random'
import type { SubtopicProgress } from '../shared/types'
import { EMPTY } from '../practice/mastery'
import { sectionStars } from '../story/story'
import type { Bonus, Choice, Diagram, Direction, ForceId } from './types'

/**
 * תרגול ההשלמות ושלבי הבונוס נשמרים בתוך progress, במפתח שאינו תת נושא. answered נשאר 0,
 * ולכן הם לא נספרים כשאלות, כהצלחות או ככישלונות, אלא רק בנקודות.
 */
export const EXTRA_KEY = 'understanding'

/** 1 על תשובה בניסיון הראשון, חצי בשני, 0 כשלא נפתר */
export type Credit = 0 | 0.5 | 1

export const TRIES = 2

/** סדר קבוע לכל שאלה, כדי שהתשובה הנכונה לא תהיה תמיד ראשונה, ושהסדר לא יתחלף ברענון */
export function shuffled({ id, right, wrong }: Choice) {
  let seed = 2166136261
  for (const char of id) seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619)
  const rng = createRng(seed >>> 0)
  const options = [{ text: right, explain: null as string | null }, ...wrong.map(([text, explain]) => ({ text, explain: explain as string | null }))]
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[options[i], options[j]] = [options[j]!, options[i]!]
  }
  return options
}

export const FORCE_NAMES: Record<ForceId, string> = {
  weight: 'כוח הכובד',
  normal: 'נורמל',
  friction: 'חיכוך',
  tension: 'מתיחות',
  push: 'דחיפה',
  air: 'התנגדות אוויר',
  motion: 'כוח התנועה',
}

const EXTRA_FORCE: Record<ForceId, string> = {
  weight: 'כאן אין כוח כובד.',
  normal: 'נורמל קיים רק כשמשטח נוגע בגוף ודוחף אותו.',
  friction: 'חיכוך קיים רק כשמשהו מחליק, או מנסה להחליק, על משטח מחוספס.',
  tension: 'מתיחות קיימת רק כשחבל או כבל מושכים את הגוף.',
  push: 'כרגע אף אחד לא דוחף את הגוף. דחיפה שהייתה קודם לא נשארת.',
  air: 'כאן אין התנגדות אוויר.',
  motion: 'אין ״כוח תנועה״. לכל כוח צריך להיות מי שמפעיל אותו, ותנועה לא צריכה כוח.',
}

export type Chosen = Partial<Record<ForceId, Direction>>

/** מה לא בסדר בתרשים. רשימה ריקה פירושה שהוא נכון */
export function problems({ offered, forces }: Diagram, chosen: Chosen) {
  const found = offered.flatMap((id) => {
    if (chosen[id] && !forces[id]) return [`${FORCE_NAMES[id]}: ${EXTRA_FORCE[id]}`]
    if (chosen[id] && chosen[id] !== forces[id]) return [`${FORCE_NAMES[id]}: הכוח פועל, אבל הכיוון לא נכון.`]
    return []
  })
  if (offered.some((id) => forces[id] && !chosen[id])) found.push('חסר לפחות כוח אחד. מה נוגע בגוף, ומה מושך אותו בלי לגעת?')
  return found
}

/** סדר קבוע של מקומות, שונה מהסדר הנכון */
export function scrambled(id: string, count: number): number[] {
  let seed = 2166136261
  for (const char of id) seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619)
  const rng = createRng(seed >>> 0)
  const places = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[places[i], places[j]] = [places[j]!, places[i]!]
  }
  return places.every((p, i) => p === i) ? [...places.slice(1), places[0]!] : places
}

/** מה לא בסדר בסדר שנבחר, או רשימה ריקה. מגלים רק את המקום הראשון שאינו נכון */
export function misplaced(picked: readonly number[]) {
  const at = picked.findIndex((line, i) => line !== i)
  if (at === -1) return []
  return [at === 0 ? 'השורה הראשונה לא יכולה לפתוח את הפתרון. ממה מתחילים?' : `עד שורה ${at} הסדר נכון. בשורה ${at + 1} משתמשים במשהו שעוד לא מצאו.`]
}

/** ניחוש מתקבל כשהוא בטווח של 5% מקצה הסרגל */
export const closeGuess = (answer: number, max: number, value: number) => Math.abs(value - answer) <= max * 0.05 + 1e-9

/** מה לא בסדר בגרף, או רשימה ריקה. מגלים רק את הרגע הראשון שאינו נכון */
export function graphProblems(item: { times: number[]; answer: number[] }, values: readonly (number | null)[]) {
  const at = item.answer.findIndex((v, i) => values[i] !== v)
  return at === -1 ? [] : [`הנקודה ב־t = ${item.times[at]} s לא במקום. מה קרה עד אז?`]
}

export const extraOf = (progress: Record<string, SubtopicProgress>): SubtopicProgress => progress[EXTRA_KEY] ?? EMPTY

/** מפתח לשאלה שנפתרה רק בסבב חוזר. הוא שווה 0 נקודות, ונספר לקלף */
export const againKey = (itemId: string) => `again:${itemId}`

/** האם ענו נכון על השאלה, בפעם הראשונה או אחר כך */
export const solvedItem = (progress: SubtopicProgress | undefined, itemId: string) =>
  (progress?.extra?.[itemId] ?? 0) > 0 || progress?.extra?.[againKey(itemId)] !== undefined

/** הנקודות על שאלה בתרגול ההשלמות נקבעות בפעם הראשונה, כי אחר כך כבר ראו את ההסבר */
export function withAnswer(progress: SubtopicProgress, itemId: string, credit: Credit): SubtopicProgress {
  const first = progress.extra?.[itemId]
  if (first !== undefined)
    return first === 0 && credit > 0 && !solvedItem(progress, itemId) ? { ...progress, extra: { ...progress.extra, [againKey(itemId)]: 0 } } : progress
  return { ...progress, extra: { ...progress.extra, [itemId]: credit * 2 } }
}

export const bonusShare = (credits: readonly number[], count: number) => credits.reduce((a, b) => a + b, 0) / count

/** שלב בונוס שהסתיים: נשמר הניסיון הטוב ביותר */
export function withBonus(progress: SubtopicProgress, bonus: Bonus, share: number): SubtopicProgress {
  const best = Math.max(progress.sections?.[bonus.id] ?? 0, share)
  return {
    ...progress,
    sections: { ...progress.sections, [bonus.id]: best },
    stages: { ...progress.stages, [bonus.id]: sectionStars('medium', best) },
  }
}
