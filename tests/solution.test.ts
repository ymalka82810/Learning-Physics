import { Bytes } from 'firebase/firestore'
import { clockName, minutesProblem } from '../src/tasks/exams'
import { describe, expect, it } from 'vitest'
import { chunksNeeded, freeSlots, isPdf, joinChunks, pageName, SLOTS } from '../src/tasks/solution'

const chunk = (group: string, part: number, parts: number, slot: string, order: number, bytes: number[]) => ({ group, part, parts, slot, order, type: 'application/pdf', data: Bytes.fromUint8Array(new Uint8Array(bytes)) })

describe('דף פתרון', () => {
  it('מחבר חתיכות לקבצים, לפי הסדר', () => {
    const pages = joinChunks([chunk('b', 1, 2, '02', 2, [3]), chunk('b', 0, 2, '01', 2, [2]), chunk('a', 0, 1, '00', 1, [1])])
    expect(pages.map((p) => [p.group, [...p.data], p.slots, p.broken])).toEqual([
      ['a', [1], ['00'], undefined],
      ['b', [2, 3], ['01', '02'], undefined],
    ])
    expect(freeSlots(pages)[0]).toBe('03')
    expect(freeSlots(pages)).toHaveLength(SLOTS - 3)
  })
  it('קובץ שנקטע מסומן', () => {
    expect(joinChunks([chunk('a', 0, 2, '00', 1, [1])])[0]!.broken).toBe(true)
  })
  it('כמה חתיכות צריך', () => {
    expect([1, 900_000, 900_001, 9_000_000].map(chunksNeeded)).toEqual([1, 1, 2, 10])
  })
  it('השם שהמורה ביקש', () => {
    expect(pageName('דנה לוי', 'exam', 2, 'image/jpeg')).toBe('דנה לוי - פתרון המבחן - עמוד 2.jpg')
    expect(pageName('דנה', 'task', 1, 'application/pdf')).toBe('דנה - פתרון המטלה - עמוד 1.pdf')
  })
  it('מזהה PDF גם בלי סוג', () => {
    expect(isPdf({ type: '', name: 'scan.PDF' })).toBe(true)
    expect(isPdf({ type: 'image/jpeg', name: 'a.jpg' })).toBe(false)
  })
})

describe('זמן חופשי למבחן', () => {
  it('עד חמש שעות, בדקות שלמות', () => {
    for (const ok of [1, 100, 180, 300]) expect(minutesProblem(ok)).toBeNull()
    for (const bad of [0, 301, 1.5, NaN, -10]) expect(minutesProblem(bad)).not.toBeNull()
  })
  it('שעון עם שעות', () => {
    expect([59, 2700, 3600, 7505, 18000].map(clockName)).toEqual(['0:59', '45:00', '1:00:00', '2:05:05', '5:00:00'])
  })
})
