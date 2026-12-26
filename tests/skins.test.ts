import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pictureFrames, setFrame, WORLD_FRAME } from '../content/frames'
import { canPaint, findItem, imageAt, items, specialItems } from '../content/items'
import { paints, RANKS_PER_PAINT } from '../content/paints'
import { scientists } from '../content/scientists'
import { chapters } from '../content/story'
import { repaint, toHsl, toRgb } from '../src/engine/paint'
import { awardUpdates, cardKey, earnedAwards, LAST_NAMED, ticketUpdates, trophyKey, upgradable, waitingAwards, worldKey } from '../src/game/awards'
import { activeSkins, gameState, ownsPaint, paintsAt, tiersOf, withBoost } from '../src/game/rules'
import { addResult, EMPTY } from '../src/practice/mastery'
import type { SubtopicProgress } from '../src/shared/types'

const wins = (n: number, difficulty: 'easy' | 'challenge' = 'easy') =>
  Array.from({ length: n }).reduce<SubtopicProgress>((p) => addResult(p, { correct: true, difficulty, half: false }), EMPTY)
/** התקדמות עם מספיק נקודות לדרגה חמש לפחות */
const far = Object.fromEntries(['velocity-1', 'velocity-2', 'velocity-4', 'newton-4', 'newton-9'].map((id) => [id, wins(10, 'challenge')]))
const setOf = (id: string) => Object.fromEntries(scientists.find((s) => s.id === id)!.cards.map((c) => [cardKey(c), true]))

describe('סקינים מיוחדים', () => {
  it('אחד לכל סט ואחד לעולם, עם תמונות, ובלי מזהה כפול', () => {
    // בלי הסקינים של המטע הכיתתי, שמגיעים על יעד ולא על סט
    expect(specialItems.map((i) => i.special!).filter((s) => !s.startsWith('class:')).sort()).toEqual([...scientists.map((s) => setFrame(s.id)), WORLD_FRAME].sort())
    const ids = [...items, ...specialItems].map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const item of specialItems) {
      expect(item.special!.startsWith('class:') || pictureFrames.some((f) => f.id === item.special)).toBe(true)
      expect(findItem(item.id)).toBe(item)
      for (const path of Object.values(item.images!)) {
        expect(imageAt(item, path, 6)).toBe(path)
        expect(existsSync(`public/${path}`), path).toBe(true)
      }
    }
  })
  it('מוצגים רק אחרי שהסט הושלם, או אחרי גביע העולם', () => {
    const skins = { ball: 'galileo-planet', train: 'observatory-express' }
    expect(activeSkins({ progress: {}, awards: {}, skins })).toEqual({})
    const [missing, ...rest] = Object.keys(setOf('galileo'))
    expect(missing).toBeTruthy()
    expect(activeSkins({ progress: {}, awards: Object.fromEntries(rest.map((k) => [k, true])), skins })).toEqual({})
    expect(activeSkins({ progress: {}, awards: { ...setOf('galileo'), [worldKey]: true }, skins })).toEqual({
      ball: { id: 'galileo-planet', tier: 6 },
      train: { id: 'observatory-express', tier: 6 },
    })
  })
})

describe('צבע מיוחד', () => {
  it('אחד על כל חמש דרגות, עד הדרגה האחרונה שיש לה שם', () => {
    expect(paintsAt(4)).toEqual([])
    expect(paintsAt(5).map((p) => p.id)).toEqual([1])
    expect(paintsAt(14).map((p) => p.id)).toEqual([1, 2])
    expect(paintsAt(LAST_NAMED)).toHaveLength(paints.length)
    expect(paints.length * RANKS_PER_PAINT).toBe(LAST_NAMED)
    expect(paints.map((p) => p.id)).toEqual(paints.map((_, i) => i + 1))
  })
  it('ניתן כמתנה כשמגיעים לדרגה', () => {
    expect(gameState(far).level).toBeGreaterThanOrEqual(5)
    expect(earnedAwards(far)).toContain('paint:1')
    expect(awardUpdates({}, earnedAwards(far))).toMatchObject({ 'paint:1': false })
  })
  it('צובע רק סקין שמותר לצבוע, ורק בצבע שהושג', () => {
    const skins = { car: 'race-car', train: 'steam-train', paints: { 'race-car': 1, 'steam-train': 1 } }
    expect(ownsPaint({ progress: far }, 1)).toBe(true)
    const shown = activeSkins({ progress: far, skins })
    expect(shown.car).toMatchObject({ id: 'race-car', paint: 1 })
    // בשאלה קוראים לרכבות האדומה והכחולה
    expect(canPaint(findItem('steam-train')!)).toBe(false)
    expect(shown.train).not.toHaveProperty('paint')
    expect(activeSkins({ progress: far, skins: { ...skins, paints: { 'race-car': 9 } } }).car).not.toHaveProperty('paint')
  })
  it('מחליף את הצבע העיקרי ומשאיר את השאר', () => {
    for (const rgb of [[0.8, 0.2, 0.1], [0.1, 0.5, 0.9], [0.3, 0.3, 0.3]] as const) {
      const back = toRgb(...toHsl(...(rgb as [number, number, number])))
      back.forEach((v, i) => expect(v).toBeCloseTo(rgb[i]!, 6))
    }
    const red = [200, 40, 30, 255]
    const pixels = new Uint8ClampedArray([...red, ...red, ...red, 30, 60, 200, 255, 120, 120, 120, 255, 200, 40, 30, 0])
    repaint(pixels, { id: 1, name: '', hue: 120 })
    const [r, g, b] = pixels
    expect(g).toBeGreaterThan(Math.max(r!, b!) + 100)
    expect([...pixels.slice(12, 20)]).toEqual([30, 60, 200, 255, 120, 120, 120, 255])
    expect([...pixels.slice(20)]).toEqual([200, 40, 30, 0])
  })
})

describe('שדרוג על גביע פרק', () => {
  const awards = { [trophyKey(0, 'done')]: true }
  const key = `boost:${chapters[0]!.land}`
  it('אחד לכל פרק, פעם אחת, וגם גביע הזהב לא מוסיף עוד', () => {
    expect(ticketUpdates({}, awards)).toEqual({ [key]: false })
    expect(ticketUpdates({}, { ...awards, [trophyKey(0, 'gold')]: true })).toMatchObject({ [key]: false })
    expect(ticketUpdates({}, { ...awards, [key]: true })).toBeNull()
  })
  it('מחכה עד שיש סקין שאפשר לשדרג', () => {
    expect(waitingAwards({}, { [key]: false })).toEqual([])
    expect(waitingAwards(far, { [key]: false }, {})).toEqual([key])
    const boosts = Object.fromEntries(items.map((i) => [i.id, 6]))
    expect(upgradable({ progress: far, skins: { boosts } })).toEqual([])
    expect(waitingAwards(far, { [key]: false }, { boosts })).toEqual([])
  })
  it('מעלה את הרמה שמוצגת, לא מעבר ליהלום, ולא נותן סקין שלא הושג', () => {
    const boosts = { 'race-car': 1, biplane: 2 }
    const before = tiersOf({ progress: far })['race-car']!
    const after = tiersOf({ progress: far, skins: { boosts } })
    expect(after['race-car']).toBe(before + 1)
    expect(after).not.toHaveProperty('biplane')
    expect(activeSkins({ progress: far, skins: { car: 'race-car', boosts } }).car).toEqual({ id: 'race-car', tier: before + 1 })
    expect(withBoost({ boosts: { x: 3 } }, 'x', 6)).toBe(7)
  })
})
