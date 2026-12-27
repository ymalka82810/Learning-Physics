import { grounds } from '../../content/ground'
import { skies } from '../../content/sky'
import { withSky } from '../engine/sky'
import { mapNumbers } from '../../content/map-numbers'
import { practiceEvents } from '../../content/practice-events'
import { extras, stageExtras } from '../../content/extra'
import { chapters } from '../../content/story'
import { findSubtopic } from '../../content/topics'
import { buildQuestion, groupDigits } from '../questions/engine'
import { createRng } from '../questions/random'
import type { SavedRound } from '../practice/round'
import type { Difficulty, Numbers, Question, Template } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'
import type { Chapter, Mission } from './mission'

export const MAX_STARS = 3

/** כל השלבים לפי סדר המפה */
export const missions: Mission[] = chapters.flatMap((c) => c.missions)

/** השלבים שעל הדרך הראשית. שלבי הבונוס נמצאים בעולם הבונוס של הפרק */
export const mainMissions = missions.filter((m) => !m.bonus)

/** המספר שכתוב על שלב בדרך הראשית */
export const stageNumber = (mission: Mission) => mainMissions.indexOf(mission) + 1

type Progress = Record<string, SubtopicProgress>

/** מי ששיחק כשהיה שלב אחד לתת נושא שמר stars. התפוחים האלה נחשבים בכל השלבים של תת הנושא, כדי שאף אחד לא יחזור אחורה. */
export function starsOf(progress: Progress, { subtopicId, templateId }: Mission) {
  const saved = progress[subtopicId]
  return Math.max(saved?.stages?.[templateId] ?? 0, saved?.stars ?? 0)
}

/** תת נושאים שנוספו למפה אחרי שאנשים כבר התקדמו בה */
const ADDED = new Set(['units-1', 'fall-1', 'fall-2', 'fall-3', 'newton-10', 'newton-11', 'newton-12', 'newton-13', 'math-1', 'math-2', 'fall-4', 'newton-14', 'newton-15', 'circle-1', 'circle-2', 'circle-3', 'circle-4', 'circle-5'])

/** שלבים בודדים שנוספו לתת נושאים קיימים */
export const ADDED_STAGES = new Set(stageExtras.map((e) => e.template.id))

const isAdded = (m: Mission) => ADDED.has(m.subtopicId) || ADDED_STAGES.has(m.templateId)

/** השלבים שקובעים התקדמות ותארים: בלי הבונוסים ובלי שלבים בודדים שנוספו אחר כך */
export const coreMissions = (chapter: Chapter) => chapter.missions.filter((m) => !m.bonus && !ADDED_STAGES.has(m.templateId))

/** שלב שנוסף מאחורי מי שכבר עבר אותו: הוא פתוח, אבל לא חוסם. עובר אותו מי שיש לו תפוח בשלב ותיק שמעליו */
function isSkippable(progress: Progress, mission: Mission) {
  if (!isAdded(mission)) return false
  // שלב בודד נוסף אחרי תתי הנושאים, ולכן מי שעבר תת נושא כזה כבר עבר גם אותו
  const older = (later: Mission) => (ADDED_STAGES.has(mission.templateId) ? !ADDED_STAGES.has(later.templateId) : !isAdded(later))
  return missions.slice(missions.indexOf(mission) + 1).some((later) => older(later) && !later.bonus && starsOf(progress, later) > 0)
}

const isBehind = (progress: Progress, mission: Mission) => starsOf(progress, mission) > 0 || isSkippable(progress, mission)

/** כמה תפוחים בממוצע לשלב צריך בפרק כדי לפתוח את הפרק שאחריו, מתוך 3. כאן משנים אם זה קשה או קל מדי */
export const APPLES_PER_STAGE = 2

export const chapterApples = (progress: Progress, chapter: Chapter) =>
  chapter.missions.reduce((sum, m) => sum + starsOf(progress, m), 0)

export const applesNeeded = (chapter: Chapter) => Math.ceil(coreMissions(chapter).length * APPLES_PER_STAGE)

