/** חלק בנוסחה: טקסט רגיל, שבר או שורש */
export type Part =
  | { kind: 'text'; text: string }
  | { kind: 'fraction'; top: Part[]; bottom: Part[] }
  | { kind: 'root'; inside: Part[] }
  | Unit

/** יחידה עם חלוקה, כמו מטר לשנייה. גם היא מוצגת כשבר, קטן יותר */
export interface Unit {
  kind: 'unit'
  top: string
  bottom: string
}

/** מפריד בין טקסט ליחידות שיש בהן חלוקה: "5 m/s" הוא "5 " ואחריו שבר של m ו־s. */
export function splitUnits(text: string): (string | Unit)[] {
  return text
    .split(/(\bk?m\/(?:s(?:ec)?²?|h)|\brad\/s²?|\bN\/m(?![A-Za-z]))/)
    .filter(Boolean)
    .map((piece) => {
      const [, top, bottom] = /^(k?m|rad)\/(s(?:ec)?²?|h)$/.exec(piece) ?? /^(N)\/(m)$/.exec(piece) ?? []
      return top && bottom ? { kind: 'unit', top, bottom } : piece
    })
}

/** מפרק לפי רווחים, אבל שומר ביטוי בסוגריים כיחידה אחת. */
function words(math: string) {
  const found: string[] = []
  let depth = 0
  let word = ''
  for (const char of math) {
    if (char === '(') depth++
    if (char === ')') depth--
    if (char === ' ' && depth === 0) {
      if (word) found.push(word)
      word = ''
    } else word += char
  }
  if (word) found.push(word)
  // "cos θ" הוא גורם אחד: ב־"1 / cos θ" גם הזווית נמצאת במכנה
  return found.reduce<string[]>((list, next) => (/^(sin|cos|tan)$/.test(list.at(-1) ?? '') ? [...list.slice(0, -1), `${list.at(-1)} ${next}`] : [...list, next]), [])
}

const inner = (word: string) => (word.startsWith('(') && word.endsWith(')') ? word.slice(1, -1) : word)

/** סוגריים שיש בתוכם חלוקה, כמו "(1 / 2 + 3)²". גם שם החלוקה מוצגת כשבר */
function bracketed(word: string) {
  const found = /^\((.* \/ .*)\)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/.exec(word)
  if (!found) return null
  // "(a / b)·(c / d)" הם שני זוגות, ולא אחד
  let depth = 0
  for (const char of found[1]!) {
    if (char === '(') depth++
    if (char === ')' && --depth < 0) return null
  }
  return found
}

/** הופך שורת חישוב כמו "t = 300 / (20 + 10)" לחלקים, כדי להציג שבר אמיתי ולא קו נטוי. */
export function parseFormula(math: string): Part[] {
  const list = words(math)
  const parts: Part[] = []
  for (let i = 0; i < list.length; i++) {
    const word = list[i]!
    if (list[i + 1] === '/' && list[i + 2]) {
      parts.push({ kind: 'fraction', top: parseFormula(inner(word)), bottom: parseFormula(inner(list[i + 2]!)) })
      i += 2
    } else if (bracketed(word)) {
      const [, inside, power] = bracketed(word)!
      parts.push({ kind: 'text', text: '(' }, ...parseFormula(inside!), { kind: 'text', text: `)${power}` })
    } else if (word.startsWith('√(') && word.endsWith(')')) parts.push({ kind: 'root', inside: parseFormula(word.slice(2, -1)) })
    else parts.push(...splitUnits(word).map((piece): Part => (typeof piece === 'string' ? { kind: 'text', text: piece } : piece)))
  }
  return parts
}

/** איפה מותר לרדת שורה: אחרי השוויון הראשון, ואחריו לפני כל חיבור או חיסור שאינו בתוך סוגריים. */
export function formulaLines(parts: Part[]): Part[][] {
  const equals = parts.findIndex((p) => p.kind === 'text' && /^[=≤≥≈]$/.test(p.text))
  if (equals < 0) return [parts]
  const lines: Part[][] = [parts.slice(0, equals + 1)]
  let depth = 0
  for (const part of parts.slice(equals + 1)) {
    const text = part.kind === 'text' ? part.text : ''
    if (lines.length === 1 || (depth === 0 && /^[+−-]$/.test(text))) lines.push([])
    lines.at(-1)!.push(part)
    // סוגריים שיש בתוכם שבר מגיעים כחלקים נפרדים
    if (text === '(') depth++
    else if (text.startsWith(')')) depth--
  }
  return lines
}
