import { describe, expect, it } from 'vitest'
import { chapters } from '../content/story'
import { skills } from '../content/understanding/skills'
import { existsSync, readdirSync } from 'node:fs'
import { items } from '../content/items'
import { allCards, guests, scientists } from '../content/scientists'
import { findSubtopic } from '../content/topics'
import { WORLD_KEY } from '../content/worlds'
import { bonuses } from '../content/understanding/bonus'
import { awardUpdates, cardKey, cardsLeft, collectionCards, completesSet, dayBefore, drawCards, earnedAwards, frameOf, hasCard, nextTitle, oldCards, ownedTrophy, hasMet, isRare, isTicket, ownsCard, streakOf, ticketUpdates, titleOf, tierOf, knowsFriction, trophies, trophyKey, waitingAwards, worldKey, type SavedAwards } from '../src/game/awards'
import type { Daily, SubtopicProgress } from '../src/shared/types'
import { gameState, levelOf, levelStart } from '../src/game/rules'
import { EMPTY } from '../src/practice/mastery'
import type { Mission } from '../src/story/mission'
import { EXTRA_KEY, withAnswer } from '../src/understanding/logic'

const CARDS = allCards.filter((c) => c.skillId)

const apples = (missions: Mission[], count: number) =>
  missions.reduce<Record<string, SubtopicProgress>>((progress, m) => {
    const old = progress[m.subtopicId] ?? { answered: 0, correct: 0, recent: '', stages: {} }
    progress[m.subtopicId] = { ...old, stages: { ...old.stages, [m.templateId]: count } }
    return progress
  }, {})

