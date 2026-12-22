/** חלק בנוסחה: טקסט רגיל, שבר או שורש */
export type Part =
  | { kind: 'text'; text: string }
  | { kind: 'fraction'; top: Part[]; bottom: Part[] }
  | { kind: 'root'; inside: Part[] }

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
  return word ? [...found, word] : found
}

const inner = (word: string) => (word.startsWith('(') && word.endsWith(')') ? word.slice(1, -1) : word)

/** הופך שורת חישוב כמו "t = 300 / (20 + 10)" לחלקים, כדי להציג שבר אמיתי ולא קו נטוי. */
export function parseFormula(math: string): Part[] {
  const list = words(math)
  const parts: Part[] = []
  for (let i = 0; i < list.length; i++) {
    const word = list[i]!
    if (list[i + 1] === '/' && list[i + 2]) {
      parts.push({ kind: 'fraction', top: parseFormula(inner(word)), bottom: parseFormula(inner(list[i + 2]!)) })
      i += 2
    } else if (word.startsWith('√(') && word.endsWith(')')) parts.push({ kind: 'root', inside: parseFormula(word.slice(2, -1)) })
    else parts.push({ kind: 'text', text: word })
  }
  return parts
}
