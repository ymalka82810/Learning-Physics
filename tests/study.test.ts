import { describe, expect, it } from 'vitest'
import { findSubtopic, topics } from '../content/topics'
import { DAILY_POINTS, gameState } from '../src/game/rules'
import { DAILY_LENGTH, dailyState, drawDaily, reviewDay } from '../src/practice/daily'
import { addResult } from '../src/practice/mastery'
import { addDays, frictionOpen, canPractice, dayOf, firstOpens, isStudied, playable, showDay, type StudyPlan } from '../src/study/plan'

const DAY = '2026-12-23'
const plan = (opens: Record<string, string>): StudyPlan => ({ on: true, opens })
const topicOf = (id: string) => findSubtopic(id)!.topic.id
const days = Array.from({ length: 200 }, (_, i) => addDays(DAY, i))

describe('ציר לימוד', () => {
  it('תאריכים', () => {
    expect(dayOf(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(showDay('2026-01-05')).toBe('5.1.2026')
  })
  it('בלי ציר, או כשהוא כבוי, הכול פתוח', () => {
    expect(isStudied(null, 'newton-1', DAY)).toBe(true)
    expect(isStudied({ on: false, opens: {} }, 'newton-1', DAY)).toBe(true)
  })
  it('תת נושא נפתח ביום שנקבע, ומה שלא נקבע סגור', () => {
    const p = plan({ 'velocity-1': DAY, 'velocity-2': '2026-12-24' })
    expect(isStudied(p, 'velocity-1', DAY)).toBe(true)
    expect(isStudied(p, 'velocity-2', DAY)).toBe(false)
    expect(isStudied(p, 'velocity-2', '2026-12-24')).toBe(true)
    expect(isStudied(p, 'velocity-3', '2030-01-01')).toBe(false)
  })
  it('ההפעלה הראשונה לא סוגרת כלום', () => {
    expect(playable.every((s) => isStudied(plan(firstOpens(DAY)), s.id, DAY))).toBe(true)
  })
  it('מה שהגיעו אליו בסיפור פתוח לתרגול גם כשהכיתה עוד לא למדה', () => {
    expect(canPractice(plan({}), 'units-1', DAY, {})).toBe(true)
    expect(canPractice(plan({}), 'newton-1', DAY, {})).toBe(false)
    expect(canPractice({ ...plan({}), story: false }, 'units-1', DAY, {})).toBe(false)
  })
  it('הסתרת הסיפור או החזרה לא סוגרת נושאים', () => {
    expect(isStudied({ story: false, daily: false }, 'newton-1', DAY)).toBe(true)
  })
})

describe('חזרה יומית', () => {
  it('שלוש שאלות משלושה נושאים שונים', () => {
    for (const day of days) {
      const drawn = drawDaily('dana', day, null)
      expect(drawn).toHaveLength(DAILY_LENGTH)
      expect(new Set(drawn.map((q) => topicOf(q.subtopicId))).size).toBe(3)
    }
  })
  it('אותה הגרלה לאותו תלמיד באותו יום, ואחרת לתלמיד אחר או ביום אחר', () => {
    const print = (uid: string, day: string) => JSON.stringify(drawDaily(uid, day, null))
    expect(print('dana', DAY)).toBe(print('dana', DAY))
    expect(print('dana', DAY)).not.toBe(print('omer', DAY))
    expect(new Set(days.map((day) => print('dana', day))).size).toBe(days.length)
  })
  it('רק ממה שהכיתה למדה', () => {
    const p = plan({ 'velocity-1': DAY, 'velocity-2': DAY, 'fall-1': DAY, 'newton-1': '2099-01-01' })
    for (const day of days) {
      const ids = drawDaily('dana', day, p).map((q) => q.subtopicId)
      expect(new Set(ids)).toEqual(new Set(['velocity-1', 'velocity-2', 'fall-1']))
    }
  })
  it('כשנלמד תת נושא אחד, השאלות בו שונות זו מזו', () => {
    const ids = drawDaily('dana', DAY, plan({ 'velocity-1': DAY })).map((q) => q.templateId)
    expect(ids.length).toBeGreaterThan(1)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('כשלא נלמד כלום אין שאלות', () => {
    expect(drawDaily('dana', DAY, plan({}))).toEqual([])
  })
  it('כשהמורה מכבה אותה היא לא מוצגת, גם באמצע', () => {
    expect(dailyState(undefined, null, DAY)).not.toBeNull()
    expect(dailyState(undefined, { daily: false }, DAY)).toBeNull()
    expect(dailyState({ day: DAY, questions: [], results: [] }, { daily: false }, DAY)).toBeNull()
  })
  it('כל תת נושא מוגרל מתישהו', () => {
    const seen = new Set(days.flatMap((day) => ['a', 'b', 'c'].flatMap((uid) => drawDaily(uid, day, null).map((q) => q.subtopicId))))
    expect(seen.size).toBe(topics.flatMap((t) => t.subtopics).filter((s) => s.templates.length > 0).length)
  })
  it('נקודות קבועות בכל קושי, בלי לנצל את התקרה של התרגול', () => {
    const daily = (difficulty: 'easy' | 'challenge', half: boolean) =>
      addResult(undefined, { correct: true, difficulty, half, daily: true })
    expect(gameState({ a: daily('easy', false) }).points).toBe(DAILY_POINTS)
    expect(gameState({ a: daily('challenge', false) }).points).toBe(DAILY_POINTS)
    expect(gameState({ a: daily('easy', true) }).points).toBe(DAILY_POINTS / 2)
    const both = addResult(daily('easy', false), { correct: true, difficulty: 'easy', half: false })
    expect(gameState({ a: both }).points).toBe(DAILY_POINTS + 200)
    const missed = addResult(daily('easy', false), { correct: false, difficulty: 'easy', half: false, daily: true })
    expect(gameState({ a: missed }).points).toBe(DAILY_POINTS)
  })
})

it('חזרה יומית שנשארה פתוחה מאתמול לא דורסת את של היום', () => {
  const saved = (day: string) => ({ day, questions: [], results: [] })
  expect(reviewDay('2026-12-25', saved('2026-12-26'), '2026-12-26')).toBe('2026-12-26')
  // חצות עברה, ועוד לא התחילו חזרה חדשה: מסיימים את מה שעל המסך
  expect(reviewDay('2026-12-25', saved('2026-12-25'), '2026-12-26')).toBe('2026-12-25')
  expect(reviewDay('2026-12-25', undefined, '2026-12-25')).toBe('2026-12-25')
  // שעון שהיה מכוון קדימה לא נועל את החזרה עד התאריך ההוא
  expect(reviewDay('2026-12-25', saved('2030-01-01'), '2026-12-25')).toBe('2026-12-25')
})

describe('מקדמי החיכוך על התגית', () => {
  it('מופיעים משנפתח נושא חיכוך, גם בלי שעסקו בו', () => {
    expect(frictionOpen(null, '2026-12-27', {})).toBe(true)
    expect(frictionOpen({ on: true, opens: { 'newton-8': '2026-12-27' } }, '2026-12-27', {})).toBe(true)
    expect(frictionOpen({ on: true, opens: { 'newton-1': '2026-12-01' } }, '2026-12-27', {})).toBe(false)
    expect(frictionOpen({ on: true, opens: { 'newton-10': '2026-12-28' } }, '2026-12-27', {})).toBe(false)
  })
})
