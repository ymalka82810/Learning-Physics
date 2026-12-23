import { describe, expect, it } from 'vitest'
import { lastDays, minutesByHour, showMinutes, totals } from '../src/study/activity'
import type { DayActivity } from '../src/shared/types'

const days: DayActivity[] = [{ 17: { minutes: 10, answered: 3, correct: 2 }, 18: { minutes: 5.5 } }, { 17: { minutes: 20, answered: 1 } }]

describe('פעילות התלמידים', () => {
  it('סיכום ימים', () => {
    expect(totals(days)).toEqual({ minutes: 35.5, answered: 4, correct: 2 })
    expect(totals([])).toEqual({ minutes: 0, answered: 0, correct: 0 })
  })
  it('לפי שעה ביממה', () => {
    const hours = minutesByHour(days)
    expect(hours).toHaveLength(24)
    expect([hours[16], hours[17], hours[18]]).toEqual([0, 30, 5.5])
  })
  it('נתון משובש לא שובר את המסך של המנהל', () => {
    const bad = [{ 3: { minutes: 'x', answered: -5 }, 4: null }] as unknown as DayActivity[]
    expect(totals(bad)).toEqual({ minutes: 0, answered: 0, correct: 0 })
  })
  it('שבעה ימים כולל היום, גם במעבר שנה', () => {
    expect(lastDays('2027-01-02', 7)).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  })
  it('זמן במילים', () => {
    expect([0, 0.3, 42, 59.7, 75].map(showMinutes)).toEqual(['0 דק׳', '1 דק׳', '42 דק׳', '1:00 שעות', '1:15 שעות'])
  })
})