/**
 * הפרק שחסרים בו תפוחים כדי לפתוח את הפרק הזה, או null כשהוא פתוח.
 * מי שכבר יש לו תפוח בפרק הזה או אחריו לא ננעל בדיעבד.
 */
export function chapterGate(progress: Progress, chapter: Chapter) {
  const at = chapters.indexOf(chapter)
  const previous = chapters[at - 1]
  if (!previous || chapterApples(progress, previous) >= applesNeeded(previous)) return null
  const inside = chapters.slice(at).some((c) => c.missions.some((m) => starsOf(progress, m) > 0))
  return inside ? null : previous
}

/** הפרק שהסתיים עכשיו: יש תפוח בכל שלב שלו ומספיק תפוחים לפרק הבא, ולפני רגע עוד לא היה */
export function finishedChapter(before: Progress, after: Progress) {
  const done = (progress: Progress, chapter: Chapter) => {
    const next = chapters[chapters.indexOf(chapter) + 1]
    return chapter.missions.every((m) => m.bonus || isBehind(progress, m)) && !(next && chapterGate(progress, next))
  }
  return chapters.find((c) => done(after, c) && !done(before, c)) ?? null
}

/** השלב הראשון שעוד אין בו תפוח, או null כשעברו את כל המפה */
export const frontier = (progress: Progress) => missions.find((m) => !m.bonus && !isBehind(progress, m)) ?? null

/** השלב שכדאי לשחק עכשיו: הבא בדרך, ואם הפרק שלו עוד נעול, השלב עם הכי מעט תפוחים בפרק שלפניו */
export function currentMission(progress: Progress) {
  const next = frontier(progress)
  if (!next) return null
  const short = chapterGate(progress, chapters.find((c) => c.missions.includes(next))!)
  if (!short) return next
  return short.missions.filter((m) => !m.bonus).reduce((low, m) => (starsOf(progress, m) < starsOf(progress, low) ? m : low))
}

/**
 * הפרק שמכוסה חלקית בעננים: זה שאחרי הפרק שבו נמצאים. כל מה שאחריו מוסתר לגמרי.
 * null כשאין פרק כזה. פרק שכבר יש בו תפוח לא חוזר להסתתר.
 */
export function cloudedChapter(progress: Progress) {
  const current = currentMission(progress)
  if (!current) return null
  const at = chapters.findLastIndex((c) => c.missions.some((m) => m === current || starsOf(progress, m) > 0))
  return at + 1 < chapters.length ? at + 1 : null
}

/** שלב פתוח אם כבר עברו אותו או את המקום שלו, או אם הוא הבא בתור */
export function isOpen(progress: Progress, mission: Mission): boolean {
  if (isBehind(progress, mission) || currentMission(progress) === mission) return true
  // בונוס נפתח כשעוברים את השלב החובה שלפניו
  if (!mission.bonus) return false
  const before = missions.slice(0, missions.indexOf(mission)).findLast((m) => !m.bonus)
  return !before || isBehind(progress, before)
}

/** כל עזרה מורידה תפוח: רמז, או ניסיון ראשון שגוי. תפוחים של שלב אף פעם לא יורדים. */
export function starsAfter(before: number, result: { correct: boolean; hint: boolean; missed: boolean }) {
  if (!result.correct) return before
  return Math.max(before, MAX_STARS - Number(result.hint) - Number(result.missed))
}

/** הזרע של הניסיון הראשון בשלב: המספרים הקבועים מ־map-numbers. כל זרע אחר מגריל מהטווח של התבנית */
export const MAP_SEED = 0

/** מספר קבוע מתוך טקסט, כדי שכל מכשיר יגיע לאותה הגרלה בלי שרת */
function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * הזרע של ניסיון בשלב. run הוא כמה ניסיונות כבר היו: 0 הוא הראשון, עם המספרים הקבועים.
 * בחזרה המספרים מוגרלים, אבל זהים לכל מי שנמצא באותו מספר חזרה, ושונים מכל הניסיונות הקודמים כל עוד נשארו בטווח מספרים שלא היו.
 */
