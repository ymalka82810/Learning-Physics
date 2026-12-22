import { describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { buildQuestion } from '../src/questions/engine'
import { inNotation, NOTATION, QUANTITIES, type Notation } from '../src/questions/notation'

const subtopics = topics.flatMap((t) => t.subtopics)
const common = Object.fromEntries(QUANTITIES.map((q) => [q, NOTATION[q].options[0]])) as Notation
/** כל הצירופים של הסימונים */
const all = QUANTITIES.reduce<Notation[]>(
  (list, q) => list.flatMap((n) => NOTATION[q].options.map((sign) => ({ ...n, [q]: sign }))),
  [common],
)

describe('סימונים', () => {
  it('ברירת המחדל לא משנה כלום', () => {
    for (const s of subtopics) for (const { math } of s.lesson.formulas) expect(inNotation(math, common)).toBe(math)
  })
  it('מחליף סימון ולא יחידות או סימונים אחרים', () => {
    const other: Notation = { displacement: 's', net: 'R', weight: 'G', friction: 'fₖ' }
    expect(inNotation('Δx₁ = 5 · 4 s = 20 m', other)).toBe('s₁ = 5 · 4 s = 20 m')
    expect(inNotation('v² = v₀² + 2 · a · Δx', other)).toBe('v² = v₀² + 2 · a · s')
    expect(inNotation('N + F↑ = W + F↓', other)).toBe('N + F↑ = G + F↓')
    expect(inNotation('a = (F − f) / m', other)).toBe('a = (F − fₖ) / m')
    expect(inNotation('ΣF = √(F₁² + F₂²)', other)).toBe('R = √(F₁² + F₂²)')
    expect(inNotation('s = a + b', other)).toBe('d = a + b')
  })
  it.each(subtopics.map((s) => [s.id, s] as const))('%s: בכל בחירה, לכל גודל סימון אחר', (_, { lesson }) => {
    for (const notation of all) {
      const signs = lesson.symbols.map((s) => inNotation(s.sign, notation))
      expect(new Set(signs).size).toBe(signs.length)
    }
  })
  it('s הוא דרך רק בנושא דרך והעתק', () => {
    for (const s of subtopics.filter((s) => s.id !== 'velocity-1')) {
      const math = [
        ...s.lesson.formulas.map((x) => x.math),
        ...s.templates.flatMap((t) => buildQuestion(t, 1).solution.map((step) => step.math ?? '')),
      ]
      for (const line of math) expect(line).not.toMatch(/^s[₁₂ ]|· s$/)
    }
  })
})
