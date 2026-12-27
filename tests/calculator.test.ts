import { describe, expect, it } from 'vitest'
import { extras } from '../content/extra'
import { isQuantity } from '../src/calculator/found'
import { chainItems } from '../src/practice/past'
import { ownResults } from '../src/tasks/ownResults'
import { sectionQuestion } from '../src/story/story'
import { slotsOf } from '../src/tasks/slots'
import { calculate as solve } from '../src/tasks/calc'
import { box, converted, EMPTY, erase, fraction, frozen, insert, left, linear, right, rowAt, vertical, whole, type Row, type State } from '../src/calculator/editor'
import { asFraction } from '../src/calculator/fraction'
import { linearSystem, quadratic } from '../src/calculator/equations'
import { ARROWS, KEYS } from '../src/calculator/keys'
import { forAnswer, rounded, shownResult, typed } from '../src/calculator/line'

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
  it('פונקציות הפוכות, לוגריתמים ושורש שלישי', () => {
    expect(value('asin(0.5)')).toBe(30)
    expect(value('acos(0.8)')).toBeCloseTo(36.8698976458, 8)
    expect(value('atan(1)')).toBe(45)
    expect(value('sin(asin(0.6))')).toBe(0.6)
    expect(solve('asin(2)')).toBeNull()
    expect(value('log(1000)')).toBe(3)
    expect(value('ln(e^(2))')).toBe(2)
    expect(solve('log(0)')).toBeNull()
    expect(solve('1÷ln(0)')).toBeNull()
    expect(solve('1÷10^(400)')).toBeNull()
    expect(value('∛(-8)')).toBe(-2)
    expect(value('4^(-1)')).toBe(0.25)
    expect(solve('2 3')).toBeNull()
  })
})

/** מקישים על המקשים לפי מה שכתוב עליהם */
function keys(...labels: string[]) {
  return labels.reduce<State>((state, label) => {
    const key = [...ARROWS, ...KEYS].find((k) => k.label === label) ?? KEYS.map((k) => k.shift).find((k) => k?.label === label)
    return key!.run!(state)
  }, EMPTY)
}
const result = (state: State) => solve(linear(state.row, '7'))?.value

describe('הקלדה לתוך קו שבר, שורש וחזקה', () => {
  it('(v² − v0²) / 2a', () => {
    expect(result(keys('a/b', '2', '0', 'x²', '−', '1', '0', 'x²', '▼', '2', '×', '5'))).toBe(30)
  })
  it('מספר שכבר נכתב עולה למונה', () => {
    expect(result(keys('1', '+', '1', '2', 'a/b', '4'))).toBe(4)
    expect(result(keys('(', '4', '+', '2', ')', 'a/b', '3'))).toBe(2)
    expect(result(keys('3', 'x²', 'a/b', '2'))).toBe(4.5)
  })
  it('אחרי המכנה יוצאים מהשבר וממשיכים', () => {
    expect(result(keys('1', 'a/b', '2', '▶', '+', '1'))).toBe(1.5)
  })
  it('שורש וחזקה, וסוגריים שנסגרים מעצמם', () => {
    expect(result(keys('√', '9', '+', '1', '6', '▶', 'x⁻¹'))).toBe(0.2)
    expect(result(keys('2', 'xⁿ', '1', '0', '▶', '+', '1'))).toBe(1025)
    expect(result(keys('sin', '3', '0'))).toBe(0.5)
    expect(result(keys('sin⁻¹', '0', '.', '5'))).toBe(30)
    expect(result(keys('5', '×10ⁿ', '3'))).toBe(5000)
    expect(result(keys('2', 'π'))).toBeCloseTo(2 * Math.PI, 10)
    expect(result(keys('3', 'x²', 'x⁻¹'))).toBeCloseTo(1 / 9, 10)
    expect(result(keys('(', '1', '+', '2', ')', 'x²', 'x²'))).toBe(81)
    expect(result(keys('Ans', '+', '1'))).toBe(8)
  })
  it('למעלה ולמטה, שמאלה וימינה', () => {
    let state = keys('a/b', '8', '▼', '2', '▲', '0')
    expect(result(state)).toBe(40)
    state = vertical(state, 1)
    expect(result(insert(state, '0'))).toBe(4)
    expect(left(right(state))).toEqual(state)
  })
  it('מחיקה: מבנה מלא לא נמחק בבת אחת, ובתחילתו הוא נעלם והתוכן נשאר', () => {
    const state = keys('1', '+', '√', '4')
    expect(result(erase(state))).toBeUndefined()
    expect(result(erase(erase(state)))).toBeUndefined()
    expect(result(erase(erase(erase(state))))).toBe(1)
    const after = right(state)
    expect(erase(after).path).toHaveLength(1)
    let start = left(state)
    start = erase(start)
    expect(linear(start.row, '0')).toBe('1+4')
    expect(erase(fraction(EMPTY))).toEqual(EMPTY)
    expect(box(EMPTY, 'sqrt').path).toHaveLength(1)
  })
})