export function stageSeed(mission: Mission, run: number) {
  const numbers = (seed: number) => JSON.stringify(Object.entries(missionTemplate(mission, seed).numbers(createRng(seed))).sort())
  let seed = MAP_SEED
  let used = new Set([numbers(seed)])
  for (let r = 1; r <= run; r++) {
    const previous = numbers(seed)
    const draws = Array.from({ length: 60 }, (_, salt) => hash(`${mission.templateId}/${r}/${salt}`) || 1)
    const fresh = draws.find((s) => !used.has(numbers(s)))
    // כל המספרים בטווח כבר היו: מתחילים סיבוב חדש, רק בלי לחזור על הניסיון הקודם
    if (fresh === undefined) used = new Set([previous])
    seed = fresh ?? draws.find((s) => numbers(s) !== previous)!
    used.add(numbers(seed))
  }
  return seed
}

/** כמה ניסיונות כבר היו בשלב */
export const triesOf = (progress: Progress, { subtopicId, templateId }: Mission) => progress[subtopicId]?.tries?.[templateId] ?? 0

/** התבנית של השלב. עם MAP_SEED אלה המספרים הקבועים שלו, ועם כל זרע אחר הם מוגרלים. בשלבים עם עלילה מלאה השאלה מנוסחת בתוך הסיפור. */
export function missionTemplate(mission: Mission, seed = MAP_SEED): Template {
  const source = findSubtopic(mission.subtopicId)!.subtopic.templates.find((t) => t.id === mission.templateId)!
  if (mission.fixed) return { ...source, numbers: () => mission.fixed!, text: mission.text ?? source.text }
  return { ...source, numbers: seed === MAP_SEED && mapNumbers[mission.templateId] ? () => mapNumbers[mission.templateId]! : source.numbers, text: mission.text ?? source.text }
}

/** האם יש לתבנית שאלה עם סעיפים: שלב במפה, או שאלה של התרגול בלבד */
export const hasSections = (templateId: string) =>
  missions.some((m) => m.templateId === templateId && m.sections) || extras.some((e) => e.mission.templateId === templateId)

/** האם זו שאלה מתגלגלת (Mission.chain) */
export const isChained = (templateId: string) => [...extras, ...stageExtras].some((e) => e.mission.templateId === templateId && e.mission.chain)

const LETTERS = 'אבגדהוזחטי'
/** האות של הסעיף שבו נמצאת התשובה הזאת. בשאלה מתגלגלת יכולות להיות בסעיף כמה תשובות, ו־each מוסיף איזו מהן: ״ב (2)״ */
export function partLetter(templateId: string, part: number, each = false) {
  const mission = missions.find((m) => m.templateId === templateId) ?? extras.find((e) => e.mission.templateId === templateId)?.mission
  const parts = mission?.sections?.parts ?? []
  const section = parts[part]?.section
  if (section === undefined) return LETTERS[part]!
  const first = parts.findIndex((p) => p.section === section)
  const many = parts.filter((p) => p.section === section).length > 1
  return `${LETTERS[section]}${each && many ? ` (${part - first + 1})` : ''}`
}

/** אותה שאלה כמו בשלב, עם אותם סעיפים ואותו ציור, בלי העלילה. לתרגול */
export function practiceMission(templateId: string): Mission {
  const mission = missions.find((m) => m.templateId === templateId) ?? extras.find((e) => e.mission.templateId === templateId)!.mission
  const event = practiceEvents[templateId]
  if (!event) return mission
  const parts = mission.sections!.parts.map((part) => {
    const own = event.parts?.[part.id]
    return own ? { ...part, ask: own.ask, found: (n: Numbers) => ({ ...part.found(n), ...(own.got && { text: own.got }) }) } : part
  })
  return { ...mission, sky: null, sections: { ...mission.sections!, intro: event.intro, scene: event.scene ?? mission.sections!.scene, parts } }
}

/** הפתיח של שאלה עם סעיפים: האירוע והנתונים */
export const sectionsIntro = (mission: Mission, seed = MAP_SEED) =>
  buildQuestion({ ...missionTemplate(mission, seed), text: mission.sections!.intro }, seed).text

