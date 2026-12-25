import { describe, expect, it, vi } from 'vitest'
import { clips } from '../content/clips'
import { extras } from '../content/extra'
import { makeFilm } from '../src/engine/film/film'
import { missions, sectionQuestion } from '../src/story/story'

vi.stubGlobal('localStorage', { getItem: () => null })

/** בד ציור שרק זוכר מה נכתב עליו, ואיפה קיבל מספר שאינו מספר */
function fakeCanvas() {
  const written: string[] = []
  const broken: string[] = []
  const known: Record<string, unknown> = {
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  const context = new Proxy({}, {
    get: (_, key) => known[String(key)] ?? ((...args: unknown[]) => {
      if (key === 'strokeText' || key === 'fillText') written.push(String(args[0]))
      if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) broken.push(String(key))
    }),
    set: () => true,
  }) as CanvasRenderingContext2D
  return { context, written, broken }
}

const all = [...missions, ...extras.map((e) => e.mission).filter((m) => !missions.some((x) => x.templateId === m.templateId))].filter((m) => m.sections && !m.chain)

describe('סרטון אחרי תשובה', () => {
  it('לכל סעיף בכל שאלה יש צילום', () => {
    const missing = all.flatMap((m) => m.sections!.parts.filter((p) => !clips[m.templateId]?.[p.id]).map((p) => `${m.templateId} ${p.id}`))
    expect(missing).toEqual([])
    const extra = Object.entries(clips).flatMap(([id, parts]) => {
      const mission = all.find((m) => m.templateId === id)
      return Object.keys(parts).filter((p) => !mission?.sections!.parts.some((x) => x.id === p)).map((p) => `${id} ${p}`)
    })
    expect(extra).toEqual([])
  })

  it.each(all.map((m) => [m.templateId, m] as const))('%s: מצויר מההתחלה עד הסוף, גם בתשובה שגויה', (id, mission) => {
    for (const [index, part] of mission.sections!.parts.entries()) {
      for (const seed of [0, 1, 2, 3]) {
        const q = sectionQuestion(mission, index, seed)
        for (const factor of [1, 0.5, 1.6, 0.01, 30, -1, 0]) {
          const correct = factor === 1
          const film = makeFilm({ scene: q.scene!, shotOf: (a) => clips[id]![part.id]!(q.numbers, a), given: q.answer * factor, answer: q.answer, correct, bare: !correct })
          const where = `${part.id} seed ${seed} ×${factor}`
          expect(Number.isFinite(film.duration), where).toBe(true)
          expect(film.length, where).toBeGreaterThan(0)
          expect(film.length, where).toBeLessThanOrEqual(20)
          expect(film.say, where).toBeTruthy()
          const { context, written, broken } = fakeCanvas()
          for (const k of [0, 0.3, 0.7, 1]) film.draw(context, { w: 360, h: 640, t: film.duration * k, skins: {} })
          expect([...new Set(broken)], where).toEqual([])
          expect(written.filter((t) => /NaN|Infinity|undefined/.test(t)), where).toEqual([])
          if (correct) expect(film.real && !clips[id]![part.id]!(q.numbers, q.answer).real, where).toBeFalsy()
        }
      }
    }
  })
})
