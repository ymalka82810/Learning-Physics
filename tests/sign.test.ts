import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setSignRule, signNote } from '../src/questions/sign'
import { verdictOf } from '../src/tasks/marking'
import { slotsOf } from '../src/tasks/slots'
import type { Item } from '../src/tasks/tasks'

const car = { text: 'רכב', gender: 'm' as const }
const braking = (v0: number): Item[] => [
  { kind: 'chain', start: { topic: 'line', names: [car], story: 'רכב נוסע בכביש ישר.', values: { x0: 0, v0, a: 0 } }, step: { type: 'change', change: { id: 'brake', values: { a: 4 } }, mode: 'type', end: { id: 'time', value: 3 }, asks: ['a'] } } as unknown as Item,
]
const asked = (ask: string, context = '', unit = 'm/s²') => ({ ask, context, unit })

describe('מספר נכון עם סימן אחר', () => {
  beforeAll(() => setSignRule(true))
  afterAll(() => setSignRule(false))

  it('כששואלים על גודל מתקבל בלי קשר לכיוון', () => {
    expect(signNote(asked('מה גודל התאוטה?', 'הכיוון החיובי הוא ימינה.'), -4, 4)).toContain('בלי מינוס')
  })
  it('בלי כיוון חיובי שני הסימנים מתקבלים', () => {
    expect(signNote(asked('מהי תאוצת הרכב?'), 4, -4)).toContain('עם מינוס')
    expect(signNote(asked('מה המהירות?', '', 'm/s'), -20, 20)).not.toBeNull()
  })
  it('כשנקבע כיוון, או שהסימן חלק מהתשובה, זו טעות', () => {
    expect(signNote(asked('מהי תאוצת הארגז?', 'הכיוון החיובי הוא במורד המדרון.'), 1, -1)).toBeNull()
    expect(signNote(asked('מהי מהירות הרכב?', 'הרכב נע במהירות קבועה של −10 m/s', 'm/s'), 10, -10)).toBeNull()
    expect(signNote(asked('מהו מיקום הרכב?', '', 'm'), -30, 30)).toBeNull()
    expect(signNote(asked('מהו רכיב x של הכוח השקול?', '', 'N'), 50, -50)).toBeNull()
    expect(signNote(asked('כמה זמן?', '', 's'), -4, 4)).toBeNull()
    expect(signNote(asked('מה המהירות?', '', 'm/s'), -7, 20)).toBeNull()
  })
  it('במטלה מקבלים ניקוד מלא, עם הערה', () => {
    const items = braking(20)
    const slot = slotsOf(items, 0)[0]!
    expect(slot.value).toBe(-4)
    expect(verdictOf(items, slot, { [slot.id]: 4 }, {})).toMatchObject({ kind: 'sign', points: 1 })
  })
})

describe('אצל מי שאינו מנהל האתר', () => {
  it('שום דבר לא משתנה', () => {
    const items = braking(20)
    const slot = slotsOf(items, 0)[0]!
    expect(verdictOf(items, slot, { [slot.id]: 4 }, {})).toMatchObject({ kind: 'slip', points: 0 })
  })
})