/** סעיף אחד, כשאלה מוכנה, עם הגרף או ההדגמה של השלב */
export function sectionQuestion(mission: Mission, index: number, seed = MAP_SEED): Question {
  const source = missionTemplate(mission, seed)
  const { parts } = mission.sections!
  const { ask, scene = mission.sections!.scene ?? source.scene, weight: _, found: __, id: ___, uses: ____, section: _____, ...part } = parts[index]!
  const listed = grounds[source.id]
  const ground = Array.isArray(listed) ? listed[index] : listed
  const question = buildQuestion({ ...part, id: source.id, difficulty: source.difficulty, numbers: source.numbers, text: ask, scene, ground: ground ?? null }, seed)
  const sky = mission.sky === null ? undefined : skies[mission.templateId]
  const own = { ...question, part: parts[index]!.id }
  return sky && own.scene ? { ...own, scene: withSky(own.scene, sky) } : own
}

/** איזה חלק מהשאלה הוא הסעיף, לפי המשקלים */
export const sectionPart = (mission: Mission, index: number) =>
  sectionShare(mission, mission.sections!.parts.map((_, i) => (i === index ? 1 : 0)))

/** האם מותר לראות את כל הציור, או שהסוף שלו מגלה תשובה של סעיף שעוד לא נגמר */
export const sceneIsOpen = ({ sections }: Mission, finished: number) => finished >= (sections!.whole ?? sections!.parts.length)

/**
 * כמה מנקודות השלב צריך כדי לקבל כל תפוח: צהוב, ירוק ואדום. האדום תמיד דורש הכול,
 * ובשלב קשה יותר הצהוב והירוק ניתנים על חלק קטן יותר.
 */
export const APPLE_THRESHOLDS: Record<Difficulty, readonly [number, number, number]> = {
  easy: [0.3, 0.6, 1],
  medium: [0.25, 0.55, 1],
  hard: [0.25, 0.5, 1],
  challenge: [0.2, 0.45, 1],
}

/** החלק מנקודות השלב שהושג, בין 0 ל־1. credits: לכל סעיף 1 כשנפתר לבד, חצי אחרי רמז או טעות, ו־0 כשלא נפתר */
export function sectionShare(mission: Mission, credits: readonly number[]) {
  const { parts } = mission.sections!
  const total = parts.reduce((sum, p) => sum + p.weight, 0)
  return parts.reduce((sum, p, i) => sum + p.weight * (credits[i] ?? 0), 0) / total
}

export const sectionStars = (difficulty: Difficulty, share: number) =>
  APPLE_THRESHOLDS[difficulty].filter((needed) => share >= needed - 1e-9).length

/** מה שכבר נמצא ועוזר בסעיף הזה. at הוא המקום של הסעיף שבו זה נמצא */
export function findings(mission: Mission, numbers: Numbers, index: number) {
  const { parts } = mission.sections!
  return (parts[index]!.uses ?? []).map((id) => {
    const at = parts.findIndex((p) => p.id === id)
    const { text, math } = parts[at]!.found(numbers)
    return { at, text, math: math && groupDigits(math) }
  })
}

/** החלק מנקודות השלב שכבר הושג. מי שעבר את השלב לפני שהיו בו סעיפים מקבל שליש על כל תפוח */
export const savedShare = (progress: Progress, mission: Mission) =>
  progress[mission.subtopicId]?.sections?.[mission.templateId] ?? starsOf(progress, mission) / MAX_STARS

/** השאלה של השלב */
export const missionQuestion = (mission: Mission, seed = MAP_SEED): Question => buildQuestion(missionTemplate(mission, seed), seed)

/** האם יש מקום שמור באמצע השלב. מקום בלי מספר ניסיון נשמר לפני שהיו מספרים קבועים */
export const isCurrent = (saved: SavedRound): saved is SavedRound & { open: NonNullable<SavedRound['open']> & { run: number } } =>
  saved.open?.run !== undefined
