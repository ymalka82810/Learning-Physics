import { describe, expect, it } from 'vitest'
import { asTerm, erase, forAnswer, insert, shownResult, solve, startsNew, typed } from '../src/calculator/line'

const value = (text: string) => solve(text)?.value

describe('המחשבון בתוך התרגילים', () => {
  it('מחשב לפי סדר פעולות החשבון', () => {
    expect(value('2+3×4')).toBe(14)
    expect(value('(2+3)×4')).toBe(20)
    expect(value('20²÷(2×10)')).toBe(20)
    expect(value('-3²')).toBe(-9)
    expect(value('√(3²+4²)')).toBe(5)
  })
  it('זוויות במעלות, ו־π כפול גם בלי סימן', () => {
    expect(value('10×sin 30')).toBe(5)
    expect(value('2cos 60')).toBe(1)
    expect(value('tan 45')).toBe(1)
    expect(value('2π×3')).toBeCloseTo(18.84955592, 6)
  })
  it('תרגיל לא שלם או חלוקה באפס בלי תוצאה', () => {
    expect(solve('3+')).toBeNull()
    expect(solve('5÷0')).toBeNull()
    expect(solve('')).toBeNull()
  })
  it('כתיבה ומחיקה במקום הסמן, ו־sin נמחק שלם', () => {
    expect(insert({ text: '25', at: 1 }, '+')).toEqual({ text: '2+5', at: 2 })
    expect(erase({ text: '2×sin ', at: 6 })).toEqual({ text: '2×', at: 2 })
    expect(erase({ text: '12', at: 0 })).toEqual({ text: '12', at: 0 })
  })
  it('מעתיק לתשובה בעיגול של האתר', () => {
    expect(forAnswer(10 / 3)).toBe('3.33')
    expect(forAnswer(-2)).toBe('-2')
    expect(forAnswer(0.012345)).toBe('0.0123')
    expect(shownResult(10 / 3)).toBe('3.3333')
    expect(typed(1e-7)).toBe('0.0000001')
  })
})

describe('מקרי קצה', () => {
  it('בלי שאריות של חישוב בינארי', () => {
    expect(value('0.1+0.2')).toBe(0.3)
    expect(value('0.1+0.2-0.3')).toBe(0)
    expect(value('1.1×1.1')).toBe(1.21)
    expect(value('√2×√2')).toBe(2)
    expect(value('0.000001+0.000002')).toBe(0.000003)
    expect(value('1000000-999999.5')).toBe(0.5)
  })
  it('זוויות מיוחדות', () => {
    expect(value('cos 90')).toBe(0)
    expect(value('sin 180')).toBe(0)
    expect(value('tan 180')).toBe(0)
    expect(solve('tan 90')).toBeNull()
    expect(solve('5÷cos 90')).toBeNull()
    // חלוקה באפס באמצע תרגיל לא נעלמת בהמשך החישוב
    expect(solve('5-1÷0')).toBeNull()
    expect(solve('1÷(1÷0)')).toBeNull()
    expect(solve('sin(2+3÷sin 180)')).toBeNull()
    expect(solve('(1÷0)^0')).toBeNull()
    expect(solve('0^-1')).toBeNull()
    expect(value('sin 37')).toBeCloseTo(0.601815023, 8)
  })
  it('מינוס, חזקה ושורש', () => {
    expect(value('(-3)²')).toBe(9)
    expect(value('2-(-3)')).toBe(5)
    expect(solve('√(-4)')).toBeNull()
    expect(value('8÷2÷2')).toBe(2)
    expect(value('10÷2×5')).toBe(25)
  })
  it('עיגול של חצי כלפי מעלה, ומספרים זעירים', () => {
    expect(forAnswer(2.675)).toBe('2.68')
    expect(forAnswer(1.005)).toBe('1.01')
    expect(forAnswer(-2.675)).toBe('-2.68')
    expect(forAnswer(0)).toBe('0')
    expect(shownResult(1e-9)).toBe('0.000000001')
    expect(typed(-1.5e-8)).toBe('-0.000000015')
  })
  it('תוצאה שלילית נכנסת בסוגריים, ומספר אחרי = מתחיל תרגיל חדש', () => {
    expect(value(`${asTerm(-2)}²`)).toBe(4)
    expect(startsNew('5')).toBe(true)
    expect(startsNew('+')).toBe(false)
    expect(startsNew('²')).toBe(false)
  })
})

/** תרגילים אקראיים: מחשבים אותם גם ישירות ב־JavaScript (עם sin 180 שהוא 0 בדיוק), ובודקים שהמחשבון והתצוגה שלו מסכימים */
describe('אלפי תרגילים אקראיים', () => {
  let seed = 7
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  /** [מה שמקישים, אותו תרגיל ב־JavaScript] */
  type Pair = [string, string]
  const number = (): Pair => {
    const n = [String(1 + random(20)), `${random(10)}.${1 + random(9)}`, String(100 * (1 + random(30)))][random(3)]!
    return [n, n]
  }
  const atom = (depth: number): Pair => {
    const [a, b] = depth > 0 ? sum(depth - 1) : number()
    const c = number()[0]
    switch (random(depth > 0 ? 8 : 1)) {
      case 1: return [`(${a})`, `(${b})`]
      case 2: return [`(${a})²`, `((${b})**2)`]
      case 3: return [`√((${a})²)`, `Math.abs(${b})`]
      case 4: return [`(-(${a}))`, `(-(${b}))`]
      // זווית מספרית: סינוס של מספר ענק רגיש לכל שארית עיגול, ולא בודק כלום
      case 5: return [`sin(${c})`, `zero(Math.sin(${c}*Math.PI/180))`]
      case 6: return [`cos(${c})`, `zero(Math.cos(${c}*Math.PI/180))`]
      case 7: return ['π', 'Math.PI']
      default: return number()
    }
  }
  const sum = (depth: number): Pair => {
    let [a, b] = atom(depth)
    for (let i = random(4); i > 0; i--) {
      const [sign, js] = [['+', '+'], ['-', '-'], ['×', '*'], ['÷', '/']][random(4)]!
      const [c, d] = atom(depth)
      a = `${a}${sign}${c}`
      b = `${b}${js}${d}`
    }
    return [a, b]
  }
  const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(Math.abs(b), 1) * 1e-8
  /** השורה שמוצגת, בחזרה לתרגיל */
  const shown = (math: string) => math.replaceAll('°', '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (p) => `^${[...p].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')}`)

  // בשרת הבדיקות זה לוקח יותר מחמש השניות שהן ברירת המחדל
  it('התוצאה נכונה, ומה שמוצג הוא אותו תרגיל', { timeout: 60_000 }, () => {
    let checked = 0
    for (let i = 0; i < 20_000; i++) {
      const [keys, js] = sum(3)
      const expected = Function('zero', `return ${js}`)((v: number) => (Math.abs(v) < 1e-12 ? 0 : v)) as number
      if (!Number.isFinite(expected) || Math.abs(expected) > 1e9) continue
      const got = solve(keys)
      // חלוקה במשהו שהוא בעצם 0: אין תוצאה
      if (!got) continue
      expect(close(got.value, expected), `${keys} → ${got.value}, ${expected}`).toBe(true)
      const again = solve(shown(got.math))
      expect(again && close(again.value, got.value), `${keys} => ${got.value} => ${again?.value} => ${got.math}`).toBe(true)
      checked++
    }
    expect(checked).toBeGreaterThan(7_500)
  })
})
