import { isClose, showAnswer } from '../questions/engine'
import type { Question } from '../questions/types'
import { isClosed } from './deadline'
import { gradeFrom, itemPoints, verdictOf, type Answers, type Rules, type Verdict } from './marking'
import { slotsOf, type Slot } from './slots'
import { isDone, labelOf, questionOf, type Item, type Miss, type Task, type Work } from './tasks'

/** גם תשובה לפי g אחר מתקבלת, כי הציון מחושב במכשיר של מי שקורא אותו, ולאו דווקא עם אותו g */
const isRight = (question: Question, value: number) => isClose(value, question.answer) || question.otherG.some((o) => isClose(value, o.value))

/** האם value, שניתן בזמן at, הוא התשובה הנכונה לשאלה כפי שהיא היום */
export function rightAnswer(item: Item, value: number, at: number) {
  const question = questionOf(item)
  if (!question) return true
  // בתשובות במילים נשמר מקום ברשימה, ואם השאלה תוקנה אחר כך המקום מתייחס לרשימה הקודמת
  if (item.kind === 'own' && item.by === 'words' && item.fixed && at < item.fixed) return item.was?.[value] === item.options[0]
  return isRight(question, value)
}

/** מה נענה, במילים. גם למי שענה לפני שהתשובות תוקנו */
export function givenLabel(item: Item, value: number, at: number) {
  if (item.kind === 'own' && item.by === 'words' && item.fixed && at < item.fixed) return item.was?.[value] ?? showAnswer(value)
  const question = questionOf(item)
  return question ? labelOf(question, value) : showAnswer(value)
}

const missId = (m: Miss) => (m.key ? `${m.question}:${m.key}` : String(m.question))
export const missesOf = (work: Work | undefined, slot: Slot) => work?.misses.filter((m) => missId(m) === slot.id) ?? []

/** במטלה כל תלמיד מחשב עם ה־g שבחר, והציון מחושב גם אצל המורה, ולכן כל g מתקבל */
export const rulesOf = (task: Pick<Task, 'carried' | 'tolerance'>): Rules => ({ carried: task.carried, tolerance: task.tolerance, anyG: true })

type Graded = Pick<Task, 'items' | 'carried' | 'tolerance'>

/**
 * הניקוד הטוב ביותר על שדה אחד, 0 עד 1, או undefined כשעוד לא ענו. מה שהמורה קבע ביד קודם לכול.
 * תיקון של המורה רק מעלה: מי שנפסל וענה את מה שנכון אחרי התיקון מקבל את הניקוד, ומי שקיבל לא מאבד.
 */
export function slotScore(task: Graded, work: Work | undefined, slot: Slot): number | undefined {
  if (!work) return undefined
  const byHand = work.marks?.[slot.id]
  if (byHand !== undefined) return byHand
  const old = slot.key ? undefined : work.results[slot.at]
  const now = work.points?.[slot.id]
  if (old === undefined && now === undefined) return undefined
  const best = Math.max((old ?? 0) / 2, now ?? 0)
  const item = task.items[slot.at]!
  if (best > 0 || item.kind === 'site' || !item.fixed) return best
  const again = missesOf(work, slot).some((m) => verdictOf(task.items, slot, { ...work.answers, [slot.id]: m.value }, rulesOf(task), m.at)?.points === 1)
  return again ? 1 : best
}

/**
 * ההסבר לתשובה שרואים עכשיו. תשובה שקיבלה ניקוד לפי סעיף קודם, ואז הסעיף ההוא תוקן, כבר לא מתאימה לו:
 * הניקוד נשמר, ואומרים למה.
 */
