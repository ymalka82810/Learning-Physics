import { findSubtopic } from '../../content/topics'
import { G, G_OPTIONS, withG } from '../physics/dynamics'
import { loadRound, roundKey } from '../practice/round'
import { buildQuestion, underG } from '../questions/engine'
import type { Numbers, Question, Subtopic } from '../questions/types'
import type { Profile } from '../shared/types'
import type { Mission } from '../story/mission'
import { findings, isCurrent, isOpen, MAX_STARS, missionQuestion, missions, partLetter, practiceMission, sceneIsOpen, sectionQuestion, sectionsIntro, stageSeed, starsOf, triesOf } from '../story/story'

/*
 * קישור עזרה: הודעה בצ'אט שמצביעה על שאלה, בלי לכתוב אותה. נשמר רק מה שצריך כדי לבנות אצל מי שפותח
 * בדיוק את אותה שאלה, עם אותם מספרים ואותו g. אותם שדות נבדקים ב־firestore.rules.
 */

/** שאלה מהאתר. story: שלב במפה. practice: שאלה עם סעיפים בתרגול. single: שאלה בלי סעיפים, כמו בחזרה היומית */
export interface SiteHelp {
  from: 'story' | 'practice' | 'single'
  subtopicId: string
  templateId: string
  seed: number
  numbers: Numbers
  g: number
  /** באיזה סעיף, מ־0. חסר בשאלה בלי סעיפים */
  part?: number
}
/** שאלה במטלה או במבחן של הכיתה. at הוא המקום ברשימה */
export interface ItemHelp {
  from: 'task' | 'exam'
  id: string
  at: number
  g: number
  /** במבחן: איזו גרסה התלמיד קיבל, מ־0 */
  version?: number
}
/** שאלת הבנה */
export interface ConceptHelp {
  from: 'concept'
  id: string
}
export type HelpQuestion = SiteHelp | ItemHelp | ConceptHelp

export const siteHelp = (from: SiteHelp['from'], subtopicId: string, { templateId, seed, numbers }: Question, part?: number): SiteHelp => ({
  from,
  subtopicId,
  templateId,
  seed,
  numbers,
  g: G,
  ...(part !== undefined && { part }),
})
export const itemHelp = (from: ItemHelp['from'], id: string, at: number, version?: number): ItemHelp => ({ from, id, at, g: G, ...(version && { version }) })

/** מה שכתוב על הקישור בצ'אט */
export function helpTitle(q: HelpQuestion): string {
  if ('at' in q) return q.from === 'task' ? 'שאלה ממטלה' : 'שאלה ממבחן'
  if (q.from === 'concept') return 'שאלת הבנה'
  const title = findSubtopic(q.subtopicId)?.subtopic.title ?? 'שאלה'
  return q.part === undefined ? title : `${title}, סעיף ${partLetter(q.templateId, q.part)}׳`
}

/** שאלה מוכנה להצגה אצל מי שפתח את הקישור */
export interface Opened {
  question: Question
  subtopic: Subtopic
  /** הפתיח ומה שנמצא קודם, בשאלה עם סעיפים */
  intro?: string
  known: { letter: string; text: string; math?: string }[]
  sceneOpen?: { asking: boolean; done: boolean }
  /** כמה סעיפים יש בשאלה, או 0 */
  parts: number
  /** ה־g של השולח שונה משלי, והתשובה תלויה בו */
  otherG: boolean
}

const validG = (g: number) => G_OPTIONS.some((option) => option === g)

