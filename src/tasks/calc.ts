import { parseAnswer } from '../questions/engine'

/*
 * החישוב של המחשבונים, של המורה ושל התלמיד: קורא תרגיל כמו "2×60÷5", מחשב אותו, וכותב אותו מחדש לתצוגה עם קווי שבר.
 */

type One = 'negative' | 'root' | 'sin' | 'cos' | 'tan'
type Node =
  | { kind: 'number'; value: number }
  | { [K in One]: { kind: K; of: Node } }[One]
  | { kind: '+' | '-' | '*' | '/' | '^'; left: Node; right: Node }

export interface Sum {
  value: number
  /** שורת חישוב בצורה ש־Formula מציג */
  math: string
  /** האם יש כאן מה לחשב, או רק מספר */
  exercise: boolean
}

const SAME: Record<string, string> = { '×': '*', '·': '*', x: '*', '÷': '/', ':': '/', '−': '-', '–': '-' }

function tokens(text: string): string[] | null {
  const plain = text.replace(/[×·x÷:−–]/g, (c) => SAME[c]!).replaceAll('²', '^2')
  const found = plain.match(/[\d.,]+|sin|cos|tan|π|[-+*/^()√]|\S/g) ?? []
  return found.every((t) => /^([\d.,]+|sin|cos|tan|π|[-+*/^()√])$/.test(t)) ? found : null
}

function parse(list: string[]): Node {
  let at = 0
  const fail = (): never => {
    throw new Error('תרגיל לא שלם')
  }
  const take = (...signs: string[]) => (signs.includes(list[at] ?? '') ? list[at++] : undefined)

  function sum(): Node {
    let left = product()
    for (let sign; (sign = take('+', '-')); ) left = { kind: sign as '+' | '-', left, right: product() }
    return left
  }
  function product(): Node {
    let left = signed()
    for (;;) {
      const sign = take('*', '/')
      if (sign) left = { kind: sign as '*' | '/', left, right: signed() }
      // 2(3+4) ו־2π הם כפל גם בלי סימן
      else if (['(', '√', 'π', 'sin', 'cos', 'tan'].includes(list[at] ?? '')) left = { kind: '*', left, right: power() }
      else return left
    }
  }
  function signed(): Node {
    return take('-') ? { kind: 'negative', of: signed() } : power()
  }
  function power(): Node {
    const base = atom()
    return take('^') ? { kind: '^', left: base, right: signed() } : base
  }
  function atom(): Node {
    if (take('√')) return { kind: 'root', of: atom() }
    const angle = take('sin', 'cos', 'tan')
    if (angle) return { kind: angle as 'sin' | 'cos' | 'tan', of: atom() }
    if (take('(')) {
      const inside = sum()
      return take(')') ? inside : fail()
    }
    if (take('π')) return { kind: 'number', value: Math.PI }
    const value = parseAnswer(list[at] ?? '')
    if (value === null) return fail()
    at++
    return { kind: 'number', value }
  }

  const all = sum()
  return at === list.length ? all : fail()
}

/** 0.1+0.2−0.3 הוא 0, ולא שארית זעירה של החישוב הבינארי */
const clean = (result: number, a: number, b: number) => (Number.isFinite(result) && Math.abs(result) <= Math.max(Math.abs(a), Math.abs(b)) * 1e-14 ? 0 : result)

/** חלוקה באפס היא בלי תוצאה גם באמצע תרגיל, ולא אינסוף שאפשר להמשיך לחשב איתו */
const divide = (a: number, b: number) => (b === 0 ? NaN : a / b)

/** הזוויות במעלות. cos 90 הוא 0 בדיוק, ול־tan 90 אין תוצאה */
function trig(kind: 'sin' | 'cos' | 'tan', degrees: number) {
  const angle = (degrees * Math.PI) / 180
  const sin = Math.abs(Math.sin(angle)) < 1e-12 ? 0 : Math.sin(angle)
  const cos = Math.abs(Math.cos(angle)) < 1e-12 ? 0 : Math.cos(angle)
  return kind === 'sin' ? sin : kind === 'cos' ? cos : divide(sin, cos)
}

function value(n: Node): number {
  if (n.kind === 'number') return n.value
  if (n.kind === 'negative') return -value(n.of)
  if (n.kind === 'root') return Math.sqrt(value(n.of))
  if (n.kind === 'sin' || n.kind === 'cos' || n.kind === 'tan') return trig(n.kind, value(n.of))
  const [a, b] = [value(n.left), value(n.right)]
  if (n.kind === '+') return clean(a + b, a, b)
  if (n.kind === '-') return clean(a - b, a, b)
  if (n.kind === '*') return a * b
  if (n.kind === '/') return divide(a, b)
  // ‎NaN בחזקת 0 היה נותן 1, ו־0 בחזקה שלילית הוא חלוקה באפס
  return Number.isNaN(a) || (a === 0 && b < 0) ? NaN : a ** b
}

const SMALL = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function show(n: Node): string {
  /** סוגריים סביב חיבור, חיסור או מספר שלילי */
  const loose = (m: Node) => (m.kind === '+' || m.kind === '-' || m.kind === 'negative' ? `(${show(m)})` : show(m))
  /** מונה או מכנה: הסוגריים נעלמים כשהוא מוצג מעל הקו או מתחתיו */
  const whole = (m: Node) => (show(m).includes(' ') ? `(${show(m)})` : show(m))
  if (n.kind === 'number') return n.value === Math.PI ? 'π' : String(n.value)
  if (n.kind === 'negative') return `−${n.of.kind === 'number' || n.of.kind === 'root' ? show(n.of) : `(${show(n.of)})`}`
  if (n.kind === 'root') return `√(${show(n.of)})`
  if (n.kind === 'sin' || n.kind === 'cos' || n.kind === 'tan') return `${n.kind} ${n.of.kind === 'number' ? show(n.of) : `(${show(n.of)})`}°`
  if (n.kind === '/') return `${whole(n.left)} / ${whole(n.right)}`
  if (n.kind === '*') return `${loose(n.left)} · ${loose(n.right)}`
  if (n.kind === '^') {
    const base = n.left.kind === 'number' ? show(n.left) : `(${show(n.left)})`
    const { right } = n
    return right.kind === 'number' && Number.isInteger(right.value)
      ? base + [...String(right.value)].map((d) => SMALL[Number(d)]).join('')
      : `${base}^(${show(right)})`
  }
  return `${show(n.left)} ${n.kind === '-' ? '−' : '+'} ${n.kind === '-' || n.right.kind === 'negative' ? loose(n.right) : show(n.right)}`
}

/** null כשהתרגיל לא שלם, או שאין לו תוצאה, כמו חלוקה באפס */
export function calculate(text: string): Sum | null {
  const list = tokens(text)
  if (!list || list.length === 0) return null
  try {
    const node = parse(list)
    // שאריות של חישוב בינארי, כמו 0.30000000000000004
    const result = Number(value(node).toPrecision(12))
    if (!Number.isFinite(result)) return null
    const plain = node.kind === 'number' || (node.kind === 'negative' && node.of.kind === 'number')
    return { value: result, math: show(node), exercise: !plain }
  } catch {
    return null
  }
}