describe('מעבר בין שבר לעשרוני', () => {
  it('שבר פשוט', () => {
    expect(asFraction(0.5)).toEqual({ top: 1, bottom: 2 })
    expect(asFraction(-2.75)).toEqual({ top: -11, bottom: 4 })
    expect(asFraction(value('1÷3+1÷7')!)).toEqual({ top: 10, bottom: 21 })
    expect(asFraction(value('100÷3')!)).toEqual({ top: 100, bottom: 3 })
  })
  it('אין שבר למספר שלם או אי־רציונלי', () => {
    expect(asFraction(4)).toBeNull()
    expect(asFraction(value('√2')!)).toBeNull()
    expect(asFraction(value('π')!)).toBeNull()
  })
  it('כל שבר קטן חוזר בדיוק', () => {
    for (let bottom = 2; bottom <= 200; bottom++)
      for (let top = 1; top <= 200; top += 7) {
        const found = asFraction(value(`${top}÷${bottom}`)!)
        if (top % bottom === 0) expect(found).toBeNull()
        else expect(found!.top * bottom, `${top}/${bottom}`).toBe(top * found!.bottom)
      }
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

/** רצפים אקראיים של מקשים: המחשבון לא נופל, והסמן תמיד נשאר בתוך התרגיל */
describe('לחיצות אקראיות', () => {
  it('אלפי רצפים', () => {
    let seed = 11
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    const run = [...ARROWS, ...KEYS].flatMap((k) => [k, ...(k.shift ? [k.shift] : [])]).filter((k) => k.run)
    for (let i = 0; i < 3000; i++) {
      let state = EMPTY
      for (let j = random(30); j > 0; j--) {
        state = run[random(run.length)]!.run!(state)
        const row = rowAt(state.row, state.path)
        expect(state.at >= 0 && state.at <= row.length).toBe(true)
      }
      const got = solve(linear(state.row, '2'))
      if (got) expect(Number.isFinite(got.value)).toBe(true)
    }
  }, 60_000)
})

describe('משוואה ריבועית', () => {
  it('שני פתרונות, פתרון כפול, ואין פתרון', () => {
    expect(quadratic(1, -5, 6)!.roots).toEqual([3, 2])
    expect(quadratic(5, -20, 0)!.roots).toEqual([4, 0])
    expect(quadratic(1, 0, -9)!.roots).toEqual([3, -3])
    expect(quadratic(-4.9, 10, 20)!.roots).toEqual([3.28378296049, -1.24296663396])
    expect(quadratic(1, -2, 1)!.roots).toEqual([1])
    expect(quadratic(0.1, -0.6, 0.9)!.roots).toEqual([3])
    expect(quadratic(1, 0, 4)!.roots).toEqual([])
    expect(quadratic(1, 0, 0)!.roots).toEqual([0])
    expect(quadratic(0, 2, 1)).toBeNull()
  })
  it('לא מאבד את הפתרון הקטן', () => {
    expect(quadratic(1, -100000000, 1)!.roots[1]).toBeCloseTo(1e-8, 15)
  })
  it('אלפי משוואות שפתרונותיהן ידועים', () => {
    let seed = 3
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    for (let i = 0; i < 3000; i++) {
      const a = (random(2) ? 1 : -1) * (1 + random(100)) / 10
      const [p, q] = [(random(2001) - 1000) / 10, (random(2001) - 1000) / 10]
      const found = quadratic(a, -a * (p + q), a * p * q)!.roots
      const expected = p === q ? [p] : [Math.max(p, q), Math.min(p, q)]
      expect(found.length, `${a} ${p} ${q}`).toBe(expected.length)
      found.forEach((x, j) => expect(x).toBeCloseTo(expected[j]!, 6))
    }
  })
})

describe('מערכת של שני נעלמים', () => {
  const solveSystem = (...n: number[]) => linearSystem(n as number[] & { length: 6 })
  it('פתרון, אין פתרון, ואינסוף פתרונות', () => {
    expect(solveSystem(2, 1, 5, 1, -1, 1)).toEqual({ x: 2, y: 1 })
    // שתי תנועות: x − 20t = 0, x + 10t = 300
    expect(solveSystem(1, -20, 0, 1, 10, 300)).toEqual({ x: 200, y: 10 })
    expect(solveSystem(0, 2, 6, 3, 0, 3)).toEqual({ x: 1, y: 3 })
    expect(solveSystem(1, 1, 2, 2, 2, 5)).toBe('none')
    expect(solveSystem(1, 1, 2, 2, 2, 4)).toBe('many')
    expect(solveSystem(0.1, 0.3, 1, 0.3, 0.9, 3)).toBe('many')
    expect(solveSystem(0.1, 0.3, 1, 0.3, 0.9, 4)).toBe('none')
    expect(solveSystem(0, 0, 1, 1, 1, 1)).toBe('none')
    expect(solveSystem(0, 0, 0, 0, 0, 0)).toBe('many')
    expect(solveSystem(0, 0, 5, 0, 0, 0)).toBe('none')
  })
  it('אלפי מערכות שפתרונן ידוע, גם עם שברים עשרוניים', () => {
    let seed = 5
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    const number = () => (random(401) - 200) / 10
    let solved = 0
    for (let i = 0; i < 5000; i++) {
      const [a1, b1, a2, b2, x, y] = [number(), number(), number(), number(), number(), number()]
      // המספרים כמו שתלמיד מקליד אותם: מעוגלים לשתי ספרות, שם הם מדויקים
      const c = (a: number, b: number) => Math.round((a * x + b * y) * 100) / 100
      const found = solveSystem(a1, b1, c(a1, b1), a2, b2, c(a2, b2))
      if (Math.abs(a1 * b2 - a2 * b1) < 1e-9) {
        expect(typeof found).toBe('string')
        continue
      }
      const got = found as { x: number; y: number }
      expect(got.x, `${[a1, b1, a2, b2, x, y]}`).toBeCloseTo(x, 7)
      expect(got.y).toBeCloseTo(y, 7)
      solved++
    }
    expect(solved).toBeGreaterThan(4500)
  })
})

/** תרגילים אקראיים כמו שמקלידים אותם, עם שברים, שורשים וחזקות, מול חישוב ישיר */
describe('אלפי תרגילים בתוך שברים ושורשים', () => {
  let seed = 13
  const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
  type Typed = [Row, number]
  const number = (): Typed => {
    const text = [String(1 + random(12)), `${random(9)}.${1 + random(9)}`][random(2)]!
    return [[...text], Number(text)]
  }
  /** איבר אחד: מספר, שבר, שורש, חזקה, סוגריים או פונקציה */
  const term = (depth: number): Typed => {
    const [row, value] = depth > 0 ? sum(depth - 1) : number()
    const [other, second] = depth > 0 ? sum(depth - 1) : number()
    switch (depth > 0 ? random(8) : 0) {
      case 1: return [[{ kind: 'frac', rows: [row, other] }], value / second]
      case 2: return [[{ kind: 'sqrt', rows: [[...row]] }], Math.sqrt(value)]
      case 3: return [['(', ...row, ')', { kind: 'pow', rows: [['2']] }], value ** 2]
      case 4: return [['(', ...row, ')', { kind: 'pow', rows: [['-', '1']] }], 1 / value]
      case 5: return [['(', ...row, ')', { kind: 'pow', rows: [['2']] }, { kind: 'pow', rows: [['-', '1']] }], 1 / value ** 2]
      case 6: return [['(', ...row, ')'], value]
      case 7: {
        const [digits, degrees] = number()
        return [['sin(', ...digits, ')'], Math.sin((degrees * Math.PI) / 180)]
      }
      default: return number()
    }
  }
  const sum = (depth: number): Typed => {
    // לפי סדר פעולות: סכום של מכפלות
    let [row, product] = term(depth)
    let total = 0
    let sign = 1
    for (let i = random(3); i > 0; i--) {
      const op = ['+', '−', '×', '÷'][random(4)]!
      const [next, value] = term(depth)
      row = [...row, op, ...next]
      if (op === '×') product *= value
      else if (op === '÷') product /= value
      else {
        total += sign * product
        sign = op === '+' ? 1 : -1
        product = value
      }
    }
    return [row, total + sign * product]
  }

  it('כל תוצאה שמוצגת היא הנכונה', () => {
    let checked = 0
    for (let i = 0; i < 10_000; i++) {
      const [row, expected] = sum(3)
      const got = solve(linear(row, '0'))
      if (!got || !Number.isFinite(expected) || Math.abs(expected) > 1e8) continue
      expect(Math.abs(got.value - expected), `${linear(row, '0')} → ${got.value}, ${expected}`).toBeLessThanOrEqual(Math.max(1, Math.abs(expected)) * 1e-7)
      checked++
    }
    expect(checked).toBeGreaterThan(6000)
  }, 60_000)
})

describe('מספר שלם מסעיף קודם', () => {
  const chip = (n: string, ...after: string[]) => insert(insert(EMPTY, whole(n)), ...after)
  it('מחושב כיחידה אחת', () => {
    expect(result(chip('-3', '×', '2'))).toBe(-6)
    // מספר שלילי בריבוע יוצא חיובי, וספרה ליד המספר לא נדבקת אליו
    expect(result(box(chip('-3'), 'pow', ['2']))).toBe(9)
    expect(result(insert(insert(EMPTY, '2'), whole('30')))).toBe(60)
    expect(result(fraction(chip('30')))).toBeUndefined()
    expect(result(insert(fraction(chip('30')), '6'))).toBe(5)
    expect(erase(chip('12.5'))).toEqual(EMPTY)
  })
  it('המספר שעל הכפתור הוא המספר שנכנס', () => {
    for (const n of [10 / 3, -2.675, 0.0012345678, 12345.678901, 20])
      expect(shownResult(rounded(n))).toBe(shownResult(n))
    expect(rounded(10 / 3)).toBe(3.3333)
  })
  it('היסטוריה: ‏Ans נשמר כמספר שהיה אז', () => {
    const row = frozen(keys('Ans', '+', '1').row, '7')
    expect(solve(linear(row, '100'))!.value).toBe(8)
    const inside = frozen(keys('a/b', 'Ans', '▼', '2').row, '8')
    expect(solve(linear(inside, '100'))!.value).toBe(4)
  })
})

describe('המרה בין קמ״ש למטר לשנייה', () => {
  const to = (sign: '÷' | '×', state: State) => result(converted(state.row, sign))
  it('כל התרגיל מומר, לא רק סופו', () => {
    expect(to('÷', keys('7', '2'))).toBe(20)
    expect(to('×', keys('2', '0'))).toBe(72)
    expect(to('÷', keys('5', '0', '+', '2', '2'))).toBe(20)
    expect(to('×', keys('1', '0', '+', '1', '0'))).toBe(72)
    // סוגריים שלא נסגרו נסגרים לפני החילוק
    expect(to('÷', keys('(', '3', '6', '+', '(', '3', '6'))).toBe(20)
    expect(to('÷', keys('√', '1', '2', '9', '6'))).toBe(10)
    expect(to('×', keys('a/b', '4', '0', '▼', '2'))).toBe(72)
  })
  it('הלוך וחזור מחזיר את אותו מספר', () => {
    for (let n = 1; n <= 300; n++) {
      const there = converted([...String(n)], '÷')
      expect(result(converted(there.row, '×')), String(n)).toBe(n)
    }
  })
})

describe('מה המחשבון מציע מסעיפים קודמים', () => {
  it('במטלה ובמבחן רק מה שהתלמיד ענה, אף פעם לא התשובה הנכונה', () => {
    const { mission } = extras.find((e) => e.mission.chain)!
    const { items } = chainItems(mission, sectionQuestion(mission, 0).numbers)
    expect(ownResults(items, items.length - 1, {})).toEqual([])
    const first = slotsOf(items, 0).find((s) => !s.marks && isQuantity(s.choices))!
    expect(ownResults(items, items.length - 1, { [first.id]: 12345 }).map((f) => f.value)).toEqual([12345])
    // בסעיף הראשון עוד אין קודמים
    expect(ownResults(items, 0, { [first.id]: 12345 })).toEqual([])
  })
})
