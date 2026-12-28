import { describe, expect, it, vi } from 'vitest'
import { topicOf } from '../src/tasks/chain/topics'
import type { ChainItem, Start, Step } from '../src/tasks/chain/types'
import { gradeFrom, verdictOf, type Answers, type Rules } from '../src/tasks/marking'
import { slotLabel, slotsOf, shuffled } from '../src/tasks/slots'
import type { Item } from '../src/tasks/tasks'

vi.mock('../src/shared/firebase', () => ({ auth: { currentUser: null } }))

const start = (topic: string, values: Record<string, number> = {}): Start => {
  const t = topicOf(topic)!
  return { topic, story: t.story, names: t.bodies.map((b) => b.start), values: { ...Object.fromEntries(t.fields.map((x) => [x.key, x.start])), ...values } }
}
const ask = (asks: string[], end?: [string, number?], more: Partial<Step> = {}): Step => ({ type: 'ask', asks, mode: 'type', ...(end && { end: { id: end[0], value: end[1] ?? 0 } }), ...more })
const chain = (from: Start, ...steps: Step[]): ChainItem[] => steps.map((step, i) => ({ kind: 'chain', seed: 5, step, g: 10, ...(i ? { part: true } : { start: from }) }))
const see = (items: Item[], id: string, answers: Answers, rules: Rules = { tolerance: 2 }) => {
  const slot = items.flatMap((_, i) => slotsOf(items, i)).find((s) => s.id === id)!
  const v = verdictOf(items, slot, answers, rules)!
  return [v.kind, v.points]
}

/** רכב: 5 שניות בתאוצה 2 עד מהירות 10, ואז 10 שניות במהירות קבועה */
const car = chain(start('line'), ask(['v', 'x'], ['time', 5]), ask(['dx', 'x'], ['time', 10], { type: 'change', change: { id: 'steady', values: {} } }))
/** ארגז 10 ק״ג, כוח 40, מקדמים 0.3 ו־0.2: תאוצה 2 */
const box = chain(start('force'), ask(['f', 'a', 'v'], ['time', 5]), ask(['x'], ['time', 5]))

