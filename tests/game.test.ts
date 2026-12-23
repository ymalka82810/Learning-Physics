import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { items, tierImage } from '../content/items'
import { findSubtopic } from '../content/topics'
import { activeSkins, gameState, levelOf, levelStart, rewardBetween, WIN_POINTS } from '../src/game/rules'
import { addResult, afterSolution, type Result } from '../src/practice/mastery'
import type { SubtopicProgress } from '../src/shared/types'
import { missions, missionTemplate } from '../src/story/story'

const win = (difficulty: Result['difficulty'], half = false): Result => ({ correct: true, difficulty, half })
const loss: Result = { correct: false, difficulty: 'easy', half: false }
const play = (...results: Result[]) =>
  results.reduce<SubtopicProgress | undefined>((p, r) => addResult(p, r), undefined) as SubtopicProgress

describe('נקודות על תרגול', () => {
  it('חמישית משלב, וחצי מזה אחרי רמז או טעות', () => {
    expect(gameState({ a: play(win('easy'), win('medium'), win('hard'), win('challenge')) }).points).toBe(3700)
    expect(gameState({ a: play(win('medium', true)) }).points).toBe(250)
  })
  it('נגמרות אחרי חמש תשובות מלאות, בכל קושי לבד', () => {
    expect(gameState({ a: play(...Array(5).fill(win('hard'))) }).points).toBe(5000)
    expect(gameState({ a: play(...Array(50).fill(win('hard'))) }).points).toBe(5000)
    expect(gameState({ a: play(...Array(50).fill(win('hard')), win('easy')) }).points).toBe(5200)
    expect(gameState({ a: play(...Array(50).fill(win('hard', true))) }).points).toBe(5000)
  })
  it('פתיחת פתרון מורידה חצי תשובה, גם מעבר לתקרה, ולא מתחת לאפס', () => {
    const points = (p: SubtopicProgress) => gameState({ a: p }).points
    expect(points(afterSolution(play(win('medium')), 'medium'))).toBe(250)
    expect(points(afterSolution(play(...Array(50).fill(win('hard'))), 'hard'))).toBe(4500)
    expect(points(afterSolution(undefined, 'easy'))).toBe(0)
    expect(points(addResult(afterSolution(play(win('medium')), 'medium'), win('medium')))).toBe(750)
    expect(afterSolution(play(win('medium')), 'medium').correct).toBe(1)
  })
  it('הפסד לא מוריד נקודות', () => {
    expect(gameState({ a: play(win('medium'), loss, loss) }).points).toBe(500)
  })
})

describe('נקודות על שלב במפה', () => {
  const stage = missions.find((m) => missionTemplate(m).difficulty === 'hard' && !items.some((i) => i.subtopicId === m.subtopicId))!
  const id = stage.subtopicId
  const pass = (p: SubtopicProgress | undefined, stars: number) => ({
    ...addResult(p, { ...win('hard', stars < 3), story: true }),
    stages: { [stage.templateId]: stars },
  })
  const points = (p: SubtopicProgress) => gameState({ [id]: p }).points
  it('לפי התפוחים', () => {
    expect([1, 2, 3].map((stars) => points(pass(undefined, stars)))).toEqual([1667, 3333, 5000])
  })
  it('חזרה מוסיפה רק את ההפרש, ואחרי שלושה תפוחים כלום', () => {
    let p = pass(undefined, 1)
    p = pass(p, 3)
    expect(points(p)).toBe(5000)
    for (let i = 0; i < 20; i++) p = pass(p, 3)
    expect(points(p)).toBe(5000)
    expect(p.correct).toBe(22)
  })
  it('שלב לא מבזבז את הנקודות של התרגול', () => {
    expect(points(addResult(pass(undefined, 3), win('hard')))).toBe(6000)
  })
  it('מי ששיחק לפני השינוי: החזרות נחתכות, ותשובה חדשה בסיפור לא משנה כלום', () => {
    const old = { answered: 40, correct: 40, recent: '1', wins: { hard: 40 }, stages: { [stage.templateId]: 3 } }
    expect(points(old)).toBe(10000)
    const once = { ...old, answered: 1, correct: 1, wins: { hard: 1 } }
    expect(points(once)).toBe(5000)
    expect(points(pass(once, 3))).toBe(5000)
    expect(points(addResult(once, loss))).toBe(5000)
  })
  it('תשובות נכונות מלפני שהיו נקודות נחשבות תרגול קל', () => {
    const old = { answered: 4, correct: 3, recent: '1101' }
    expect(points(old)).toBe(600)
    expect(points(addResult(old, win('hard')))).toBe(1600)
  })
  it('כל המפה עם שלושה תפוחים שווה את סכום השלבים', () => {
    const all: Record<string, SubtopicProgress> = {}
    for (const m of missions)
      all[m.subtopicId] = { answered: 0, correct: 0, recent: '', stages: { ...all[m.subtopicId]?.stages, [m.templateId]: 3 } }
    const sum = missions.reduce((total, m) => total + WIN_POINTS[missionTemplate(m).difficulty], 0)
    expect(gameState(all).points).toBe(sum)
  })
})

