import { beforeAll, describe, expect, it, vi } from 'vitest'
import { findSubtopic } from '../content/topics'
import { bonuses } from '../content/understanding/bonus'
import { skills } from '../content/understanding/skills'
import { gameState } from '../src/game/rules'
import { missions } from '../src/story/story'
import { bonusShare, closeGuess, EXTRA_KEY, extraOf, graphProblems, misplaced, problems, scrambled, shuffled, withAnswer, withBonus } from '../src/understanding/logic'
import type { Diagram, Item } from '../src/understanding/types'
import { storyQuestions } from '../content/story-questions'
import { addUnderstood, isWeak } from '../src/practice/mastery'

const items: Item[] = [...skills.flatMap((s) => s.items), ...bonuses.flatMap((b) => b.items)]
const diagram = (id: string) => items.find((i) => i.id === id) as Diagram

describe('תרגול ההשלמות ושלבי הבונוס', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it('לכל שאלה מזהה משלה ותת נושא קיים', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
    for (const item of items) expect(findSubtopic(item.subtopicId), item.id).not.toBeNull()
  })

  it('בכל שאלת בחירה התשובות שונות, ושום שבר לא כתוב בקו נטוי צמוד', () => {
    for (const item of items) {
      const texts = item.kind === 'choice' ? [item.ask, item.right, item.why, item.math ?? '', ...item.wrong.flat()] : [item.ask, item.why]
      if (item.kind === 'choice') {
        const options = shuffled(item)
        expect(new Set(options.map((o) => o.text)).size, item.id).toBe(item.wrong.length + 1)
        expect(options.filter((o) => o.explain === null).map((o) => o.text)).toEqual([item.right])
      }
      // יחידות כמו m/s מוצגות כשבר לבד
      for (const text of texts) expect(text.replace(/k?m\/(s²?|h)/g, ''), item.id).not.toMatch(/\S\/|\/\S/)
    }
    // התשובה הנכונה לא תמיד באותו מקום
    const places = items.flatMap((i) => (i.kind === 'choice' ? [shuffled(i).findIndex((o) => o.explain === null)] : []))
    expect(new Set(places).size).toBeGreaterThan(2)
  })

  it('בכל תרשים הכוחות הנכונים נמצאים ברשימה, ויש בה גם מלכודת', () => {
    for (const item of items) {
      if (item.kind !== 'diagram') continue
      for (const id of Object.keys(item.forces)) expect(item.offered, item.id).toContain(id)
      expect(item.offered.length, item.id).toBeGreaterThan(Object.keys(item.forces).length)
      expect(problems(item, item.forces), item.id).toEqual([])
    }
  })

  it('תשובות ידועות בתרשימים: כוח חסר, מיותר או הפוך', () => {
    const slide = diagram('diagrams-slide')
    expect(slide.forces).toEqual({ weight: 'down', normal: 'up', friction: 'left' })
    expect(problems(slide, { ...slide.forces, motion: 'right' })).toHaveLength(1)
    expect(problems(slide, { ...slide.forces, friction: 'right' })[0]).toContain('הכיוון')
    expect(problems(slide, { weight: 'down', normal: 'up' })[0]).toContain('חסר')
    expect(diagram('diagrams-thrown').forces).toEqual({ weight: 'down' })
    // במדרון: left הוא במעלה
    expect(diagram('brake-parked').forces.friction).toBe('left')
  })

  it('כל שלב בונוס נמצא ליד שלב קיים, ולכל שלב לכל היותר בונוס אחד', () => {
    const ids = missions.map((m) => m.templateId)
    for (const bonus of bonuses) expect(ids, bonus.id).toContain(bonus.after)
    expect(new Set(bonuses.map((b) => b.after)).size).toBe(bonuses.length)
  })

  it('נקודות: שאלה משלמת פעם אחת, ובונוס לפי הניסיון הטוב ביותר, בלי להיספר כהצלחה או כישלון', () => {
    const points = (extra: ReturnType<typeof extraOf>) => gameState({ [EXTRA_KEY]: extra }).points
    let extra = withAnswer(extraOf({}), 'a', 0.5)
    expect(points(extra)).toBe(100)
    extra = withAnswer(extra, 'a', 1)
    expect(points(extra)).toBe(100)
    extra = withAnswer(extra, 'b', 1)
    expect(points(extra)).toBe(300)

    const bonus = bonuses[0]!
    extra = withBonus(extra, bonus, bonusShare([1, 1, 0.5], 3))
    expect(extra.stages![bonus.id]).toBe(2)
    expect(points(extra)).toBe(300 + 2083)
    extra = withBonus(extra, bonus, 0)
    expect(points(extra)).toBe(300 + 2083)
    extra = withBonus(extra, bonus, 1)
    expect(extra.stages![bonus.id]).toBe(3)
    expect(points(extra)).toBe(2800)
    const state = gameState({ [EXTRA_KEY]: extra })
    expect([state.wins, state.losses]).toEqual([0, 0])
  })
})