export function verdictNow(task: Graded, work: Work, slot: Slot, answers: Answers): Verdict | undefined {
  const verdict = verdictOf(task.items, slot, answers, rulesOf(task))
  if (!verdict || verdict.points === 1 || work.marks?.[slot.id] !== undefined || work.points?.[slot.id] !== 1) return verdict
  return task.items.some((item) => item.kind !== 'site' && item.fixed)
    ? { kind: 'carried', points: 1, teacher: 'הניקוד נשמר מלפני שהשאלה תוקנה.', student: 'הניקוד נשמר: כשעניתם זה היה נכון, ומאז המורה תיקן את השאלה.' }
    : { kind: 'carried', points: 1, teacher: 'הניקוד נשמר: זה היה נכון לפי התשובה לסעיף קודם, שתוקנה מאז.', student: 'הניקוד נשמר, כי הדרך הייתה נכונה. מאז תיקנתם את המספר שהתשובה הזאת בנויה עליו.' }
}
/** תשובה שאפשר לעדכן אף על פי שקיבלה ניקוד מלא, כי המספר שהיא בנויה עליו תוקן */
export const isStale = (task: Graded, work: Work, slot: Slot) =>
  work.points?.[slot.id] === 1 && work.marks?.[slot.id] === undefined && verdictOf(task.items, slot, work.answers ?? {}, rulesOf(task))?.points === 0

/** הניקוד על סעיף, 0 עד 1, או undefined כשלא ענו בו על כלום */
export function scoreOf(task: Graded, work: Work | undefined, i: number): number | undefined {
  const slots = slotsOf(task.items, i)
  if (slots.length === 0) return isDone(task, work) || work?.results[i] !== undefined ? 1 : undefined
  if (slots.every((slot) => slotScore(task, work, slot) === undefined)) return undefined
  return itemPoints(task.items, i, (slot) => slotScore(task, work, slot) ?? 0)
}

/** כמה סעיפים נפתרו לגמרי. במטלות ישנות גם תשובה נכונה אחרי רמז נספרת */
export const rightCount = (task: Graded, work: Work | undefined) => task.items.filter((_, i) => scoreOf(task, work, i) === 1 || work?.results[i] === 1).length
export const answeredCount = (task: Graded, work: Work | undefined) => task.items.filter((_, i) => scoreOf(task, work, i) !== undefined).length

/** ציון מ־0 עד 100, לפי התשובה הטובה ביותר בכל סעיף. שאלה בלי תשובה שווה אפס */
export const gradeOf = (task: Graded, work: Work | undefined) =>
  work ? gradeFrom(task.items, (slot) => slotScore(task, work, slot) ?? 0) : 0

/** ציון מלא סוגר את המטלה לתלמיד */
export const isPerfect = (task: Graded, work: Work | undefined) => task.items.length > 0 && task.items.every((_, i) => scoreOf(task, work, i) === 1)

/** הפתרון המלא מוצג רק אחרי המועד, או למי שקיבל ציון מלא */
export const solutionOpen = (task: Task, work: Work | undefined, now: number) => isClosed(task, now) || isPerfect(task, work)

/** הציון, כשהוא כבר סופי: כל השאלות נענו, או שהזמן נגמר. null לפני כן */
export const finalGrade = (task: Task, work: Work | undefined, now: number) => (isDone(task, work) || isClosed(task, now) ? gradeOf(task, work) : null)

/** בקשה לתקן שהמורה עוד לא ענה עליה */
export const isAsking = (work: Work | undefined) => (work?.asked ?? 0) > (work?.reply?.asked ?? 0)
/** סבב התיקונים שאושר */
export const turnOf = (work: Work | undefined) => work?.reply?.turn ?? 0
/** האם אפשר עכשיו לענות על השדה. נכון כבר לא משנים, אלא אם תיקנו את מה שלפניו, וכשצריך אישור בודקים כל שדה פעם אחת בכל סבב */
export function canAnswer(task: Task, work: Work, slot: Slot): boolean {
  const score = slotScore(task, work, slot)
  if (score === undefined) return true
  if (score === 1) return isStale(task, work, slot)
  if (!task.askFirst) return true
  return (work.turns?.[slot.id] ?? 0) < turnOf(work)
}

