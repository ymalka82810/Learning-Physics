import { describe, expect, it } from 'vitest'
import { linear } from '../src/calculator/editor'
import { showAnswer } from '../src/questions/engine'
import { LAWS, solveLaw } from '../src/tasks/laws'
import { solve } from '../src/tasks/chain/engine'
import { TOPICS } from '../src/tasks/chain/topics'
import { newStep } from '../src/tasks/chain/SectionForm'
import { newStart } from '../src/tasks/chain/StartForm'
import type { Solved, Step } from '../src/tasks/chain/types'
import { framesOf, resultOf, typedState, type Frame } from '../src/tasks/running/presses'

const one = (math: string, before?: string, pool: number[] = []) => framesOf([...(before ? [{ text: '', math: before }] : []), { text: '', math }], pool).at(-1)!
const typedIn = (frame: Frame) => linear(typedState(frame.presses).row, '0')
const poolOf = (s: Solved) => [...Object.values(s.before), ...Object.values(s.after), s.dt]

describe('החישוב שרץ מול המורה: תשובות ידועות', () => {
  it('מציב בנוסחה ולוחץ לפי הסדר', () => {
    const frame = one('v = v₀ + a · t = 5 + 2 · 3 = 11 m/s')
    expect(frame.math).toBe('v = v₀ + a · t')
    expect(frame.presses.map((p) => p.key)).toEqual(['5', '+', '2', '×', '3'])
    expect([resultOf(frame.presses), frame.value, frame.unit]).toEqual([11, 11, 'm/s'])
  })
  it('שבר, חזקה, מספר שלילי, שורש ומעלות', () => {
    expect(one('a = (v² − v₀²) / (2 · Δx) = (0 − 20²) / (2 · 50) = −4 m/s²').presses.map((p) => p.key)).toEqual(['a/b', '0', '−', '2', '0', 'x²', '▼', '2', '×', '5', '0', '▶'])
    expect(resultOf(one('v = √(vx² + vy²) = √(3² + (−4)²) = 5 m/s').presses)).toBe(5)
    expect(resultOf(one('W = m · g · sin θ = 10 · 10 · sin 30° = 50 N').presses)).toBe(50)
  })
  it('זמן פגיעה וזמן מפגש נפתרים מהמשוואה', () => {
    // 20 + 15t − 5t² = 0, ולכן t = 4
    expect(resultOf(one('t = 4 s', '0 = 20 + 15 · t − (10 · t²) / 2').presses)).toBe(4)
    expect(resultOf(one('t = 10 s', '0 + 20 · t = 300 + (−10) · t').presses)).toBe(10)
  })
  it('זווית מתוך היחס בין הרכיבים, גם ברביע השלישי', () => {
    expect(resultOf(one('θ = 45°', 'tan θ = 10 / 10').presses)).toBe(45)
    expect(resultOf(one('θ = 225°', 'tan θ = (−10) / (−10)').presses)).toBe(225)
  })
  it('זווית ברדיאנים מומרת למעלות של המחשבון', () => {
    expect(resultOf(one('|Δr| = 2 · R · |sin(γ)| = 2 · 20 · |sin(1.25)| = 37.96 m').presses)).toBeCloseTo(37.96, 2)
  })
  it('מספר מעוגל נכנס במלואו, כדי שהתוצאה תהיה מדויקת', () => {
    const frame = one('x = v · t = 30 · 3.33 = 100 m', undefined, [10 / 3])
    expect(typedIn(frame)).toContain('3.33333333')
    expect(resultOf(frame.presses)).toBeCloseTo(100, 9)
  })
  it('שורה שהחישוב שלה לא נותן את מה שכתוב לא רצה', () => {
    expect(one('v = a · t = 2 · 3 = 7 m/s').presses).toEqual([])
    expect(one('v = 10 m/s').presses).toEqual([])
  })
})

describe('החישוב שרץ מול המורה: כל הנושאים', () => {
  for (const topic of TOPICS)
    it(topic.name, () => {
      let ran = 0
      const start = newStart(topic.id)
      const kinds: Step[] = [newStep(topic, 'ask'), ...topic.changes.map((c) => ({ ...newStep(topic, 'change'), change: { id: c.id, values: Object.fromEntries(c.fields.map((x) => [x.key, x.start])) } }))]
      for (const g of [10, 9.81])
        for (const kind of kinds)
          for (const end of [undefined, ...topic.ends])
            for (const ask of topic.asks) {
              const solved = solve(start, [{ ...kind, end: end && { id: end.id, value: end.start ?? 0 }, asks: [ask.id] }], g)[0]!
              for (const answer of solved.answers)
                for (const frame of framesOf(answer.how, poolOf(solved))) {
                  if (!frame.presses.length) continue
                  ran++
                  // מה שכתוב בפתרון הוא מה שהמחשבון עצמו מוציא מהלחיצות
                  expect(frame.id).toContain(`= ${showAnswer(frame.value!)}`)
                  expect(Math.abs(resultOf(frame.presses)! - frame.value!)).toBeLessThanOrEqual(0.0051)
                }
            }
      expect(ran).toBeGreaterThan(0)
    })
})

describe('החישוב שרץ מול המורה: נוסחאות בשאלה שהמורה כותב', () => {
  it('כל נוסחה שהאתר מחשב גם רצה', () => {
    const data: Record<string, number> = { θ: 30, μ: 0.2, g: 10, v: 20, 'v₀': 5, m: 4, R: 8 }
    const missing: string[] = []
    for (const law of LAWS)
      for (const find of Object.keys(law.find)) {
        const sum = solveLaw(law, find, Object.fromEntries(law.quantities.map((q) => [q.sign, data[q.sign] ?? 3])))
        if (!sum?.exercise) continue
        const frame = one(`${find} = ${law.find[find]} = ${sum.math} = ${showAnswer(sum.value)}`)
        if (!frame.presses.length) missing.push(`${law.id} ${find} ${sum.math}`)
      }
    expect(missing).toEqual([])
  })
})
