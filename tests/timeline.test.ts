import { describe, expect, it } from 'vitest'
import { people, timeline } from '../src/messages/timeline'
import type { Inquiry, Reply } from '../src/shared/types'

const at = (ms: number) => ({ toMillis: () => ms }) as never
const inquiry = (id: string, uid: string, ms: number, more: Partial<Inquiry> = {}) =>
  ({ id, uid, name: uid, status: 'answered', text: id, createdAt: at(ms), updatedAt: at(ms), question: null, device: null, ...more }) as Inquiry
const reply = (id: string, ms: number, fromAdmin: boolean) => ({ id, uid: 'x', name: 'x', fromAdmin, text: id, at: at(ms) }) as Reply

describe('פניות כשיחה אחת', () => {
  it('מחבר את כל הפניות והתשובות לפי הזמן', () => {
    const found = timeline([inquiry('b', 'dana', 30), inquiry('a', 'dana', 10)], { a: [reply('r', 20, true)], b: [reply('s', 40, true)] })
    expect(found.map((m) => m.text)).toEqual(['a', 'r', 'b', 's'])
  })
  it('פנייה שמנהל פתח מוצגת כהודעה ממנו', () => {
    const [first] = timeline([inquiry('a', 'dana', 1, { from: { uid: 'head', name: 'יוחאי' } })], {})
    expect([first!.uid, first!.name, first!.fromAdmin]).toEqual(['head', 'יוחאי', true])
  })
  it('מה שנפתח לא נשאר לא נקרא, גם בלי תשובה', () => {
    const inbox = [inquiry('a', 'dana', 10, { status: 'new' })]
    expect(people(inbox)[0]!.unread).toBe(true)
    expect(people(inbox, { site_dana: at(20) })[0]).toMatchObject({ unread: false, waiting: true })
    expect(people(inbox, { site_dana: null })[0]!.unread).toBe(false)
    expect(people(inbox, { site_dana: at(5) })[0]!.unread).toBe(true)
  })
  it('שורה לכל אדם, ומי שמחכה ראשון', () => {
    const list = people([inquiry('c', 'omer', 30), inquiry('b', 'dana', 20), inquiry('a', 'dana', 10, { status: 'new' })])
    expect(list.map((p) => [p.uid, p.waiting, p.about])).toEqual([
      ['dana', true, 'b'],
      ['omer', false, 'c'],
    ])
  })
})
