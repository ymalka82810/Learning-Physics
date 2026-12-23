import { beforeAll, describe, expect, it, vi } from 'vitest'
import { topics } from '../content/topics'
import { consequence, triedOf } from '../src/engine/tried'
import { buildQuestion } from '../src/questions/engine'
import { missions, sectionQuestion } from '../src/story/story'
import { writtenOn } from './scene-text'

const questions = [
  ...topics.flatMap((t) => t.subtopics.flatMap((s) => s.templates.map((template) => buildQuestion(template, 7)))),
  ...missions.flatMap((m) => (m.sections?.parts ?? []).map((_, i) => sectionQuestion(m, i))),
]

describe('לראות מה התשובה עושה', () => {
  beforeAll(() => vi.stubGlobal('localStorage', { getItem: () => null }))

  it('קיים בחלק ניכר מהשאלות', () => {
    const shown = questions.filter((q) => triedOf(q))
    console.log(`${shown.length} מתוך ${questions.length}`)
    expect(shown.length).toBeGreaterThan(40)
  })

  it('מצויר בלי שגיאות, גם לתשובה קטנה וגם לגדולה', () => {
    for (const q of questions) {
      if (!triedOf(q)) continue
      for (const factor of [0.5, 1.6]) {
        const shown = consequence(q, q.answer * factor)!
        writtenOn(shown.scene, shown.scene.duration)
      }
    }
  })

  it('לא מוצג כשהמספר לא הגיוני לציור, או כשאין מה להראות', () => {
    const q = questions.find((x) => triedOf(x))!
    expect(consequence(q, -1)).toBeNull()
    expect(consequence(q, q.answer * 10)).toBeNull()
    expect(consequence({ ...q, unit: 'ניוטון' }, 3)).toBeNull()
  })
})
