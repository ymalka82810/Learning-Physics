import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUILT, GOALS, newPrizes, reachedCount, shareOf, targetOf } from '../content/grove'
import { frameImage, SPROUT_FRAME, TREE_FRAME } from '../content/frames'
import { chosenFrame, ownsFrame, ownsSpecial } from '../src/game/awards'
import { shownGoals } from '../src/game/grove'

describe('המטע הכיתתי', () => {
  it('היעדים של כיתה של 30 הם כמו בתכנית', () => {
    expect(GOALS.map((g) => targetOf(g, 30))).toEqual([300, 900, 2250, 4500, 7500, 10500, 18000, 30000, 51000, 75000, 99000, 120000])
    expect(GOALS.map((g) => g.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('בכיתה של 15 היעד הראשון הוא 150', () => {
    expect(targetOf(GOALS[0]!, 15)).toBe(150)
    expect(reachedCount(149, 15)).toBe(0)
    expect(reachedCount(150, 15)).toBe(1)
    expect(reachedCount(0, 0)).toBe(0)
  })

  it('פרס מקבל רק מי שתרם עשירית מהממוצע, ופעם אחת', () => {
    expect(shareOf(GOALS[3]!)).toBe(15)
    expect(newPrizes(4500, 30, 15, {})).toEqual([1, 2, 3, 4])
    expect(newPrizes(4500, 30, 14, {})).toEqual([1, 2, 3])
    expect(newPrizes(4500, 30, 0, {})).toEqual([])
    expect(newPrizes(4500, 30, 15, { 'class:1': true, 'class:2': false })).toEqual([3, 4])
  })

  it('לא מחלקים פרסים שעוד לא בנויים', () => {
    expect(newPrizes(1_000_000, 30, 1000, {})).toEqual(GOALS.slice(0, BUILT).map((g) => g.n))
  })

  it('מה שכבר קיבלתי לא נעלם מהציור גם אם הכיתה גדלה', () => {
    expect(shownGoals({ total: 300, members: 40, done: 0 }, { 'class:1': true })).toBe(1)
    expect(shownGoals({ total: 900, members: 30, done: 2 }, undefined)).toBe(2)
  })

  it('מסגרת הנבט משתדרגת לעץ פורח, גם אצל מי שבחר בה', () => {
    const profile = { progress: {}, awards: { 'class:1': true } as Record<string, boolean>, skins: { frame: SPROUT_FRAME } }
    expect(chosenFrame(profile)).toBe(SPROUT_FRAME)
    profile.awards['class:3'] = false
    expect(ownsFrame(profile, SPROUT_FRAME)).toBe(false)
    expect(chosenFrame(profile)).toBe(TREE_FRAME)
  })

  it('עגלת התפוחים שלכם אחרי היעד החמישי', () => {
    expect(ownsSpecial({ progress: {}, awards: {} }, 'class:5')).toBe(false)
    expect(ownsSpecial({ progress: {}, awards: { 'class:5': true } }, 'class:5')).toBe(true)
  })

  it('לכל חלק במטע ולכל פרס יש ציור', () => {
    const files = ['grove/base', ...GOALS.map((g) => `grove/${g.n}`)].map((name) => `${name}.webp`)
    files.push(frameImage(SPROUT_FRAME), frameImage(TREE_FRAME), 'skins/apple-cart.webp', 'skins/big/apple-cart.webp', 'awards/still/class-cup.webp', 'awards/big/class-cup.webp', 'awards/spin/class-cup.webp')
    expect(files.filter((f) => !existsSync(`public/${f}`))).toEqual([])
  })
})