/** הסעיף הראשון שהמורה אישר לתקן ועוד לא תוקן, או ‎מינוס 1 */
export const approvedFix = (task: Task, work: Work | undefined) =>
  task.askFirst && work?.reply?.ok ? task.items.findIndex((_, i) => slotsOf(task.items, i).some((slot) => (slotScore(task, work, slot) ?? 1) < 1 && canAnswer(task, work, slot))) : -1

/** כמה טעויות נשמרות לתלמיד במטלה. הישנות נמחקות */
export const MAX_MISSES = 60
const MAX_ROUNDS = 30

/** רושם עלייה בציון אחרי ההגשה, כדי שהמורה יראה שתוקן */
function withRound(task: Task, work: Work, at: number): Work {
  const grade = gradeOf(task, work)
  const rounds = work.rounds ?? []
  if (!rounds.length || grade <= rounds.at(-1)!.grade) return work
  // ההגשה הראשונה תמיד נשארת
  return { ...work, rounds: [...(rounds.length < MAX_ROUNDS ? rounds : [rounds[0]!, ...rounds.slice(2)]), { at, grade }] }
}

/** תשובות חדשות בסעיף אחד: בודק אותן ורושם ניקוד, טעויות ועלייה בציון */
export function answerSection(task: Task, work: Work, answers: Record<string, number>, at: number): Work {
  const all = { ...work.answers, ...answers }
  const next: Work = { ...work, answers: all, points: { ...work.points }, misses: [...work.misses], ...(task.askFirst && { turns: { ...work.turns } }) }
  for (const slot of task.items.flatMap((_, i) => slotsOf(task.items, i))) {
    if (answers[slot.id] === undefined) continue
    const { points } = verdictOf(task.items, slot, all, rulesOf(task), at)!
    next.points![slot.id] = Math.max(points, work.points?.[slot.id] ?? 0)
    if (next.turns) next.turns[slot.id] = turnOf(work)
    if (points < 1) next.misses.push({ question: slot.at, ...(slot.key && { key: slot.key }), value: answers[slot.id]!, at })
  }
  next.misses = next.misses.slice(-MAX_MISSES)
  return withRound(task, next, at)
}

/**
 * המטלה פתוחה גם בלשונית או במכשיר אחר, וכל אחד שומר את כל העבודה. מה שהושג שם נכנס גם לכאן,
 * כדי ששמירה מהמסך הישן לא תחזיר ניקוד אחורה, ולא תפתח תשובה שצריך אישור כדי לתקן.
 */
export function mergeWork(own: Work, saved: Work | undefined): Work {
  const ahead = Object.keys(saved?.points ?? {}).filter((id) => {
    const more = saved!.points![id]! - (own.points?.[id] ?? -1)
    // אותו ניקוד, אבל התיקון שהמורה אישר כבר נוצל שם
    return more > 0 || (more === 0 && (saved!.turns?.[id] ?? 0) > (own.turns?.[id] ?? 0))
  })
  const longer = (saved?.rounds?.length ?? 0) > (own.rounds?.length ?? 0)
  if (!saved || (!ahead.length && !longer)) return own
  const take = (key: 'answers' | 'points' | 'turns') => {
    const more = ahead.flatMap((id) => (saved[key]?.[id] === undefined ? [] : [[id, saved[key][id]]]))
    return more.length > 0 && { [key]: { ...own[key], ...Object.fromEntries(more) } }
  }
  const known = new Set(own.misses.map((m) => m.at))
  return {
    ...own,
    ...take('answers'),
    ...take('points'),
    ...take('turns'),
    misses: [...own.misses, ...saved.misses.filter((m) => !known.has(m.at))].sort((a, b) => a.at - b.at).slice(-MAX_MISSES),
    ...(longer && { rounds: saved.rounds }),
  }
}

export const submitWork = (task: Task, work: Work, at: number): Work => ({ ...work, rounds: work.rounds?.length ? work.rounds : [{ at, grade: gradeOf(task, work) }] })
