import { afterEach, describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { G_OPTIONS, setG } from '../src/physics/dynamics'
import { buildQuestion, checkAnswer } from '../src/questions/engine'
import { missions, sectionQuestion } from '../src/story/story'

const templates = topics.flatMap((t) => t.subtopics).flatMap((s) => s.templates)
const template = (id: string) => templates.find((t) => t.id === id)!

afterEach(() => setG(10))

describe('בחירת g', () => {
  it.each(G_OPTIONS.map((g) => [g]))('עם g = %s כל השאלות תקינות ומציגות את אותו g', (g) => {
    setG(g)
    for (const source of templates)
      for (let seed = 0; seed < 60; seed++) {
        const q = buildQuestion(source, seed)
        const shown = [q.text, q.hint, ...q.solution.map((s) => `${s.text} ${s.math ?? ""}`), ...q.mistakes.map((m) => m.explain)].join(' ')
        expect(Number.isFinite(q.answer), source.id).toBe(true)
        expect(shown, source.id).not.toMatch(/NaN|undefined|\$\{|\d\.\d{7}/)
        for (const written of shown.match(/\(g = [\d.]+/g) ?? []) expect(written, source.id).toBe(`(g = ${g}`)
      }
    // בונה כל שאלה 60 פעמים. במכונה של גיטהאב זה מגיע ל־5 שניות, שהן ברירת המחדל
  }, 20_000)

  it('תשובות ידועות', () => {
    const weight = () => buildQuestion(template('newton-5-weight'), 1)
    const fall = () => buildQuestion(template('fall-1-speed'), 1)
    for (const g of G_OPTIONS) {
      setG(g)
      expect(weight().answer).toBeCloseTo(weight().numbers.mass! * g, 6)
      expect(fall().answer).toBeCloseTo(fall().numbers.t! * g, 6)
    }
  })

  it('מי שחישב עם g אחר מקבל הסבר', () => {
    setG(9.8)
    const q = buildQuestion(template('newton-5-weight'), 1)
    const verdict = checkAnswer(q, q.numbers.mass! * 10)
    expect(verdict.correct).toBe(false)
    expect(!verdict.correct && verdict.explain).toContain('g = 10')
  })

  it('בכל סעיף יש מה שנמצא בו, בכל ערך של g', () => {
    for (const g of G_OPTIONS) {
      setG(g)
      for (const mission of missions.filter((m) => m.sections)) {
        const count = mission.sections!.parts.length
        const { numbers } = sectionQuestion(mission, 0)
        const found = mission.sections!.parts.map((p) => p.found(numbers))
        expect(JSON.stringify(found)).not.toMatch(/NaN|undefined|\d\.\d{7}/)
        for (let i = 0; i < count; i++) {
          const q = sectionQuestion(mission, i)
          expect(Number.isFinite(q.answer) && q.answer > 0, q.templateId).toBe(true)
          expect([q.text, ...q.solution.map((s) => s.math)].join(' '), q.templateId).not.toMatch(/NaN|undefined|\d\.\d{7}/)
        }
      }
    }
  })
})
