import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { items } from '../content/items'
import { findSubtopic } from '../content/topics'
import { activeSkins, gameState, levelOf, levelStart, rewardBetween } from '../src/game/rules'
import { addResult, type Result } from '../src/practice/mastery'
import type { SubtopicProgress } from '../src/shared/types'

const win = (difficulty: Result['difficulty'], hintUsed = false): Result => ({ correct: true, difficulty, hintUsed })
const loss: Result = { correct: false, difficulty: 'easy', hintUsed: false }
const play = (...results: Result[]) =>
  results.reduce<SubtopicProgress | undefined>((p, r) => addResult(p, r), undefined) as SubtopicProgress

describe('נקודות', () => {
  it('לפי קושי, וחצי אחרי רמז', () => {
    expect(gameState({ a: play(win('easy'), win('medium'), win('hard'), win('challenge')) }).points).toBe(18500)
    expect(gameState({ a: play(win('medium', true)) }).points).toBe(1250)
  })
  it('הפסד לא מוריד נקודות', () => {
    expect(gameState({ a: play(win('medium'), loss, loss) }).points).toBe(2500)
  })
  it('תשובות נכונות מלפני שהיו נקודות נחשבות קלות', () => {
    const old = { answered: 4, correct: 3, recent: '1101' }
    expect(gameState({ a: old }).points).toBe(3000)
    expect(gameState({ a: addResult(old, win('hard')) }).points).toBe(8000)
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
    expect(rewardBetween(states[0]!, states[1]!)).toMatchObject({ points: 12500, level: 3, items: [{ id: 'steam-train' }] })
    expect(rewardBetween(states[1]!, states[2]!)).toEqual({ points: 2500, level: null, items: [] })
  })
  it('לכל סקין מזהה משלו, נושא, וקבצי תמונה שקיימים', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
    for (const i of items) {
      if (i.subtopicId) expect(findSubtopic(i.subtopicId)).not.toBeNull()
      else expect(i.comingWith).toBeTruthy()
      // סקין שכבר אפשר להשיג חייב תמונה
      if (i.subtopicId) expect(Object.keys(i.images ?? {}).length, i.id).toBeGreaterThan(0)
      for (const path of Object.values(i.images ?? {})) expect(existsSync(`public/${path}`), path).toBe(true)
    }
  })
  it('מוצג בשאלות רק סקין שנבחר וגם הושג', () => {
    const progress = { 'velocity-4': play(...Array(5).fill(win('easy'))) }
    expect(activeSkins({ progress })).toEqual({})
    const skins = { train: 'steam-train', sled: 'treasure-sled' }
    expect(activeSkins({ progress, skins })).toEqual({ train: 'steam-train' })
  })
})
