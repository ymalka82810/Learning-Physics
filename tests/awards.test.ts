import { describe, expect, it } from 'vitest'
import { chapters } from '../content/story'
import { skills } from '../content/understanding/skills'
import { CARDS, dayBefore, earnedAwards, frameOf, hasCard, newAwards, streakOf, titleOf, trophies } from '../src/game/awards'
import type { Daily, SubtopicProgress } from '../src/shared/types'
import type { Mission } from '../src/story/mission'
import { EXTRA_KEY } from '../src/understanding/logic'

const apples = (missions: Mission[], count: number) =>
  missions.reduce<Record<string, SubtopicProgress>>((progress, m) => {
    const old = progress[m.subtopicId] ?? { answered: 0, correct: 0, recent: '', stages: {} }
    progress[m.subtopicId] = { ...old, stages: { ...old.stages, [m.templateId]: count } }
    return progress
  }, {})

describe('תארים', () => {
  it('לפי הרמה', () => {
    expect([1, 2, 3, 6, 10, 15, 40].map(titleOf)).toEqual(['שוליה', 'שוליה', 'עוזר מעבדה', 'חוקר', 'מדען', 'פרופסור', 'פרופסור'])
    expect(frameOf(1)).toBe(0)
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

describe('טקס קבלה', () => {
  it('רק על מה שעוד לא נראה', () => {
    const earned = earnedAwards(apples(chapters[0]!.missions, 1))
    expect(earned).toEqual(['trophy:0:done'])
    expect(newAwards([], earned)).toEqual(['trophy:0:done'])
    expect(newAwards(earned, earned)).toEqual([])
    expect(newAwards(earned, earnedAwards(apples(chapters[0]!.missions, 3)))).toEqual(['trophy:0:gold'])
  })
  it('ישר לזהב נותן טקס אחד', () => {
    expect(newAwards([], earnedAwards(apples(chapters[0]!.missions, 3)))).toEqual(['trophy:0:gold'])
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
    expect(hasCard(answered(items.length), card)).toBe(true)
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