/** אותה שאלה כמו אצל השולח. null כשהיא כבר לא קיימת באתר. part: סעיף אחר של אותה שאלה */
export function openSite(q: SiteHelp, part = q.part): Opened | null {
  const subtopic = findSubtopic(q.subtopicId)?.subtopic
  const source = subtopic?.templates.find((t) => t.id === q.templateId)
  if (!subtopic || !source || !validG(q.g) || !Object.values(q.numbers).every((n) => Number.isFinite(n))) return null
  // המספרים מההודעה ולא מהזרע, כדי שהשאלה לא תשתנה גם אם הטווח של התבנית ישתנה
  const fixed = <T extends object>(what: T) => ({ ...what, numbers: () => q.numbers })
  const base = { subtopic, known: [], parts: 0 }
  const finish = (build: () => Question, more: Partial<Opened> = {}): Opened => {
    const plain = withG(q.g, build)
    const otherG = q.g !== G && plain.otherG.some((o) => o.g === G && Math.abs(o.value - plain.answer) > 1e-9)
    return { ...base, ...more, question: underG(q.g, build), otherG }
  }
  if (q.from === 'single') return finish(() => buildQuestion(fixed(source), q.seed))
  const found = q.from === 'story' ? missions.find((m) => m.templateId === q.templateId) : practiceMission(q.templateId)
  if (!found) return null
  const mission: Mission = { ...found, fixed: q.numbers }
  if (part === undefined) return finish(() => missionQuestion(mission, q.seed))
  const parts = mission.sections?.parts.length ?? 0
  if (part >= parts) return null
  return finish(() => sectionQuestion(mission, part, q.seed), {
    ...withG(q.g, () => ({
      intro: sectionsIntro(mission, q.seed),
      known: findings(mission, q.numbers, part).map(({ at, text, math }) => ({ letter: partLetter(q.templateId, at), text, math })),
    })),
    sceneOpen: { asking: sceneIsOpen(mission, part), done: sceneIsOpen(mission, part + 1) },
    parts,
  })
}

/** איפה השאלה הזאת עוד מחכה לתלמיד, ולכן אסור לגלות לו כאן את הפתרון. path: לאן ללכת כדי לענות עליה */
export interface Waiting {
  where: string
  path?: string
}

/** האם השאלה הזאת, עם אותם מספרים, עוד מחכה למי שפתח את הקישור. בלי זה היו מקבלים נקודות על פתרון שכבר ראו */
export function waitingSite(q: SiteHelp, viewer: { uid: string; profile: Pick<Profile, 'progress' | 'daily'>; day: string; story: boolean }, part = q.part): Waiting | null {
  const { uid, profile, day, story } = viewer
  const { progress, daily } = profile
  const same = (o: { templateId: string; seed: number } | null | undefined) => o?.templateId === q.templateId && o.seed === q.seed
  const mission = q.from === 'single' ? undefined : missions.find((m) => m.templateId === q.templateId)
  // גם שאלה שנשלחה מ״הטעויות שלי״ יכולה להיות שלב במפה, עם המספרים של המפה
  if (mission && story && starsOf(progress, mission) < MAX_STARS) {
    const saved = loadRound(`story/${uid}/${q.templateId}`)
    // באמצע השלב מחכים רק הסעיפים שעוד לא נגמרו
    const waits = isCurrent(saved) ? same(saved.open) && saved.outcomes.length <= (part ?? 0) : stageSeed(mission, triesOf(progress, mission)) === q.seed
    if (waits) return { where: 'בסיפור', ...(isOpen(progress, mission) && { path: `story/${q.templateId}` }) }
  }
  if (q.from === 'practice') {
    const difficulty = findSubtopic(q.subtopicId)?.subtopic.templates.find((t) => t.id === q.templateId)?.difficulty
    const open = difficulty && loadRound(roundKey(uid, q.subtopicId, difficulty)).open
    return open && same(open) && (open.sections?.length ?? 0) <= (part ?? 0) ? { where: 'בתרגול', path: `practice/${q.subtopicId}/${difficulty}` } : null
  }
  if (q.from === 'story') return null
  const at = daily?.day === day ? daily.questions.findIndex(same) : -1
  return at >= 0 && at >= daily!.results.length ? { where: 'בחזרה היומית', path: 'practice/daily' } : null
}
