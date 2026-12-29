import { COMMON } from '../../content/explain/symbols'
import { showAnswer } from './engine'
import type { Step } from './types'

/*
 * פתרון מפורט, כמו בדף הנוסחאות: הנוסחה, ההצבה והחישוב כל אחד בשורה משלו, ו״מה זה מה״ לכל האותות.
 * זו שכבת תצוגה בלבד, ולכן היא עובדת על כל פתרון שיש באתר.
 */

export interface Shown extends Step {
  /** שורות נוספות, אחת מתחת לשנייה, אחרי math */
  then?: string[]
}

type Node = { n: number; text?: string } | { op: '+' | '−' | '·' | '/'; a: Node; b: Node } | { op: '√' | '²' | '-' | '()'; a: Node }

/** קורא חישוב שיש בו רק מספרים. null כשיש בו משהו אחר */
function parse(source: string): Node | null {
  const tokens = source.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?|[+−·/()√²]|\S/g) ?? []
  let at = 0
  const fail = new Error('parse')
  const sum = (): Node => {
    let node = product()
    while (tokens[at] === '+' || tokens[at] === '−') node = { op: tokens[at++] as '+' | '−', a: node, b: product() }
    return node
  }
  const product = (): Node => {
    let node = factor()
    while (tokens[at] === '·' || tokens[at] === '/') node = { op: tokens[at++] as '·' | '/', a: node, b: factor() }
    return node
  }
  const factor = (): Node => {
    if (tokens[at] === '−') {
      at++
      return { op: '-', a: factor() }
    }
    if (tokens[at] === '√') {
      at++
      return { op: '√', a: factor() }
    }
    let node: Node
    const token = tokens[at++]
    if (token === '(') {
      node = { op: '()', a: sum() }
      if (tokens[at++] !== ')') throw fail
    } else if (token && /^\d/.test(token)) node = { n: Number(token), text: token }
    else throw fail
    while (tokens[at] === '²') {
      at++
      node = { op: '²', a: node }
    }
    return node
  }
  try {
    const node = sum()
    return at === tokens.length ? node : null
  } catch {
    return null
  }
}

const isNumber = (node: Node): node is { n: number; text?: string } => 'n' in node
/** מספר, גם שלילי בסוגריים */
const leaf = (node: Node): number | null => {
  if (isNumber(node)) return node.n
  if (node.op === '()') return leaf(node.a)
  if (node.op === '-' && isNumber(node.a)) return -node.a.n
  return null
}

/** צעד חישוב אחד: כל פעולה ששני הצדדים שלה כבר מספרים */
function reduce(node: Node): Node {
  if (isNumber(node)) return node
  if (node.op === '()') return leaf(node.a) !== null ? (leaf(node.a)! < 0 ? node : node.a) : { op: '()', a: reduce(node.a) }
  if (node.op === '-') return isNumber(node.a) ? node : { op: '-', a: reduce(node.a) }
  if (node.op === '√' || node.op === '²') {
    const value = leaf(node.a)
    if (value === null) return { op: node.op, a: reduce(node.a) }
    return { n: node.op === '√' ? Math.sqrt(value) : value * value }
  }
  if (!('b' in node)) return node
  const [a, b] = [leaf(node.a), leaf(node.b)]
  if (a === null || b === null) return { op: node.op, a: reduce(node.a), b: reduce(node.b) }
  return { n: node.op === '+' ? a + b : node.op === '−' ? a - b : node.op === '·' ? a * b : a / b }
}

function print(node: Node): string {
  if (isNumber(node)) return node.text ?? (node.n < 0 ? `(${showAnswer(node.n)})` : showAnswer(node.n))
  if (node.op === '()') {
    const value = leaf(node.a)
    // סוגריים סביב מספר נשארים רק כשהוא שלילי
    return value !== null && value >= 0 ? print(node.a) : `(${print(node.a).replace(/^\((−[\d.,]+)\)$/, '$1')})`
  }
  if (node.op === '-') return `−${print(node.a)}`
  if (node.op === '√') return `√${print(node.a)}`
  if (node.op === '²') return `${print(node.a)}²`
  return 'b' in node ? `${print(node.a)} ${node.op} ${print(node.b)}` : ''
}

