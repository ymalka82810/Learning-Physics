import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import map from '../content/grove-map.json'
import { frameImage, SPROUT_FRAME, TREE_FRAME } from '../content/frames'
import { BUILT, GOALS, newPrizes, PER_GOAL, reachedCount, smallPlants, shareOf, targetOf } from '../content/grove'
import { chosenFrame, ownsFrame, ownsSpecial } from '../src/game/awards'
import { fromServer } from '../src/game/card'
import { groveOf } from '../src/game/grove'

const player = (uid: string, apples?: number) => ({ uid, name: uid, points: 0, stats: {}, ...(apples !== undefined && { apples }) })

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

  it('צמחים קטנים מופיעים בהדרגה בין יעד ליעד, ויש מקום לכולם באי', () => {
    expect([smallPlants(0, 30, 0), smallPlants(150, 30, 0), smallPlants(299, 30, 0), smallPlants(300, 30, 1)]).toEqual([0, 4, 7, 8])
    expect(smallPlants(0, 0, 0)).toBe(0)
    // מי שכבר קיבל יעד והכיתה גדלה לא רואה מספר שלילי
    expect(smallPlants(0, 30, 2)).toBe(2 * PER_GOAL)
    expect(smallPlants(1_000_000, 30, GOALS.length)).toBe(GOALS.length * PER_GOAL)
    expect(map.spots).toHaveLength(GOALS.length * PER_GOAL)
    expect(map.plots).toHaveLength(GOALS.length)
  })

  it('הדירוג לפי תפוחים, והתפוחים שלי לפי ההתקדמות העדכנית', () => {
    const grove = groveOf([player('a', 5), player('b'), player('me', 1)], { uid: 'me', apples: 40 })
    expect(grove.ranking.map((p) => [p.uid, p.apples])).toEqual([['me', 40], ['a', 5], ['b', 0]])
    expect([grove.total, grove.members, grove.done]).toEqual([45, 3, 1])
  })

  it('מי שהכרטיס שלו עוד לא נשמר נספר, ואצל מורה נספרים רק התלמידים', () => {
    expect(groveOf([player('a', 5)], { uid: 'me', apples: 3 })).toMatchObject({ total: 8, members: 2 })
    expect(groveOf([player('a', 5)])).toMatchObject({ total: 5, members: 1 })
  })

  it('פרס מקבל רק מי שתרם עשירית מהממוצע, ופעם אחת', () => {
    expect(shareOf(GOALS[3]!)).toBe(15)
    expect(newPrizes(4, 15, {})).toEqual([1, 2, 3, 4])
    expect(newPrizes(4, 14, {})).toEqual([1, 2, 3])
    expect(newPrizes(4, 0, {})).toEqual([])
    expect(newPrizes(4, 15, { 'class:1': true, 'class:2': false })).toEqual([3, 4])
    expect(newPrizes(12, 1000, {})).toEqual(GOALS.slice(0, BUILT).map((g) => g.n))
  })

  it('מה שצמח לא יורד כשמצטרפים תלמידים', () => {
    const before = groveOf([player('a', 90)])
    expect([before.done, before.small]).toEqual([3, 25])
    const cards = [{ ...player('a', 90), grown: before.small }, ...['b', 'c', 'd', 'e', 'f', 'g', 'h'].map((uid) => player(uid))]
    const after = groveOf(cards)
    expect([after.members, after.done, after.small]).toEqual([8, 3, 25])
    // וגם התלמיד עצמו, כשהתפוחים שלו נלקחים מההתקדמות
    expect(groveOf(cards, { uid: 'b', apples: 0 }).small).toBe(25)
  })

  it('תלמיד ומורה של אותה כיתה רואים אותו מטע', () => {
    const cards = [player('me', 79), player('a', 40), ...['b', 'c', 'd', 'e', 'f', 'g'].map((uid) => player(uid))]
    const student = groveOf(cards, { uid: 'me', apples: 79 })
    const teacher = groveOf(cards)
    expect([student.total, student.members, student.done]).toEqual([teacher.total, teacher.members, teacher.done])
    expect(teacher.done).toBe(1)
  })

  it('הכרטיסים נספרים רק אחרי תשובה של השרת, ולא לפי מה שבזיכרון', () => {
    const seen: number[] = []
    const listen = fromServer<{ size: number; metadata: { fromCache: boolean } }>((s) => seen.push(s.size))
    const snapshot = (size: number, fromCache: boolean) => listen({ size, metadata: { fromCache } })
    snapshot(1, true) // רק הכרטיס שלי
    snapshot(8, false)
    snapshot(8, true) // שינוי שלי בלי חיבור
    expect(seen).toEqual([8, 8])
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