describe('נקודות על שלב עם סעיפים', () => {
  const stage = missions.find((m) => m.templateId === 'velocity-7-reaction')!
  const game = (saved: Partial<SubtopicProgress>) =>
    gameState({ [stage.subtopicId]: { answered: 0, correct: 0, recent: '', ...saved } }).points
  it('הנקודות לפי החלק שהושג', () => {
    expect([0.2, 0.5, 1].map((share) => game({ sections: { [stage.templateId]: share } }))).toEqual([1000, 2500, 5000])
  })
  it('מי שכבר היו לו 3 תפוחים בשלב לא מפסיד, ולא מקבל פעמיים', () => {
    expect(game({ stages: { [stage.templateId]: 3 } })).toBe(5000)
    expect(game({ stages: { [stage.templateId]: 3 }, sections: { [stage.templateId]: 1 } })).toBe(5000)
  })
  it('תפוחים שהושגו בסעיפים לא מוסיפים נקודות מעבר לחלק שהושג', () => {
    expect(game({ stages: { [stage.templateId]: 2 }, sections: { [stage.templateId]: 0.6 } })).toBe(3000)
  })
})

describe('רמות', () => {
  it('מתחילות ב־0, 5,000, 15,000, 30,000 ו־50,000', () => {
    expect([1, 2, 3, 4, 5].map(levelStart)).toEqual([0, 5000, 15000, 30000, 50000])
    expect([0, 4999, 5000, 14999, 15000, 50000].map(levelOf)).toEqual([1, 1, 2, 2, 3, 5])
  })
})

describe('סטטיסטיקות', () => {
  it('סופרות ניצחונות והפסדים בכל הנושאים, ואת הרצף הארוך ביותר', () => {
    const game = gameState({ a: play(win('easy'), win('easy'), loss, win('easy')), b: play(loss) })
    expect(game).toMatchObject({ wins: 3, losses: 2, rate: 60, streak: 2 })
  })
  it('שחקן חדש', () => {
    expect(gameState({})).toMatchObject({ points: 0, level: 1, wins: 0, losses: 0, rate: null, streak: 0, items: [] })
  })
})

describe('סקינים', () => {
  it('הניצחון החמישי בתת הנושא נותן את הסקין, פעם אחת', () => {
    const four = play(...Array(4).fill(win('medium')))
    const five = addResult(four, win('medium'))
    const states = [four, five, addResult(five, win('medium'))].map((p) => gameState({ 'velocity-4': p }))
    expect(states[0]!.items).toEqual([])
    expect(rewardBetween(states[0]!, states[1]!)).toMatchObject({ points: 10500, level: 2, items: [{ id: 'steam-train' }] })
    expect(rewardBetween(states[1]!, states[2]!)).toEqual({ points: 0, level: null, items: [], upgrades: [] })
  })
  it('לכל סקין מזהה משלו, נושא, וקבצי תמונה שקיימים', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
    for (const i of items) {
      if (i.subtopicId) expect(findSubtopic(i.subtopicId)).not.toBeNull()
      else expect(i.comingWith).toBeTruthy()
      // סקין שכבר אפשר להשיג חייב תמונה
      if (i.subtopicId) expect(Object.keys(i.images ?? {}).length, i.id).toBeGreaterThan(0)
      for (const path of Object.values(i.images ?? {}))
        for (const tier of [1, 2, 3] as const) expect(existsSync(`public/${tierImage(path, tier)}`), tierImage(path, tier)).toBe(true)
    }
  })
  it('מוצג בשאלות רק סקין שנבחר וגם הושג', () => {
    const progress = { 'velocity-4': play(...Array(5).fill(win('easy'))) }
    expect(activeSkins({ progress })).toEqual({})
    const skins = { train: 'steam-train', sled: 'treasure-sled' }
    expect(activeSkins({ progress, skins })).toEqual({ train: { id: 'steam-train', tier: 1 } })
  })
})

describe('דרגות סקין', () => {
  const stages = missions.filter((m) => m.subtopicId === 'velocity-4')
  const withApples = (...apples: number[]) => ({
    'velocity-4': {
      ...play(...Array(5).fill(win('easy'))),
      stages: Object.fromEntries(stages.map((m, i) => [m.templateId, apples[i] ?? apples[0]!])),
    },
  })
  const tier = (progress: ReturnType<typeof withApples>) => gameState(progress).tiers['steam-train']
  it('לפי התפוח הנמוך ביותר בשלבי תת הנושא', () => {
    expect([1, 2, 3].map((a) => tier(withApples(a)))).toEqual([1, 2, 3])
    expect(tier(withApples(3, 1))).toBe(1)
  })
  it('עלייה בדרגה נכנסת לתגמול, בלי נקודות על הדרגה עצמה', () => {
    const reward = rewardBetween(gameState(withApples(1)), gameState(withApples(2)))
    expect(reward.items).toEqual([])
    expect(reward.upgrades).toMatchObject([{ item: { id: 'steam-train' }, tier: 2 }])
  })
  it('אין דרגה לסקין שלא הושג', () => {
    expect(gameState({}).tiers).toEqual({})
  })
})