/** שורות הביניים בין ההצבה לתוצאה */
export function between(expression: string, result: string): string[] {
  let node = parse(expression)
  const wanted = Number(/^−?[\d.,]+/.exec(result)?.[0].replace(/,/g, '').replace('−', '-'))
  if (!node || !Number.isFinite(wanted)) return []
  const lines: string[] = []
  for (let i = 0; i < 8 && !isNumber(node); i++) {
    const next = reduce(node)
    const text = print(next)
    if (text === print(node)) break
    node = next
    lines.push(text)
  }
  // השורה האחרונה היא התוצאה עצמה. ואם לא הגענו אליה, עדיף בלי שורות ביניים
  const value = leaf(node)
  if (value === null || Math.abs(value - wanted) > Math.max(0.051, Math.abs(wanted) * 0.01)) return []
  return lines.slice(0, -1)
}

function spread(step: Step): Shown {
  if (!step.math) return step
  const [sign, ...rest] = step.math.split(' = ')
  if (!rest.length) return step
  const result = rest.at(-1)!
  const last = rest.at(-2)
  if (last !== undefined) rest.splice(-1, 0, ...between(last, result))
  const [math, ...then] = rest.map((part) => `${sign} = ${part}`)
  return { ...step, math, then }
}

export const detailed = (steps: Step[]): Shown[] => steps.map(spread)

/** האותות שבנוסחאות של הפתרון, ומה כל אחד אומר */
export function lettersOf(steps: Step[]): [string, string][] {
  const found = new Map<string, string>()
  for (const { math } of steps) {
    // בלי מספרים ויחידות: נשארות רק האותות של הנוסחה
    for (const part of (math ?? '').split('=').map((p) => p.replace(/\d[\d.,]*(\s?[A-Za-z°][A-Za-z/²³]*)?/g, ' '))) {
      for (const [sign] of part.replace(/sin|cos|tan|max/g, ' ').matchAll(/[ΣΔ]?[A-Za-zα-ω][₀-₉ᵣₜₓᵧ̄]*/g)) {
        const meaning = COMMON[sign] ?? MORE[sign]
        if (meaning) found.set(sign, meaning)
      }
    }
  }
  // בשטח שמתחת לגרף v₁ ו־v₂ הם שני קצוות של אותו קטע, ולא שני גופים
  if (steps.some((s) => /השטח הוא (טרפז|משולש)/.test(s.text))) {
    if (found.has('v₁')) found.set('v₁', 'המהירות בתחילת הקטע')
    if (found.has('v₂')) found.set('v₂', 'המהירות בסוף הקטע')
  }
  return [...found]
}

/** אותות שמופיעים בפתרונות ולא בדף הנוסחאות */
const MORE: Record<string, string> = {
  s: 'הדרך, כל המרחק שעברו',
  y: 'הגובה',
  x: 'המקום',
  'x₀': 'המקום בהתחלה',
  d: 'המרחק',
  L: 'כל הדרך',
  'v̄': 'המהירות הממוצעת',
  'v₀ₓ': 'הרכיב האופקי של המהירות בהתחלה',
  'fₛ': 'כוח החיכוך הסטטי',
  'fₖ': 'כוח החיכוך הקינטי',
  'μₛ': 'מקדם החיכוך הסטטי',
  'μₖ': 'מקדם החיכוך הקינטי',
  W: 'כוח הכובד, המשקל',
  'Wₓ': 'רכיב כוח הכובד לאורך המישור',
  'Δy': 'ההעתק בציר האנכי',
  'f₀': 'החיכוך עם הרצפה',
}
