import { beforeAll, describe, expect, it, vi } from 'vitest'
import { solve, givensOf } from '../src/tasks/chain/engine'
import { liveScene } from '../src/tasks/chain/scene'
import { newStep } from '../src/tasks/chain/SectionForm'
import { newStart } from '../src/tasks/chain/StartForm'
import { TOPICS } from '../src/tasks/chain/topics'
import type { Start, Step } from '../src/tasks/chain/types'
import { showAnswer } from '../src/questions/engine'
import { numbersIn, writtenOn } from './scene-text'

function startOf(id: string): Start {
  const start = newStart(id)
  if (id.startsWith('graph')) return { ...start, points: [{ t: 0, v: 0 }, { t: 6, v: 12 }] }

  return start
}

describe('הדגמה חיה בסעיף', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each(TOPICS.filter((t) => t.id !== 'units').map((t) => [t.name, t] as const))('%s: מצוירת, ולא כותבת תשובה', (_, topic) => {
    const start = startOf(topic.id)
    const step: Step = newStep(topic, 'ask')
    let drawn = 0
    for (const ask of topic.asks) {
      if (ask.marks) continue
      const one = { ...step, asks: [ask.id] }
      const solved = solve(start, [one], 10)[0]!
      const scene = liveScene(start, one, solved, 10)
      if (!scene || solved.problem) continue
      drawn++
      const known = new Set(givensOf(start, 10).flatMap(numbersIn))
      const shown = writtenOn(scene, scene.revealUntil)
      for (const answer of solved.answers) {
        const [value] = numbersIn(showAnswer(answer.value))
        if (!known.has(value!)) expect(shown.has(value!), `${ask.name}: ${value}`).toBe(false)
      }
    }
    expect(drawn).toBeGreaterThan(0)
  })
})

describe('סעיף חדש', () => {
  it.each(TOPICS.map((t) => [t.name, t] as const))('%s: המספרים שמולאו מראש אפשריים', (_, topic) => {
    const start = startOf(topic.id)
    for (const type of topic.changes.length ? (['ask', 'change'] as const) : (['ask'] as const)) {
      const step: Step = { ...newStep(topic, type), asks: [topic.asks[0]!.id] }
      expect(solve(start, [step], 10)[0]!.problem, type).toBeNull()
    }
  })
})