describe('אבחון תשובות בשאלה בסעיפים', () => {
  it('נכון, עיגול וקרוב', () => {
    expect(see(car, '0:v', { '0:v': 10 })).toEqual(['right', 1])
    expect(see(car, '0:v', { '0:v': 10.15 })).toEqual(['round', 1])
    expect(see(car, '0:v', { '0:v': 10.4 })).toEqual(['near', 0])
    expect(see(car, '0:v', { '0:v': 17 })).toEqual(['unknown', 0])
    const slow = chain(start('line', { a: 0.004 }), ask(['v'], ['time', 2]))
    // 0.008 שעוגל ל־0.01
    expect(see(slow, '0:v', { '0:v': 0.01 })).toEqual(['round', 1])
  })
  it('טעות נגררת מסעיף קודם ומאותו סעיף, ולפי בחירת המורה', () => {
    // כתב 8 במקום 10, ואז 8 כפול 10
    expect(see(car, '1:dx', { '0:v': 8, '1:dx': 80 })).toEqual(['carried', 1])
    expect(see(car, '1:dx', { '0:v': 8, '1:dx': 80 }, { carried: 'deduct' })).toEqual(['carried', 0])
    expect(see(car, '1:x', { '0:v': 8, '0:x': 20, '1:x': 100 })).toEqual(['carried', 1])
    // התאוצה של התלמיד 3, והמהירות יצאה ממנה
    expect(see(box, '0:v', { '0:a': 3, '0:v': 15 })).toEqual(['carried', 1])
    // חיכוך 30 נותן תאוצה 1
    expect(see(box, '0:a', { '0:f': 30, '0:a': 1 })).toEqual(['carried', 1])
    // לא קשור למה שכתב קודם
    expect(see(car, '1:dx', { '0:v': 8, '1:dx': 63 })).toEqual(['unknown', 0])
  })
  it('אחרי ״ידוע כי״ אין טעות נגררת', () => {
    const known = chain(start('line'), ask(['v'], ['time', 5]), ask(['dx'], ['time', 10], { type: 'change', change: { id: 'steady', values: {} }, recap: true }))
    expect(see(known, '1:dx', { '0:v': 8, '1:dx': 80 })[0]).not.toBe('carried')
  })
  it('g אחר מזוהה גם כשהסטייה המותרת גדולה, ובמטלה הוא מתקבל', () => {
    const rest = chain(start('force'), ask(['N']))
    expect(see(rest, '0:N', { '0:N': 100 })).toEqual(['right', 1])
    expect(see(rest, '0:N', { '0:N': 98.1 }, { tolerance: 5 })).toEqual(['otherG', 0])
    expect(see(rest, '0:N', { '0:N': 98.1 }, { anyG: true })).toEqual(['otherG', 1])
  })
  it('טעויות מוכרות', () => {
    const kinds = (items: Item[], id: string, value: number) => {
      const slot = items.flatMap((_, i) => slotsOf(items, i)).find((s) => s.id === id)!
      return verdictOf(items, slot, { [id]: value }, {})!.teacher
    }
    // חישב עם 0.3: 40 − 30 = 10, תאוצה 1
    expect(kinds(box, '0:a', 1)).toMatch(/הסטטי הוצב במקום הקינטי/)
    expect(kinds(box, '0:a', 4)).toMatch(/כוח החיכוך/)
    expect(kinds(box, '0:a', -2)).toMatch(/המספר נכון, עם סימן אחר/) // לא נקבע כיוון חיובי
    expect(kinds(car, '0:v', 36)).toMatch(/km\/h/)
    expect(kinds(car, '1:dx', 125)).toMatch(/המיקום, ולא ההעתק/)
    expect(kinds(car, '0:x', 50)).toMatch(/½/)
    const slope = chain(start('slope', { mus: 0, mu: 0 }), ask(['a']))
    expect(kinds(slope, '0:a', 8.66)).toMatch(/sin ל־cos/)
  })
  it('סימון כוחות: מה חסר ומה מיותר', () => {
    const items = chain(start('force'), ask(['which']))
    const [slot] = slotsOf(items, 0)
    expect(see(items, '0:which', { '0:which': slot!.value })).toEqual(['right', 1])
    expect(verdictOf(items, slot!, { '0:which': slot!.value - 1 }, {})!.teacher).toMatch(/לא סימן/)
    expect(slotLabel(slot!, 1)).toBe(slot!.marks![0])
  })
})

describe('תשובות לבחירה', () => {
  const items = chain(start('force'), ask(['a'], undefined, { mode: 'choice', other: true }))
  const slot = slotsOf(items, 0)[0]!
  it('הנכונה, ושלוש שגויות שלא קרובות אליה', () => {
    expect(slot.choices).toHaveLength(4)
    expect(slot.choices!.filter((c) => c.value === 2)).toHaveLength(1)
    // תשובות של טעויות מוכרות: בלי חיכוך, ועם המקדם הסטטי
    expect(slot.choices!.map((c) => c.value)).toEqual(expect.arrayContaining([1, 4]))
  })
  it('ערבוב: אותן תשובות, סדר קבוע לכל תלמיד, ושונה בין תלמידים', () => {
    const order = (who: string) => shuffled(slot.choices!, slot.id, who).map((c) => c.value).join()
    expect(order('dana')).toBe(order('dana'))
    expect(new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(order)).size).toBeGreaterThan(2)
  })
})

it('הציון: משקל שווה לכל סעיף, והניקוד בסעיף מתחלק בין השאלות שבו', () => {
  const answers = { '0:v': 10, '0:x': 1, '1:dx': 100, '1:x': 125 }
  expect(gradeFrom(car, (slot) => verdictOf(car, slot, answers, {})?.points ?? 0)).toBe(75)
})
