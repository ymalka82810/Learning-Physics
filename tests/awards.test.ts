import { describe, expect, it } from 'vitest'
import { chapters } from '../content/story'
import { skills } from '../content/understanding/skills'
import { awardUpdates, cardKey, CARDS, dayBefore, earnedAwards, frameOf, hasCard, nextTitle, oldCards, ownedTrophy, ownsCard, streakOf, titleOf, trophies, trophyKey, waitingAwards } from '../src/game/awards'
import type { Daily, SubtopicProgress } from '../src/shared/types'
import { gameState, levelOf, levelStart } from '../src/game/rules'
import { EMPTY } from '../src/practice/mastery'
import type { Mission } from '../src/story/mission'
import { EXTRA_KEY, withAnswer } from '../src/understanding/logic'

const apples = (missions: Mission[], count: number) =>
  missions.reduce<Record<string, SubtopicProgress>>((progress, m) => {
    const old = progress[m.subtopicId] ?? { answered: 0, correct: 0, recent: '', stages: {} }
    progress[m.subtopicId] = { ...old, stages: { ...old.stages, [m.templateId]: count } }
    return progress
  }, {})

describe('דרגות', () => {
  it('תשעה שמות עם חמישה כוכבים, ואחריהם אגדה', () => {
    expect([1, 5, 6, 11, 45, 46, 49].map(titleOf)).toEqual(['שוליה ★', 'שוליה ★★★★★', 'תלמיד מחקר ★', 'עוזר מעבדה ★', 'גאון ★★★★★', 'אגדה 1', 'אגדה 4'])
    expect([1, 5, 6, 45, 46, 80].map(frameOf)).toEqual([0, 0, 1, 8, 9, 9])
  })
  it('השם הבא', () => {
    expect(nextTitle(3)).toEqual([6, 'תלמיד מחקר'])
    expect(nextTitle(41)).toEqual([46, 'אגדה'])
    expect(nextTitle(46)).toBeNull()
  })
  it('הספים לפי התכנית, ואגדה כל 250,000', () => {
    expect([6, 11, 41, 46, 47].map(levelStart)).toEqual([75_000, 275_000, 4_100_000, 5_175_000, 5_425_000])
    expect([5_174_999, 5_175_000, 5_425_000].map(levelOf)).toEqual([45, 46, 47])
  })
})

describe('גביעי פרקים', () => {
  it('גביע על תפוח בכל שלב, וזהב על שלושה בכולם', () => {
    const [first] = chapters
    expect(trophies({})[0]).toBeNull()
    expect(trophies(apples(first!.missions, 1))[0]).toBe('done')
    expect(trophies(apples(first!.missions, 3))[0]).toBe('gold')
    expect(trophies(apples(first!.missions.slice(1), 3))[0]).toBeNull()
  })
})

describe('שמירת פרסים', () => {
  const [first] = chapters
  const done = trophyKey(0, 'done')
  const gold = trophyKey(0, 'gold')
  it('בפעם הראשונה הכול נשמר כפתוח, בלי מתנות', () => {
    expect(awardUpdates(undefined, earnedAwards(apples(first!.missions, 1)))).toEqual({ [done]: true })
    expect(awardUpdates(undefined, [])).toEqual({})
  })
  it('פרס חדש הוא מתנה סגורה, ומה שכבר נשמר לא משתנה', () => {
    expect(awardUpdates({}, [done])).toEqual({ [done]: false })
    expect(awardUpdates({ [done]: true }, [done])).toBeNull()
    expect(awardUpdates({ [done]: false }, [done])).toBeNull()
    expect(awardUpdates({ [done]: true }, earnedAwards(apples(first!.missions, 3)))).toEqual({ [gold]: false })
  })
  it('ישר לזהב נותן מתנה אחת', () => {
    expect(awardUpdates({}, earnedAwards(apples(first!.missions, 3)))).toEqual({ [gold]: false, [done]: true })
  })
  it('פרס שנשמר נשאר גם כשההתקדמות כבר לא מספיקה לו', () => {
    expect(ownedTrophy({}, { [gold]: true }, 0)).toBe('gold')
    expect(ownedTrophy({}, { [done]: false }, 0)).toBe('done')
    expect(ownedTrophy({}, {}, 0)).toBeNull()
    expect(ownsCard({}, { [cardKey(CARDS[0]!)]: true }, CARDS[0]!)).toBe(true)
  })
  it('מתנות שעוד לא נפתחו', () => {
    expect(waitingAwards({ [done]: false, [gold]: true })).toEqual([done])
  })
})

describe('קלפי מדענים', () => {
  it('לכל קלף יש נושא בתרגול ההשלמות', () => {
    expect(CARDS.map((c) => c.skillId).filter((id) => !skills.some((s) => s.id === id))).toEqual([])
  })
  it('רק אחרי שענו על כל השאלות בנושא', () => {
    const card = CARDS[0]!
    const items = skills.find((s) => s.id === card.skillId)!.items
    const answered = (count: number) => ({
      [EXTRA_KEY]: { answered: 0, correct: 0, recent: '', extra: Object.fromEntries(items.slice(0, count).map((i) => [i.id, 0])) },
    })
    expect(hasCard(answered(items.length - 1), card)).toBe(false)
    expect(hasCard(answered(items.length), card)).toBe(false)
  })
  it('רק על תשובות נכונות, וסבב חוזר משלים בלי נקודות נוספות', () => {
    const card = CARDS[0]!
    const items = skills.find((s) => s.id === card.skillId)!.items
    const all = (credit: 0 | 1) => items.reduce((p, i) => withAnswer(p, i.id, credit), EMPTY)
    const wrong = all(0)
    expect(hasCard({ [EXTRA_KEY]: wrong }, card)).toBe(false)
    const fixed = items.reduce((p, i) => withAnswer(p, i.id, 1), wrong)
    expect(hasCard({ [EXTRA_KEY]: fixed }, card)).toBe(true)
    expect(gameState({ [EXTRA_KEY]: fixed }).points).toBe(0)
    expect(hasCard({ [EXTRA_KEY]: all(1) }, card)).toBe(true)
  })
  it('קלף שהושג לפי הכלל הקודם נשמר בשמירה הראשונה', () => {
    const card = CARDS[0]!
    const items = skills.find((s) => s.id === card.skillId)!.items
    const progress = { [EXTRA_KEY]: items.reduce((p, i) => withAnswer(p, i.id, 0), EMPTY) }
    expect(awardUpdates(undefined, earnedAwards(progress), oldCards(progress))).toEqual({ [cardKey(card)]: true })
  })
})

describe('רצף בחזרה היומית', () => {
  const daily = (day: string, done: boolean, streak?: number): Daily => ({
    day,
    questions: [{ subtopicId: 's', templateId: 't', seed: 1 }],
    results: done ? [2] : [],
    streak,
  })
  it('יום שעבר', () => {
    expect(dayBefore('2027-01-01')).toBe('2026-12-31')
  })
  it('נספר מי שגמר היום או אתמול, ויום שהוחמץ מאפס', () => {
    expect(streakOf(undefined, '2026-12-23')).toBe(0)
    expect(streakOf(daily('2026-12-23', false, 3), '2026-12-23')).toBe(3)
    expect(streakOf(daily('2026-12-23', true, 3), '2026-12-23')).toBe(4)
    expect(streakOf(daily('2026-12-22', true, 3), '2026-12-23')).toBe(4)
    expect(streakOf(daily('2026-12-22', false, 3), '2026-12-23')).toBe(0)
    expect(streakOf(daily('2026-12-20', true, 3), '2026-12-23')).toBe(0)
  })
})
