import { describe, expect, it } from 'vitest'
import { between, detailed, lettersOf } from '../src/questions/detail'

describe('פתרון מפורט', () => {
  it('כל שלב בחישוב בשורה משלו', () => {
    const [line] = detailed([{ text: 'ההעתק:', math: 'Δx = v₀ · t + (a · t²) / 2 = 4 · 5 + (2 · 5²) / 2 = 45 m' }])
    expect(line!.math).toBe('Δx = v₀ · t + (a · t²) / 2')
    expect(line!.then).toEqual(['Δx = 4 · 5 + (2 · 5²) / 2', 'Δx = 20 + (2 · 25) / 2', 'Δx = 20 + 50 / 2', 'Δx = 20 + 25', 'Δx = 45 m'])
  })
  it('בלי שורות ביניים כשאי אפשר לקרוא את ההצבה', () => {
    expect(between('10 · sin 30°', '5 N')).toEqual([])
    expect(between('2 · 3', '7 m')).toEqual([])
  })
  it('מה זה מה, לפי האותות שבנוסחה ולא לפי היחידות', () => {
    expect(lettersOf([{ text: '', math: 'a = ΣF / m = 15 / 3 = 5 m/s²' }]).map(([s]) => s)).toEqual(['a', 'ΣF', 'm'])
  })
})
