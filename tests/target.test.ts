import { afterEach, describe, expect, it } from 'vitest'
import { findExplanation } from '../content/explain'
import { gameState } from '../src/game/rules'
import {
  afterGame, answerOf, askOf, isOver, isUnlocked, LEARN, LEVELS, levelsToPlay, makeRounds, newGame, nextLevel, positionAt, scoreOf, shoot,
  solutionOf, TARGET_KEY, throwBall, whyMissed, type Game, type Round,
} from '../src/games/target'
import { G_OPTIONS, setG } from '../src/physics/dynamics'
import { EMPTY } from '../src/practice/mastery'
import { roundAnswer } from '../src/questions/engine'
import { createRng } from '../src/questions/random'

afterEach(() => setG(10))
const base: Round = { level: 'speed', h: 20, d: 30, v0: 15, u: 0, angle: null }
const ids = LEVELS.map((l) => l.id)
const play = (game: Game, value: (round: Round) => number) => game.rounds.reduce((g, r) => throwBall(g, value(r)), game)

describe('פגיעה במטרה: תשובות ידועות', () => {
  it('מגובה 20 למרחק 30 צריך 15 מטר לשנייה', () => expect(answerOf(base)).toBeCloseTo(15))
  it('ב־15 מטר לשנייה למרחק 30 צריך גובה 20', () => expect(answerOf({ ...base, level: 'height' })).toBeCloseTo(20))
  it('מטרה שמתרחקת ב־3 מטר לשנייה: צריך 18', () => expect(answerOf({ ...base, level: 'moving', u: 3 })).toBeCloseTo(18))
  it('37 מעלות למרחק 38.4 צריך 20 מטר לשנייה', () =>
    expect(answerOf({ ...base, level: 'slant', h: 0, d: 38.4, angle: { angle: 37, sin: 0.6, cos: 0.8 } })).toBeCloseTo(20))
  it('זריקה איטית מדי נוחתת לפני המטרה', () => {
    const shot = shoot(base, 10)
    expect(shot.landing).toBeCloseTo(20)
    expect(shot.share).toBe(0)
  })
  it('הטבעות: מרכז, אמצע וחוץ', () => expect([15, 15.4, 15.9, 16.2].map((v) => shoot(base, v).share)).toEqual([1, 0.7, 0.4, 0]))
})

describe('פגיעה במטרה: כל הרמות', () => {
  for (const g of G_OPTIONS)
    it(`התשובה המעוגלת פוגעת במרכז, והפתרון מגיע אליה (g = ${g})`, () => {
      setG(g)
      for (const level of ids)
        for (let seed = 1; seed <= 60; seed++) {
          const rounds = makeRounds(level, createRng(seed), true)
          expect(rounds).toHaveLength(6)
          expect(new Set(rounds.map((r) => `${r.d} ${r.h}`)).size).toBe(6)
          for (const round of rounds) {
            const value = roundAnswer(answerOf(round))
            const shot = shoot(round, value)
            expect(shot.share, askOf(round)).toBe(1)
            expect(whyMissed(round, shot)).toBeNull()
            // הציור מסתיים על הקרקע, במקום שלפיו נותנים נקודות
            const end = positionAt(round, shot, shot.time)
            // הזמן מעוגל, ולכן נשארת סטייה של פחות מעשירית המילימטר
            expect(end.y).toBeCloseTo(0, 4)
            expect(end.x).toBeCloseTo(shot.landing, 6)
            expect(end.target).toBeCloseTo(shot.target, 6)
            const text = solutionOf(round).at(-1)!.math.replaceAll(',', '')
            expect(Number(/= ([\d.]+) m(\/s)?$/.exec(text)![1])).toBeCloseTo(value, 1)
          }
        }
    })
  it('טעות מוכרת מקבלת הסבר', () => {
    expect(whyMissed(base, shoot(base, 7.5))).toContain('שורש')
    const moving: Round = { ...base, level: 'moving', u: 3 }
    expect(whyMissed(moving, shoot(moving, 15))).toContain('להתרחק')
  })
  it('דפי ההסבר שהמשחק מפנה אליהם קיימים', () => {
    for (const slug of Object.values(LEARN)) expect(findExplanation(slug)).toBeDefined()
  })
})

describe('פגיעה במטרה: רמות ונקודות', () => {
  it('רק מה שפתוח לכיתה', () => {
    expect(levelsToPlay((id) => id === 'fall-3')).toEqual(['speed', 'height'])
    expect(levelsToPlay(() => false)).toEqual([])
    expect(levelsToPlay(() => true)).toEqual(ids)
  })
  it('רמה נפתחת אחרי 60% מהקודמת', () => {
    expect(isUnlocked(ids, 'height', { speed: 119 })).toBe(false)
    expect(isUnlocked(ids, 'height', { speed: 120 })).toBe(true)
    expect(nextLevel(ids, { speed: 120 })).toBe('height')
  })
  it('הניסיון לא נספר, ומשחק מושלם נותן בדיוק את נקודות הרמה', () => {
    for (const level of LEVELS) {
      const game = play(newGame(level.id, true, createRng(3)), answerOf)
      expect(isOver(game)).toBe(true)
      expect(scoreOf(game)).toBe(level.points)
    }
  })
  it('משחק חוזר מוסיף רק את השיפור, ולא מוריד', () => {
    const good = afterGame(EMPTY, play(newGame('speed', false, createRng(1)), answerOf))
    const bad = afterGame(good, play(newGame('speed', false, createRng(2)), () => 1))
    expect(gameState({ [TARGET_KEY]: good }).points).toBe(200)
    expect(gameState({ [TARGET_KEY]: bad }).points).toBe(200)
  })
})
