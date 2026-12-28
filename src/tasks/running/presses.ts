import { EMPTY, insert, linear, whole, type State } from '../../calculator/editor'
import { ARROWS, KEYS, type Key } from '../../calculator/keys'
import { typed } from '../../calculator/line'
import { showAnswer } from '../../questions/engine'
import type { Step as Line } from '../../questions/types'
import { calculate, treeOf, type Node } from '../calc'

/*
 * הופך את שורות הפתרון של האתר ללחיצות במחשבון, כדי שהמורה יראה את החישוב רץ.
 * המספרים נלקחים מההצבה שבפתרון, והתוצאה מחושבת מחדש ומושווית לתשובה. שורה שלא יוצאת אותו דבר לא רצה, אלא רק נכתבת.
 */

export interface Press {
  /** המקש שנלחץ, כמו שהוא כתוב על המקלדת */
  key: string
  run: (state: State) => State
}

export interface Frame {
  /** מזהה את השורה, כדי שאותו חישוב לא ירוץ פעמיים */
  id: string
  /** מה עושים עכשיו, במילים */
  text: string
  /** הנוסחה לפני ההצבה, או השורה כולה כשאין מה לחשב */
  math: string
  presses: Press[]
  /** התוצאה כמו שהיא כתובה בפתרון */
  value?: number
  unit: string
}

const all = [...ARROWS, ...KEYS]
const keyOf = (label: string): Press => ({ key: label, run: all.find((k) => k.label === label)!.run! })
const shifted = (label: string): Press[] => [
  { key: 'SHIFT', run: (s) => s },
  { key: label, run: (KEYS.find((k) => k.label === label)!.shift as Key).run! },
]
const [LEFT, RIGHT] = [keyOf('('), keyOf(')')]

/** המספר המדויק שמאחורי מספר שכתוב מעוגל, או null כשהכתוב מדויק */
export type Exact = (written: number) => number | null

const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a))

function exactFrom(pool: number[]): Exact {
  const sizes = pool.map(Math.abs)
  return (written) => (sizes.some((p) => same(p, written)) ? null : (sizes.find((p) => showAnswer(p) === showAnswer(written)) ?? null))
}

function number(value: number, exact: Exact): Press[] {
  const full = exact(value)
  // תוצאה קודמת נכנסת שלמה, כמו Ans, ולא ספרה אחרי ספרה
  if (full !== null) return [{ key: 'Ans', run: (s) => insert(s, whole(typed(full))) }]
  return value === Math.PI ? [keyOf('π')] : [...typed(value)].map(keyOf)
}

/** סדר הלחיצות, כמו שמקלידים במחשבון מדעי: קודם קו השבר, ואז המונה והמכנה */
export function pressesOf(n: Node, exact: Exact): Press[] {
  const go = (m: Node) => pressesOf(m, exact)
  const wrap = (m: Node) => [LEFT, ...go(m), RIGHT]
  const loose = (m: Node) => (m.kind === '+' || m.kind === '-' || m.kind === 'negative' ? wrap(m) : go(m))
  switch (n.kind) {
    case 'number':
      return number(n.value, exact)
    case 'negative':
      return [keyOf('(−)'), ...loose(n.of)]
    case 'root':
      return [keyOf('√'), ...go(n.of), keyOf('▶')]
    case 'cbrt':
      return [...shifted('√'), ...go(n.of), keyOf('▶')]
    case 'sin':
    case 'cos':
    case 'tan':
    case 'log':
    case 'ln':
      return [keyOf(n.kind), ...go(n.of), RIGHT]
    case 'asin':
    case 'acos':
    case 'atan':
      return [...shifted(n.kind.slice(1)), ...go(n.of), RIGHT]
    case '/':
      return [keyOf('a/b'), ...go(n.left), keyOf('▼'), ...go(n.right), keyOf('▶')]
    case '^': {
      const base = n.left.kind === 'number' ? go(n.left) : wrap(n.left)
      if (n.right.kind === 'number' && n.right.value === 2) return [...base, keyOf('x²')]
      if (n.right.kind === 'number' && n.right.value === 3) return [...base, ...shifted('x²')]
      return [...base, keyOf('xⁿ'), ...go(n.right), keyOf('▶')]
    }
    case '*':
      return [...loose(n.left), keyOf('×'), ...loose(n.right)]
    case '+':
      return [...go(n.left), keyOf('+'), ...(n.right.kind === 'negative' ? wrap(n.right) : go(n.right))]
    case '-':
      return [...go(n.left), keyOf('−'), ...loose(n.right)]
  }
}

/** מה שעל המסך אחרי הלחיצות */
export const typedState = (presses: Press[]) => presses.reduce((state, press) => press.run(state), EMPTY)
/** מה שהמחשבון עצמו מחשב מהן */
export const resultOf = (presses: Press[]) => calculate(linear(typedState(presses).row, '0'))?.value

