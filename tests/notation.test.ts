import { describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { hasSections, missions, practiceMission, sectionQuestion } from '../src/story/story'
import { buildQuestion } from '../src/questions/engine'
import { inNotation, NOTATION, QUANTITIES, toNotation, type Notation } from '../src/questions/notation'

const subtopics = topics.flatMap((t) => t.subtopics)
const common = toNotation({})
/** כל סימון לבדו, וגם כל הגדלים יחד בכל אחת מהדרגות */
const all: Notation[] = [
  ...QUANTITIES.flatMap((q) => NOTATION[q].options.map((sign) => ({ ...common, [q]: sign }))),
  ...[1, 2, 3, 4].map((i) => toNotation(Object.fromEntries(QUANTITIES.map((q) => [q, NOTATION[q].options[Math.min(i, NOTATION[q].options.length - 1)]])))),
]
const other = (change: Partial<Notation>) => ({ ...common, ...change })

describe('סימונים', () => {
  it('ברירת המחדל לא משנה כלום', () => {
    for (const s of subtopics) for (const { math } of s.lesson.formulas) expect(inNotation(math, common)).toBe(math)
    expect(inNotation('המהירות אחרי זמן t: ‏v(t) = 5 m/s', common, true)).toBe('המהירות אחרי זמן t: ‏v(t) = 5 m/s')
  })
  it('מה ששמור בכיתה ולא מוכר מקבל את הסימון הנפוץ', () => {
    expect(toNotation(undefined)).toEqual(common)
    expect(toNotation({ net: 'R', weight: 'x', extra: 1 })).toEqual(other({ net: 'R' }))
  })
  it.each([
    [{ displacement: 's' }, 'Δx₁ = 5 · 4 s = 20 m', 's₁ = 5 · 4 s = 20 m'],
    [{ displacement: 's' }, 's = a + b', 'd = a + b'],
    [{ start: 'vᵢ' }, 'v² = v₀² + 2 · a · Δx', 'v² = vᵢ² + 2 · a · Δx'],
    [{ average: '⟨v⟩' }, 'v̄ = 240 / 4.5', '⟨v⟩ = 240 / 4.5'],
    [{ time: 'Δt' }, 'h = (g · t²) / 2', 'h = (g · Δt²) / 2'],
    [{ time: 'Δt' }, 't = d / (v₁ + v₂)', 'Δt = d / (v₁ + v₂)'],
    [{ time: 'Δt' }, 'Δt = t₂ − t₁', 'Δt′ = t₂ − t₁'],
    [{ net: 'Fₙₑₜ' }, 'ΣF = √(F₁² + F₂²)', 'Fₙₑₜ = √(F₁² + F₂²)'],
    [{ weight: 'G' }, 'N + F↑ = W + F↓', 'N + F↑ = G + F↓'],
    [{ normal: 'Fₙ' }, 'N = 5 · 10 = 50 N', 'Fₙ = 5 · 10 = 50 N'],
    [{ normal: 'Fₙ' }, 'f = μ · N', 'f = μ · Fₙ'],
    [{ friction: 'Ff' }, 'a = (F − f) / m', 'a = (F − Ff) / m'],
    [{ friction: 'Ff' }, 'fₖ = μₖ · N', 'Ffₖ = μₖ · N'],
    [{ tension: 'Fₜ' }, 'T = m₂ · a', 'Fₜ = m₂ · a'],
    [{ tension: 'Fₜ' }, 'T = 2 · 5 + 300 = 310 s', 'T = 2 · 5 + 300 = 310 s'],
    [{ angle: 'α' }, 'a = g · sinθ', 'a = g · sinα'],
    [{ second: 'sec' }, 'v = 20 / 4 s = 5 m/s', 'v = 20 / 4 sec = 5 m/sec'],
    [{ second: 'sec' }, 'a = 2 m/s²', 'a = 2 m/sec²'],
    [{ second: 'sec' }, 't [s]', 't [sec]'],
    [{ second: 'sec' }, 's = a + b', 's = a + b'],
  ] as const)('%o: %s', (change, from, to) => expect(inNotation(from, other(change))).toBe(to))
  it('במשפט בעברית היחידות נשארות, ו־T הוא זמן', () => {
    const chosen = other({ normal: 'Fₙ', tension: 'Fₜ', second: 'sec' })
    expect(inNotation('ניוטון (N)', chosen, true)).toBe('ניוטון (N)')
    expect(inNotation('עכשיו זו נפילה של T שניות.', chosen, true)).toBe('עכשיו זו נפילה של T שניות.')
    expect(inNotation('N פחות mg שווה ל־ma, במהירות 5 m/s.', chosen, true)).toBe('Fₙ פחות mg שווה ל־ma, במהירות 5 m/sec.')
  })
  it('זמן כולל לא נעשה מתיחות בשום שאלה', () => {
    const chosen = other({ tension: 'Fₜ' })
    for (const mission of missions.filter((m) => m.sections))
      for (let i = 0; i < mission.sections!.parts.length; i++)
        for (const { math } of sectionQuestion(mission, i).solution)
          if (math && /^T\b.* s$/.test(math)) expect(inNotation(math, chosen), mission.templateId).not.toContain('Fₜ')
  })
  it('הזווית נכתבת בפתרונות תמיד θ, ולכן מקבלת את הסימון של הכיתה', () => {
    // α עם התו הבלתי נראה היא תאוצה זוויתית, ולא זווית
    for (const { templateId } of missions.filter((m) => hasSections(m.templateId))) {
      const mission = practiceMission(templateId)
      for (let i = 0; i < mission.sections!.parts.length; i++)
        for (const { math } of sectionQuestion(mission, i, 1).solution) expect(math ?? '', templateId).not.toMatch(/[αβφ](?!\u2060)/)
    }
  })
  it.each(subtopics.map((s) => [s.id, s] as const))('%s: בכל בחירה, לכל גודל סימון אחר', (_, { lesson }) => {
    for (const notation of all) {
      const signs = lesson.symbols.map((s) => inNotation(s.sign, notation))
      expect(new Set(signs).size, JSON.stringify(notation)).toBe(signs.length)
    }
  })
  it('s הוא דרך רק בנושא דרך והעתק', () => {
    for (const s of subtopics.filter((s) => s.id !== 'velocity-1')) {
      const math = [
        ...s.lesson.formulas.map((x) => x.math),
        ...s.templates.flatMap((t) => buildQuestion(t, 1).solution.filter((step) => !step.text.startsWith('מחברים את הדרך')).map((step) => step.math ?? '')),
      ]
      for (const line of math) expect(line).not.toMatch(/^s[₁₂ ]|· s$/)
    }
  })
})
