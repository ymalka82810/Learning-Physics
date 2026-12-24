import { describe, expect, it } from 'vitest'
import { diagnose } from '../src/tasks/chain/diagnose'
import { leadText, solve } from '../src/tasks/chain/engine'
import type { Start, Step } from '../src/tasks/chain/types'

// רכב ממנוחה בתאוצה 2: אחרי 10 שניות 100 מטר ו־20 m/s, ואחרי 7 שניות 49 מטר ו־14 m/s
const start: Start = { topic: 'line', story: '', names: [{ text: 'רכב', gender: 'm' }], values: { x0: 0, v0: 0, a: 2 } }
const first: Step = { type: 'ask', end: { id: 'time', value: 10 }, asks: ['x'], mode: 'type' }
const back: Step = { type: 'ask', end: { id: 'atTime', value: 7 }, asks: ['x', 'v', 'a'], mode: 'type' }
const next: Step = { type: 'ask', end: { id: 'time', value: 5 }, asks: ['x'], mode: 'type' }

describe('שאלה על רגע שבתוך סעיף קודם', () => {
  const solved = solve(start, [first, back, next], 10)

  it('מחשבים את המצב ברגע ההוא, והסיפור ממשיך מהמקום שבו היה', () => {
    expect(solved.map((s) => s.problem)).toEqual([null, null, null])
    expect(solved[1]!.answers.map((a) => a.value)).toEqual([49, 14, 2])
    expect(solved[2]!.answers[0]!.value).toBe(225)
  })

  it('השאלה אומרת את הרגע, ואין משפט של המשך תנועה', () => {
    for (const a of solved[1]!.answers) {
      expect(a.ask).toContain('לאחר 7 s מתחילת התנועה')
      expect(a.ask).not.toContain('קטע')
    }
    expect(leadText(start, back, solved[1]!, 1)).toBe('')
  })

  it('רגע שנמצא בקטע מוקדם יותר, אחרי שינוי', () => {
    const slow: Step = { type: 'change', change: { id: 'brake', values: { a: 4 } }, end: { id: 'time', value: 5 }, asks: ['v'], mode: 'type' }
    const all = solve(start, [first, slow, back], 10)
    expect(all[2]!.answers.map((a) => a.value)).toEqual([49, 14, 2])
    const late = solve(start, [first, slow, { ...back, end: { id: 'atTime', value: 12 } }], 10)
    expect(late[2]!.answers.map((a) => a.value)).toEqual([132, 12, -4])
  })

  it('מה שנמדד לאורך קטע לא נשאל על רגע שעבר', () => {
    expect(solve(start, [first, { ...back, asks: ['dx'] }], 10)[1]!.problem).toContain('ברגע עצמו')
  })

  it('טעות נגררת לא מזיזה את הסיפור', () => {
    const mine = solve(start, [first, back, next], 10, { given: { '1:x': 60 } })
    expect(mine[2]!.answers[0]!.value).toBe(225)
    const place = { start, steps: [first, back], index: 1, g: 10 }
    expect(diagnose(place, solved[1]!.answers[0]!, 49, {}, 0.02).kind).toBe('right')
  })
})
