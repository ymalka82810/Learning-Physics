import { failNotes, loadingLines, nerdyNotes, timedNotes, topicNotes } from '../../content/nerdy'
import { dayOf, isStudied, playable, type StudyPlan } from '../study/plan'

export type Line = { text: string; theme: string }

/** מזהה קצר לפי הנוסח, כדי שאפשר יהיה להוסיף ולסדר משפטים בלי לשבש את מה שכבר נזכר */
export function idOf(text: string) {
  let hash = 5381
  for (const char of text) hash = (Math.imul(hash, 33) ^ char.codePointAt(0)!) >>> 0
  return hash.toString(36)
}

/**
 * בוחר משפט לפי מה שכבר הוצג (seen, מהישן לחדש): קודם מה שעוד לא ראו, ואחרי שראו הכול, מהחצי הישן יותר.
 * לא שני משפטים מאותו נושא ברצף, אם יש ברירה.
 */
export function draw(lines: Line[], seen: string[], random = Math.random): Line {
  const age = new Map(seen.map((id, i) => [id, i]))
  const ageOf = (line: Line) => age.get(idOf(line.text)) ?? -1
  const fresh = lines.filter((line) => ageOf(line) < 0)
  const pool = fresh.length ? fresh : [...lines].sort((a, b) => ageOf(a) - ageOf(b)).slice(0, Math.ceil(lines.length / 2))
  const last = lines.find((line) => idOf(line.text) === seen.at(-1))?.theme
  const varied = pool.filter((line) => line.theme !== last)
  const from = varied.length ? varied : pool
  return from[Math.floor(random() * from.length)]!
}

const themed = (theme: string, texts: string[]): Line[] => texts.map((text) => ({ text, theme }))

export const notes = Object.entries(nerdyNotes).flatMap(([theme, texts]) => themed(theme, texts))
const topical = Object.entries(topicNotes).map(([theme, { opens, lines }]) => ({ opens, lines: themed(theme, lines) }))
/** האם הקבוצה שייכת לתת הנושא. ״circle״ תופס את כל circle-*, ו־newton-1 לא תופס את newton-10 */
export const covers = (opens: string[], subtopicId: string) => opens.some((id) => subtopicId === id || subtopicId.startsWith(`${id}-`))
/**
 * הבדיחות הכלליות, ועוד אלה של הנושאים שפתוחים לכיתה. בלי כיתה או בלי ציר לימוד, כל מה שיש באתר פתוח.
 * undefined: הציר עוד לא נטען, ואז רק כלליות, כדי לא להקדים נושא סגור.
 */
export function openNotes(plan: StudyPlan | null | undefined, day: string): Line[] {
  if (plan === undefined) return notes
  const open = playable.filter((s) => isStudied(plan, s.id, day))
  return [...notes, ...topical.filter((group) => open.some((s) => covers(group.opens, s.id))).flatMap((group) => group.lines)]
}
export const fails = themed('fail', failNotes)
export const loading = themed('loading', loadingLines)
/** המשפטים שמתאימים לרגע הזה. ביום מיוחד רק של אותו יום. */
export function timed(now: Date) {
  const fit = timedNotes.filter((group) => group.when(now))
  const special = fit.filter((group) => group.special)
  return { special: special.length > 0, lines: themed('time', (special.length ? special : fit).flatMap((group) => group.lines)) }
}
const allTimed = themed('time', timedNotes.flatMap((group) => group.lines))

/** מה שהוצג נשמר במכשיר. בלי אחסון, או כשהוא פגום, פשוט בוחרים באקראי. */
export function recall(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** בוחר מתוך lines וזוכר. all הוא כל מה שנשמר באותו מקום, וכל השאר נמחק מהזיכרון. */
function next(key: string, lines: Line[], all = lines) {
  const seen = recall(key)
  const { text } = draw(lines, seen)
  const id = idOf(text)
  const known = new Set(all.map((line) => idOf(line.text)))
  try {
    localStorage.setItem(key, JSON.stringify([...seen.filter((old) => old !== id && known.has(old)), id]))
  } catch {
    // בלי אחסון המשפט פשוט לא ייזכר
  }
  return text
}

const NOTES = 'nerdy-notes'
/** משפט של שעה או תאריך לא חוזר לפני שעברו כל כך הרבה אחרים */
const TIMED_GAP = 100

export function nextNote(plan?: StudyPlan | null, now = new Date()) {
  const recent = new Set(recall(NOTES).slice(-TIMED_GAP))
  const { special, lines } = timed(now)
  const fit = lines.filter((line) => !recent.has(idOf(line.text)))
  const showTimed = fit.length > 0 && Math.random() < (special ? 0.5 : 0.2)
  return next(NOTES, showTimed ? fit : openNotes(plan, dayOf(now)), [...notes, ...topical.flatMap((group) => group.lines), ...allTimed])
}
export const nextFail = () => next('nerdy-fails', fails)
export const nextLoading = () => next('nerdy-loading', loading)