describe('דרגות', () => {
  it('תשעה שמות עם חמש רמות, ואחריהם אגדה', () => {
    expect([1, 5, 6, 11, 45, 46, 49].map(titleOf)).toEqual(['שוליה, רמה 1', 'שוליה, רמה 5', 'תלמיד מחקר, רמה 1', 'עוזר מעבדה, רמה 1', 'גאון, רמה 5', 'אגדה 1', 'אגדה 4'])
    expect([1, 5, 6, 13, 45, 46, 80].map(tierOf)).toEqual([1, 5, 1, 3, 5, 5, 5])
    expect([1, 5, 6, 45, 46, 80].map(frameOf)).toEqual([0, 0, 1, 8, 9, 9])
  })
  it('יש ציור לכל תגית, עם מקדמי חיכוך ובלעדיהם', () => {
    for (let shape = 0; shape < 10; shape++)
      for (let tier = 1; tier <= 5; tier++)
        for (const mu of ['', '-mu']) expect(existsSync(`public/ranks/${shape}-${tier}${mu}.webp`), `${shape}-${tier}${mu}`).toBe(true)
  })

  it('לכל דרגה חדשה יש אנימציית מעבר', () => {
    for (let shape = 1; shape <= 9; shape++) expect(existsSync(`public/ranks/up/${shape}.webp`), `up/${shape}`).toBe(true)
  })
  it('מקדמי החיכוך מופיעים אחרי שעסקו בחיכוך', () => {
    expect(knowsFriction({})).toBe(false)
    expect(knowsFriction({ 'newton-1': { answered: 3, correct: 3, recent: '111' } })).toBe(false)
    expect(knowsFriction({ 'newton-8': { answered: 1, correct: 0, recent: '0' } })).toBe(true)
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
    expect(awardUpdates(undefined, earnedAwards(apples(first!.missions, 1)))).toMatchObject({ [done]: true })
    expect(awardUpdates(undefined, [])).toEqual({})
  })
  it('פרס חדש הוא מתנה סגורה, ומה שכבר נשמר לא משתנה', () => {
    expect(awardUpdates({}, [done])).toEqual({ [done]: false })
    expect(awardUpdates({ [done]: true }, [done])).toBeNull()
    expect(awardUpdates({ [done]: false }, [done])).toBeNull()
    expect(awardUpdates({ [done]: true }, earnedAwards(apples(first!.missions, 3)))).toMatchObject({ [gold]: false })
  })
  it('ישר לזהב נותן מתנה אחת', () => {
    expect(awardUpdates({}, earnedAwards(apples(first!.missions, 3)))).toMatchObject({ [gold]: false, [done]: true })
  })
  it('פרס שנשמר נשאר גם כשההתקדמות כבר לא מספיקה לו', () => {
    expect(ownedTrophy({}, { [gold]: true }, 0)).toBe('gold')
    expect(ownedTrophy({}, { [done]: false }, 0)).toBe('done')
    expect(ownedTrophy({}, {}, 0)).toBeNull()
    expect(ownsCard({}, { [cardKey(CARDS[0]!)]: true }, CARDS[0]!)).toBe(true)
  })
  it('מתנות שעוד לא נפתחו', () => {
    expect(waitingAwards({}, { [done]: false, [gold]: true })).toEqual([done])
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

describe('מדענים אורחים', () => {
  const card = guests[0]!
  const items = skills.find((s) => s.id === card.skillId)!.items
  const progress = { [EXTRA_KEY]: items.reduce((p, i) => withAnswer(p, i.id, 1), EMPTY) }
  it('לא ניתנים עד שהעולם שלהם נבנה, וגם לא נספרים באוסף', () => {
    expect(hasCard(progress, card)).toBe(false)
    expect(earnedAwards(progress)).not.toContain(cardKey(card))
    expect(collectionCards(progress, {})).toEqual(scientists.flatMap((s) => s.cards))
  })
  it('מי שכבר קיבל קלף כזה שומר אותו, גם אם המתנה עוד לא נפתחה', () => {
    for (const opened of [true, false]) {
      const saved = { [cardKey(card)]: opened }
      expect(ownsCard({}, saved, card)).toBe(true)
      expect(collectionCards({}, saved)).toContain(card)
    }
  })
})

describe('ציורים וסיפורים', () => {
  it('לכל קלף יש סיפור מורחב, ולכל גביע תמונה עומדת לאוסף', () => {
    for (const card of allCards) expect(card.more.length, card.id).toBeGreaterThan(60)
    for (const { land } of chapters)
      for (const gold of ['', '-gold']) expect(existsSync(`public/awards/still/trophy-${land}${gold}.webp`)).toBe(true)
  })
  it('לכל גביע יש ציור גדול וסיבוב', () => {
    const cups = [`world-${WORLD_KEY}`, ...chapters.flatMap(({ land }) => [`trophy-${land}`, `trophy-${land}-gold`])]
    expect(cups.filter((c) => !existsSync(`public/awards/big/${c}.webp`) || !existsSync(`public/awards/spin/${c}.webp`))).toEqual([])
  })
  it('לכל קלף, מדליה וסקין יש גם ציור גדול לפתיחת המתנה', () => {
    const awards = readdirSync('public/awards').filter((f) => /^(card|medal)-.*\.webp$/.test(f))
    expect(awards.filter((f) => !existsSync(`public/awards/big/${f}`))).toEqual([])
    const skins = items.map((item) => Object.values(item.images ?? {})[0]).filter((path) => path !== undefined)
    expect(skins.filter((path) => !existsSync(`public/${path.replace('skins/', 'skins/big/')}`))).toEqual([])
  })
})

describe('סטים של מדענים', () => {
  const met = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { ...EMPTY, answered: 1 }]))
  const withBonuses = (progress: Record<string, SubtopicProgress>, count: number) => ({
    ...progress,
    [EXTRA_KEY]: { ...EMPTY, stages: Object.fromEntries(bonuses.slice(0, count).map((b) => [b.id, 1])) },
  })

  it('חמישה קלפים לכל מדען: אחד ראשון, אחד נדיר, מזהים שונים וציור לכל אחד', () => {
    for (const s of scientists) {
      expect(s.cards.map((c) => c.kind).filter(Boolean).sort(), s.name).toEqual(['first', 'rare'])
      expect(s.cards).toHaveLength(5)
      expect(s.subtopics.filter((id) => !findSubtopic(id))).toEqual([])
    }
    expect(new Set(allCards.map((c) => c.id)).size).toBe(allCards.length)
    expect(allCards.filter((c) => !existsSync(`public/awards/card-${c.art}.webp`))).toEqual([])
  })
  it('הקלף הראשון מגיע כשמגיעים לנושא של המדען', () => {
    expect(scientists.filter((s) => hasMet({}, s))).toEqual([])
    expect(earnedAwards(met('units-1'))).toEqual(['card:archimedes-screw'])
  })
  it('כרטיס על שלב בונוס ועל כל דרגה שנייה, רק כשיש קלף בשבילו', () => {
    expect(ticketUpdates(withBonuses(met('units-1'), 1), undefined)).toBeNull()
    expect(ticketUpdates(withBonuses({}, 2), {})).toBeNull()
    expect(ticketUpdates(withBonuses(met('units-1'), 2), {})).toEqual({ 'pick:bonus-race': false, 'pick:bonus-graph': false })
    // לארכימדס שלושה קלפים שכרטיס נותן, ולכן הכרטיסים הבאים מחכים למדען הבא
    const many = withBonuses(met('units-1'), 5)
    const first = ticketUpdates(many, {})!
    expect(Object.keys(first)).toHaveLength(3)
    expect(ticketUpdates(many, first)).toBeNull()
    expect(Object.keys(ticketUpdates({ ...many, ...met('fall-1') }, first)!)).toHaveLength(2)
    const story = apples(chapters.flatMap((c) => c.missions), 3)
    expect(Object.keys(ticketUpdates(story, {})!).filter((key) => key.startsWith('rank:'))).toContain('rank:2')
  })
  it('כרטיסים ממלאים את כל הקלפים חוץ מהנדירים, בלי כפילויות', () => {
    // סיפור ובונוסים מושלמים, בלי תרגול
    const progress = withBonuses(apples(chapters.flatMap((c) => c.missions), 3), bonuses.length)
    let saved: SavedAwards = Object.fromEntries(earnedAwards(progress).map((key) => [key, true]))
    for (let i = 0; i < 200; i++) {
      saved = { ...saved, ...ticketUpdates(progress, saved) }
      const ticket = waitingAwards(progress, saved).find(isTicket)
      if (!ticket) break
      const [card] = drawCards(cardsLeft(progress, saved, isRare(ticket)), 1)
      expect(cardKey(card!) in saved).toBe(false)
      saved = { ...saved, [ticket]: true, [cardKey(card!)]: true }
    }
    const missing = scientists.flatMap((s) => s.cards).filter((c) => !ownsCard(progress, saved, c))
    expect(missing.filter((c) => c.kind !== 'rare')).toEqual([])
    // קלף נדיר אחד לכל מדליה של כסף או זהב
    const tickets = Object.keys(saved).filter(isRare).length
    expect(tickets).toBeGreaterThan(0)
    expect(missing).toHaveLength(scientists.length - tickets)
    expect(completesSet(progress, saved, missing[0]!)).toBe(true)
  })
  it('כרטיס שהקלף שלו כבר הגיע בדרך אחרת לא מוצג', () => {
    const cards = Object.fromEntries(scientists[0]!.cards.map((c) => [cardKey(c), true]))
    expect(waitingAwards(met('units-1'), { ...cards, 'rank:2': false })).toEqual([])
  })
})

describe('גביע העולם', () => {
  it('על גביע בכל הפרקים, גם כשחלקם כבר נשמרו', () => {
    const all = apples(chapters.flatMap((c) => c.missions), 1)
    expect(earnedAwards(all)).toContain(worldKey)
    const last = apples(chapters.at(-1)!.missions, 1)
    expect(earnedAwards(last)).not.toContain(worldKey)
    const saved = Object.fromEntries(chapters.slice(0, -1).map((_, i) => [trophyKey(i, 'done'), true]))
    expect(earnedAwards(last, saved)).toContain(worldKey)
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