/** מחשב כל קטע בשורה שיש בו רק חשבון, כדי לבדוק שהקטעים משני צדי השוויון שווים */
function sides(line: string) {
  return line.split('=').flatMap((part) => {
    const text = part
      .replace(/\s*(m\/s²|m\/s|km\/h|km|kg|N|m|s|h)\s*$/, '')
      .replaceAll('·', '*')
      .replaceAll('−', '-')
      .trim()
    return /^[\d\s.+\-*/()]+$/.test(text) && /\d/.test(text) ? [Function(`return (${text})`)() as number] : []
  })
}

describe('למצוא את הטעות ולהרכיב את הפתרון', () => {
  const mistakes = items.flatMap((i) => (i.kind === 'mistake' ? [i] : []))
  const orders = items.flatMap((i) => (i.kind === 'order' ? [i] : []))

  it('כל שורה נכונה מסתדרת בחשבון, והטעות היא במקום שכתוב', () => {
    const good = [...orders.flatMap((o) => o.lines), ...mistakes.flatMap((m) => [...m.lines.slice(0, m.wrongAt), m.fix])]
    for (const line of good) {
      const values = sides(line)
      for (const value of values) expect(value, line).toBeCloseTo(values[0]!)
    }
    for (const m of mistakes) {
      expect(m.wrongAt, m.id).toBeLessThan(m.lines.length)
      expect(new Set(m.lines).size, m.id).toBe(m.lines.length)
    }
  })

  it('השורות מוצגות מעורבבות, ורק הסדר הנכון מתקבל', () => {
    for (const o of orders) {
      const places = scrambled(o.id, o.lines.length)
      expect([...places].sort(), o.id).toEqual(o.lines.map((_, i) => i))
      expect(misplaced(places).length, o.id).toBe(1)
      expect(misplaced(o.lines.map((_, i) => i))).toEqual([])
    }
  })
})

describe('לצייר גרף ולנחש', () => {
  it('לכל רגע יש ערך נכון מתוך האפשרויות', () => {
    for (const item of items) {
      if (item.kind !== 'graph') continue
      expect(item.answer.length, item.id).toBe(item.times.length)
      for (const value of item.answer) expect(item.levels, item.id).toContain(value)
      expect(graphProblems(item, item.answer)).toEqual([])
      expect(graphProblems(item, item.answer.map(() => null))).toHaveLength(1)
    }
  })

  it('בכל ניחוש יש בציור סימון למרחק הנכון, והוא בתוך הסרגל', () => {
    for (const item of items) {
      if (item.kind !== 'guess') continue
      expect(item.answer, item.id).toBeLessThan(item.max)
      expect(item.scene().tries?.some((t) => t.mark && Math.abs(t.value - item.answer) < 1e-6), item.id).toBe(true)
    }
  })

  it('ניחוש קרוב מתקבל', () => {
    expect(closeGuess(60, 90, 64)).toBe(true)
    expect(closeGuess(60, 90, 66)).toBe(false)
  })
})

describe('אירוע גדול', () => {
  const calcs = items.flatMap((i) => (i.kind === 'number' ? [i] : []))
  it('בשורת החישוב של כל שאלה מופיעה התשובה, והקטעים מסתדרים בחשבון', () => {
    expect(calcs.length).toBeGreaterThan(0)
    for (const item of calcs) {
      const values = sides(item.math.replaceAll('²', '**2').replace(/\*\*2$/, '**2'))
      if (!item.math.includes('sin') && !item.math.includes('²')) for (const value of values) expect(value, item.id).toBeCloseTo(values[0]!)
      expect(item.math, item.id).toContain(String(item.answer))
    }
  })
})

describe('שאלות ההבנה בתוך שלבי המפה', () => {
  it('כל שאלה קיימת, ומופיעה לפני אחד הסעיפים של השלב', () => {
    for (const [missionId, { itemId, after }] of Object.entries(storyQuestions)) {
      const mission = missions.find((m) => m.templateId === missionId)!
      expect(mission, missionId).toBeDefined()
      expect(after, missionId).toBeLessThan(mission.sections!.parts.length)
      expect(skills.flatMap((s) => s.items).some((i) => i.id === itemId), itemId).toBe(true)
    }
  })
})

describe('השלמות', () => {
  const p = (recent: string, understood?: string) => ({ answered: recent.length, correct: 0, recent, understood })
  it('דורשת לפחות שתי טעויות, שהן לפחות 40% מהתשובות', () => {
    expect(isWeak(p(''))).toBe(false)
    expect(isWeak(p('0'))).toBe(false)
    expect(isWeak(p('00'))).toBe(true)
    expect(isWeak(p('11100'))).toBe(true)
    expect(isWeak(p('111100'))).toBe(false)
  })
  it('סופרת גם טעויות בשאלות ההבנה', () => {
    expect(isWeak(p('0', '0'))).toBe(true)
    expect(addUnderstood(undefined, false)).toMatchObject({ answered: 0, understood: '0' })
    expect(addUnderstood(p('', '1111111111'), false).understood).toBe('1111111110')
  })
})
