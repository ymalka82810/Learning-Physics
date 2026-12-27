import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { achievements, hiddenAchievements, MEDAL_ART } from '../content/achievements'
import { frameImage, GOLD_FRAME, pictureFrames, WORLD_FRAME } from '../content/frames'
import { scientists } from '../content/scientists'
import { skills } from '../content/understanding/skills'
import { awardUpdates, cardKey, cardsLeft, chosenFrame, earnedAwards, isRare, ownsFrame, ticketUpdates, waitingAwards, worldKey } from '../src/game/awards'
import { earnedFeats, featCounts, featKey, forceStages, givesRare, medalCount, unitSlip, withFeat, type Feat } from '../src/game/feats'
import { gameState } from '../src/game/rules'
import { EMPTY } from '../src/practice/mastery'
import type { SubtopicProgress } from '../src/shared/types'
import { missions } from '../src/story/story'
import { EXTRA_KEY } from '../src/understanding/logic'

type Progress = Record<string, SubtopicProgress>
const play = (progress: Progress, ...feats: Feat[]) =>
  feats.reduce<Progress>((p, feat) => {
    const next = withFeat(p, feat)
    return next ? { ...p, [EXTRA_KEY]: next } : p
  }, progress)
const countsOf = (p: Progress) => p[EXTRA_KEY]?.counts ?? {}
const right = { won: true, points: 1 }
const helped = { won: true, points: 0.5, hint: true }
const retried = { won: true, points: 0.5 }
const wrong = { won: false, points: 0 }

describe('ספירת ההישגים', () => {
  it('בלי רמז: נספר כל סעיף שנפתר, גם בניסיון השני', () => {
    expect(countsOf(play({}, { outcomes: [right, helped, retried, wrong] })).smooth).toBe(2)
  })
  it('ברצף: רק ניסיון ראשון, וטעות מתחילה מחדש בלי למחוק את השיא', () => {
    const p = play({}, { outcomes: [right, right, right] }, { outcomes: [right, wrong, right] })
    expect(countsOf(p)).toMatchObject({ aim: 4, row: 1 })
  })
  it('פעולה ותגובה: שלב שנכשל ונפתר אחר כך, פעם אחת, או שאלה דומה לטעות', () => {
    const mission = missions[0]!
    const stage = (stars: number, run: number): Feat => ({ outcomes: [right], stage: { mission, stars, run } })
    expect(countsOf(play({}, stage(2, 0))).reaction).toBeUndefined()
    expect(countsOf(play({}, stage(0, 0), stage(2, 1))).reaction).toBe(1)
    const passed = { [mission.subtopicId]: { ...EMPTY, stages: { [mission.templateId]: 1 } } }
    expect(countsOf(play(passed, stage(3, 2))).reaction).toBeUndefined()
    expect(countsOf(play({}, { outcomes: [right], again: true })).reaction).toBe(1)
  })
  it('יחידות: תשובה שגויה שהיא הנכונה בלי המרה', () => {
    expect(unitSlip(72, 20)).toBe(true)
    expect(unitSlip(0.5, 500)).toBe(true)
    expect(unitSlip(25, 20)).toBe(false)
    expect(unitSlip(200, 20)).toBe(false)
    expect(unitSlip(5, 0)).toBe(false)
    expect(countsOf(play({}, { outcomes: [{ ...retried, units: true }] })).mars).toBe(1)
  })
  it('לא מוותרים: שלושה תפוחים לראשונה, מהניסיון החמישי', () => {
    const mission = missions[0]!
    const at = (run: number) => countsOf(play({}, { outcomes: [right], stage: { mission, stars: 3, run } })).stubborn
    expect(at(3)).toBeUndefined()
    expect(at(4)).toBe(1)
  })
  it('ניוטון היה גאה: כל שלבי הכוחות ברצף, ופספוס אחד מתחיל מחדש', () => {
    const all = forceStages.map((mission): Feat => ({ outcomes: [right], stage: { mission, stars: 3, run: 0 } }))
    expect(all.length).toBeGreaterThan(5)
    const done = countsOf(play({}, ...all))
    expect(done.proud).toBe(1)
    expect(Object.keys(done).filter((k) => k.startsWith('proud:'))).toEqual([])
    const miss: Feat = { outcomes: [wrong], stage: { mission: forceStages[0]!, stars: 2, run: 0 } }
    const broken = countsOf(play({}, all[0]!, miss, ...all.slice(1)))
    expect(broken.proud).toBeUndefined()
  })
  it('הספירה לא משנה נקודות או סטטיסטיקה', () => {
    const p = play({}, { outcomes: [right, wrong] })
    expect(gameState(p)).toEqual(gameState({}))
  })
  it('כשאין מה לעדכן לא שומרים', () => expect(withFeat({}, { outcomes: [wrong] })).toBeNull())
  it('שאלות הבנה: נביא רק בניסיון הראשון', () => {
    const guess = skills.flatMap((s) => s.items).find((i) => i.kind === 'guess')!
    const at = (halves: number) => featCounts({ progress: { [EXTRA_KEY]: { ...EMPTY, extra: { [guess.id]: halves } } } }, 0).seer
    expect([at(0), at(1), at(2)]).toEqual([0, 0, 1])
  })
})