/** סימני ההצבה של הפתרון בכתיב של המחשבון: מעלות, ערך מוחלט, רדיאנים ופונקציות הפוכות */
function readable(placed: string): string {
  return placed
    .replace(/(sin|cos|tan)⁻¹ ?/g, 'a$1')
    // בלי סימן מעלות הזווית ברדיאנים, והמחשבון במעלות
    .replace(/\b(sin|cos|tan)\(([\d.,]+|\(−[\d.,]+\))\)(?!°)/g, '$1($2 · 180 / π)')
    .replaceAll('°', '')
    .replace(/\|([^|]+)\|/g, (_, inside: string) => {
      if ((calculate(inside)?.value ?? 0) >= 0) return `(${inside})`
      const [, a, b] = /^([\d.,]+) − ([\d.,]+)$/.exec(inside) ?? []
      return a ? `(${b} − ${a})` : `(−(${inside}))`
    })
    .replace(/^\(([^()]*)\)$/, '$1')
}

const statedIn = (text: string) => {
  const [, digits, unit = ''] = /^([−-]?[\d.,]+)(.*)$/.exec(text.trim()) ?? []
  return digits === undefined ? null : { value: Number(digits.replaceAll(',', '').replace('−', '-')), unit: unit.trim() }
}

/** הלחיצות של תרגיל אחד, רק אם הוא נותן את מה שהפתרון אומר */
function runOf(placed: string, stated: number, pool: number[]): { presses: Press[]; value: number } | null {
  const tree = treeOf(readable(placed))
  if (!tree || !calculate(readable(placed))?.exercise) return null
  const tries = [exactFrom(pool), () => null].map((exact) => {
    const presses = pressesOf(tree, exact)
    return { presses, value: resultOf(presses) }
  })
  const found =
    tries.find((t) => t.value !== undefined && showAnswer(t.value) === showAnswer(stated)) ??
    // שארית זעירה במקום אפס, או עיגול של חצי לצד השני
    tries.find((t) => t.value !== undefined && Math.abs(t.value - stated) <= 0.0051)
  return found ? { presses: found.presses, value: found.value! } : null
}

const num = (value: number) => (value < 0 ? `(−${typed(-value)})` : typed(value))
const QUADRATIC = 't = (−b ± √(b² − 4 · a · c)) / (2 · a)'

/** משוואה שהנעלם בה הוא t, מהמעלה הראשונה או השנייה, והזמן שהפתרון נותן לה */
function solveForTime(equation: string, time: number, pool: number[]): { math: string; placed: string } | null {
  const [left, right, more] = equation.split(' = ')
  if (!left || !right || more !== undefined || !/\bt\b/.test(equation)) return null
  const exact = exactFrom(pool)
  const full = (side: string) => side.replace(/\d[\d.,]*/g, (d) => typed(exact(Number(d.replaceAll(',', ''))) ?? Number(d.replaceAll(',', ''))))
  const at = (t: number) => {
    const [l, r] = [left, right].map((side) => calculate(full(side).replace(/\bt\b/g, `(${t})`))?.value)
    return l === undefined || r === undefined ? NaN : r - l
  }
  const [c, one, two] = [at(0), at(1), at(2)]
  const tidy = (value: number) => Number(value.toFixed(9))
  const a = tidy((two - 2 * one + c) / 2)
  const b = tidy(one - c - a)
  if (![a, b, c].every(Number.isFinite)) return null
  if (a === 0) return b === 0 ? null : { math: 't = −c / b', placed: `(${num(tidy(-c))}) / ${num(b)}` }
  for (const sign of ['+', '−']) {
    const placed = `(${num(-b)} ${sign} √(${num(b)}² − 4 · ${num(a)} · ${num(tidy(c))})) / (2 · ${num(a)})`
    const value = calculate(placed)?.value
    if (value !== undefined && showAnswer(value) === showAnswer(time)) return { math: QUADRATIC.replace('±', sign), placed }
  }
  return null
}

/** זווית מתוך tan θ, גם כשהווקטור לא ברביע הראשון */
function angleOf(ratio: string, stated: number): string | null {
  for (const placed of [`tan⁻¹ (${ratio})`, `180 + tan⁻¹ (${ratio})`, `360 + tan⁻¹ (${ratio})`]) {
    const value = calculate(readable(placed))?.value
    if (value !== undefined && Math.abs(value - stated) <= 0.5) return placed
  }
  return null
}

/** כל שורות הפתרון שיש בהן חישוב, לפי הסדר. pool: הערכים המדויקים שמאחורי המספרים המעוגלים */
export function framesOf(lines: Line[], pool: number[] = []): Frame[] {
  const known = [...pool]
  const frames: Frame[] = []
  lines.forEach((line, i) => {
    if (!line.math) return
    const parts = line.math.split(' = ')
    const stated = statedIn(parts.at(-1)!)
    const before = lines[i - 1]?.math ?? ''
    let math = parts.slice(0, -2).join(' = ')
    let placed = parts.length > 1 ? parts.at(-2)! : ''
    if (parts.length === 2 && stated && parts[0] === 't') {
      const time = solveForTime(before, stated.value, known)
      if (time) ({ math, placed } = time)
    }
    if (parts.length === 2 && stated && parts[0] === 'θ' && before.startsWith('tan θ = ')) {
      const angle = angleOf(before.slice('tan θ = '.length), stated.value)
      if (angle) [math, placed] = ['θ = tan⁻¹(tan θ)', angle]
    }
    const run = stated && runOf(placed, stated.value, known)
    const base = { id: `${line.text}|${line.math}`, text: line.text }
    if (!run) return void frames.push({ ...base, math: line.math, presses: [], unit: '' })
    known.unshift(run.value)
    frames.push({ ...base, math, presses: run.presses, value: stated.value, unit: stated.unit })
  })
  return frames
}
