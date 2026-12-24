import { afterEach, describe, expect, it, vi } from 'vitest'
import { G, setG } from '../src/physics/dynamics'
import { playable } from '../src/study/plan'
import { changeG, needsG, stampG } from '../src/tasks/examG'
import { examGrade, type Sheet } from '../src/tasks/exams'
import { questionOf, type Item } from '../src/tasks/tasks'

vi.mock('../src/shared/firebase', () => ({ auth: { currentUser: null } }))

afterEach(() => setG(10))

const site = (subtopicId: string, templateId: string): Item => ({ kind: 'site', subtopicId, templateId, seed: 3, american: false })
const weightItem = site(playable.find((s) => s.templates.some((t) => t.id === 'newton-5-weight'))!.id, 'newton-5-weight')
const steady = playable.find((s) => s.id === 'velocity-3')!
const law = (g: number): Item => ({ kind: 'own', by: 'law', law: 'weight', find: 'W', values: { m: 10, g }, text: '', seed: 1, wrong: null })
const sheet = (value: number): Sheet => ({ startedAt: null, answers: { 0: value } })

describe('g במבחן', () => {
  it('מחשבים לפי מה שהמורה קבע, גם אצל מי שבחר ערך אחר, ותוצאה לפי ערך אחר לא מתקבלת', () => {
    const items = stampG([weightItem], 9.81)
    for (const own of [10, 9.8, 9.81]) {
      setG(own)
      const question = questionOf(items[0]!)!
      const mass = question.numbers.mass!
      expect(question.answer).toBeCloseTo(mass * 9.81, 6)
      expect(question.otherG).toEqual([])
      expect(G).toBe(own)
      expect(examGrade(items, sheet(mass * 9.81))).toBe(100)
      // 1.9% מעל, יותר מהסטייה המותרת
      expect(examGrade(items, sheet(mass * 10))).toBe(0)
    }
  })
  it('אזהרה רק כשהתשובות תלויות ב־g', () => {
    expect(needsG([weightItem], 10)).toBe(true)
    expect(needsG(steady.templates.map((t) => site(steady.id, t.id)), 10)).toBe(false)
    expect(needsG([law(9.8)], 9.8)).toBe(true)
    expect(needsG([law(1.6)], 10)).toBe(false)
  })
  it('החלפת g מעדכנת שאלות של המורה, אבל לא g שהוקלד בכוונה', () => {
    const next = changeG([law(10), law(1.6)], 10, 9.8)
    expect(next.map((item) => questionOf(item)!.answer)).toEqual([98, 16])
  })
})