describe('מדליות', () => {
  const smooth = (n: number) => ({ [EXTRA_KEY]: { ...EMPTY, counts: { smooth: n } } })
  it('לפי היעדים, והרצף היומי נשמר גם כשהוא נשבר', () => {
    expect(earnedFeats({ progress: smooth(24) }, 0)).toEqual([])
    expect(earnedFeats({ progress: smooth(100) }, 14)).toEqual(['ach:days:1', 'ach:days:2', 'ach:smooth:1', 'ach:smooth:2'])
    expect(earnedAwards({}, { 'ach:days:1': true }, 0)).toEqual([])
  })
  it('מי שהגיע לכמה מדליות יחד פותח רק את הגבוהה', () => {
    expect(awardUpdates({}, earnedAwards(smooth(500), {}))).toMatchObject({ 'ach:smooth:1': true, 'ach:smooth:2': true, 'ach:smooth:3': false })
    expect(awardUpdates({ 'ach:smooth:1': false }, ['ach:smooth:2'])).toEqual({ 'ach:smooth:2': false })
  })
  it('מדליה ששודרגה נספרת פעם אחת', () => {
    expect(medalCount(undefined)).toBe(0)
    expect(medalCount({ 'ach:smooth:1': true })).toBe(1)
    expect(medalCount({ 'ach:smooth:1': true, 'ach:smooth:2': true, 'ach:smooth:3': false })).toBe(1)
    expect(medalCount({ 'ach:smooth:1': true, 'ach:smooth:2': true, 'ach:days:1': true, 'ach:mars': true, 'card:x': true })).toBe(3)
  })
  it('כסף, זהב ונסתר נותנים קלף נדיר, וארד לא', () => {
    expect(['ach:spy:1', 'ach:spy:2', 'ach:spy:3', 'ach:mars'].map(givesRare)).toEqual([false, true, true, true])
    const met = Object.fromEntries(scientists.map((s) => [s.subtopics[0]!, { ...EMPTY, answered: 1 }]))
    const saved = { 'ach:spy:1': true, 'ach:spy:2': true, 'ach:mars': true }
    const fresh = Object.keys(ticketUpdates(met, saved) ?? {}).filter(isRare)
    expect(fresh).toEqual(['rare:spy:2', 'rare:mars'])
    expect(waitingAwards(met, { ...saved, 'rare:mars': false })).toEqual(['rare:mars'])
    // בלי קלף נדיר פנוי הכרטיס לא ניתן עדיין
    expect(ticketUpdates({}, saved)).toBeNull()
    expect(cardsLeft(met, saved, true).every((c) => c.kind === 'rare')).toBe(true)
  })
  it('היעדים עולים, ולכל מדליה ומסגרת יש ציור', () => {
    for (const { id, targets } of achievements) {
      expect(targets[0] < targets[1] && targets[1] < targets[2]).toBe(true)
      for (const metal of MEDAL_ART) expect(existsSync(`public/awards/medal-${id}-${metal}.webp`)).toBe(true)
    }
    for (const id of [...hiddenAchievements.map((a) => a.id), 'secret']) expect(existsSync(`public/awards/medal-${id}.webp`)).toBe(true)
    for (const { id } of pictureFrames) expect(existsSync(`public/${frameImage(id)}`)).toBe(true)
  })
})

describe('מסגרות', () => {
  it('רק מה שהושג, ומזהה לא מוכר חוזר לדרגה', () => {
    const newton = scientists.find((s) => s.id === 'newton')!
    const set = Object.fromEntries(newton.cards.map((c) => [cardKey(c), true]))
    const profile = { progress: {}, awards: { ...set, [worldKey]: true, [featKey('aim', 3)]: true } }
    expect(pictureFrames.filter((f) => ownsFrame(profile, f.id)).map((f) => f.id)).toEqual(['set-newton', WORLD_FRAME, GOLD_FRAME])
    expect(chosenFrame({ ...profile, skins: { frame: 'set-newton' } })).toBe('set-newton')
    expect(chosenFrame({ ...profile, skins: { frame: 'set-galileo' } })).toBeUndefined()
    expect(chosenFrame({ ...profile, skins: { frame: 'other' } })).toBeUndefined()
    expect(ownsFrame(profile, 'rank-1')).toBe(false)
  })
})
