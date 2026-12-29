import { expect, test } from 'vitest'
import { formulaLines, parseFormula, type Part } from '../src/questions/formulaParts'

const show = (parts: Part[]): string =>
  parts.map((p) => (p.kind === 'text' ? p.text : p.kind === 'fraction' ? `[${show(p.top)}/${show(p.bottom)}]` : p.kind === 'root' ? `√[${show(p.inside)}]` : `${p.top}/${p.bottom}`)).join(' ')
const lines = (math: string) => formulaLines(parseFormula(math)).map(show)

test.each([
  ['v = ω · R', ['v =', 'ω · R']],
  ['Δx = v₀ · t + (a · t²) / 2', ['Δx =', 'v₀ · t', '+ [a · t²/2]']],
  ['F − m · g · sinθ = m · a', ['F − m · g · sinθ =', 'm · a']],
  // חיבור שבתוך סוגריים, שבר או שורש לא נקרע לשתי שורות
  ['a = g · (sinθ − μ · cosθ)', ['a =', 'g · (sinθ − μ · cosθ)']],
  ['N = m · (g + v² / R) − T', ['N =', 'm · ( g + [v²/R] )', '− T']],
  ['x = (a / b + c)² + d', ['x =', '( [a/b] + c )²', '+ d']],
  ['v = √(v₀² + (g · t)²)', ['v =', '√[v₀² + (g · t)²]']],
  ['F₁ = −F₂', ['F₁ =', '−F₂']],
])('שורות של %s', (math, expected) => expect(lines(math)).toEqual(expected))
