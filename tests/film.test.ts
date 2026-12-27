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

describe('הסרטון לפי המספרים של השאלה', () => {
  const seeds = Array.from({ length: 12 }, (_, i) => i)
  // הדגל כאן הוא המרחק שנשאר, ולא המקום שבו המשאית נמצאת בסוף
  const open = ['units-1-distance left']

  it('עם התשובה הנכונה מגיעים בדיוק ליעד שבשאלה', () => {
    const missed: string[] = []
    for (const mission of all) {
      for (const [index, part] of mission.sections!.parts.entries()) {
        const name = `${mission.templateId} ${part.id}`
        if (open.includes(name)) continue
        for (const seed of seeds) {
          const q = sectionQuestion(mission, index, seed)
          const shot = clips[mission.templateId]![part.id]!(q.numbers, q.answer)
          if ((shot.kind !== 'line' && shot.kind !== 'air') || shot.goal === undefined) continue
          const end = shot.kind === 'line' ? shot.x(shot.T) : shot.at(shot.T)[0]
          if (Math.abs(end - shot.goal) > 0.02 * Math.max(1, Math.abs(shot.goal))) missed.push(`${name} seed ${seed}: ${end} ≠ ${shot.goal}`)
        }
      }
    }
    expect(missed).toEqual([])
  })

  it('רכבות על אותה מסילה: עם התשובה הנכונה הן נעצרות זו מול זו, ועם בלימה חלשה יותר הן נפגשות בתנועה', () => {
    const mission = all.find((m) => m.templateId === 'velocity-7-trains')!
    const index = mission.sections!.parts.findIndex((p) => p.id === 'a')
    for (const seed of seeds) {
      const q = sectionQuestion(mission, index, seed)
      const gapAt = (answer: number) => {
        const shot = clips['velocity-7-trains']!.a!(q.numbers, answer)
        if (shot.kind !== 'line') throw new Error('צפוי צילום על קו')
        const between = (t: number) => shot.others![0]!.x(t) - shot.x(t)
        return { end: between(shot.T), moving: between(shot.T * 0.7) }
      }
      expect(Math.abs(gapAt(q.answer).end), `seed ${seed}`).toBeLessThan(1)
      const shot = (answer: number) => clips['velocity-7-trains']!.a!(q.numbers, answer) as { crash?: number; T: number }
      expect(shot(q.answer).crash, `seed ${seed}`).toBeUndefined()
      expect(shot(q.answer * 2).crash, `seed ${seed}`).toBeUndefined()
      const hit = shot(q.answer * 0.8)
      expect(hit.crash, `seed ${seed}`).toBeGreaterThan(0)
      expect(hit.T, `seed ${seed}`).toBeGreaterThan(hit.crash!)
      const impact = (answer: number) => (shot(answer) as { impact?: number }).impact!
      expect(impact(q.answer * 0.95), `seed ${seed}`).toBeLessThan(impact(q.answer * 0.7))
      expect(impact(q.answer * 0.7), `seed ${seed}`).toBeLessThan(impact(q.answer * 0.2))
      const weak = gapAt(q.answer * 0.5)
      expect(Math.abs(weak.end), `seed ${seed}`).toBeLessThan(1)
      expect(Math.abs(weak.moving), `seed ${seed}`).toBeLessThan(1)
    }
  })
})

describe('סרטון של בלימה', () => {
  const shot = (id: string, factor: number) => {
    const mission = all.find((m) => m.templateId === id)!
    const q = sectionQuestion(mission, 0, 1)
    const line = clips[id]!.v!(q.numbers, q.answer * factor)
    if (line.kind !== 'line') throw new Error('לא תנועה לאורך קו')
    const speed = (k: number) => (line.x(line.T * k + 1e-4) - line.x(line.T * k)) / 1e-4
    return { line, speed, n: q.numbers, v: q.answer }
  }

  it.each(['velocity-5-tree', 'velocity-5-stop'])('%s: בשאלה על המהירות ההתחלתית רואים את הבלימה', (id) => {
    const { speed, v } = shot(id, 1)
    expect(speed(0)).toBeCloseTo(v, 1)
    expect(speed(0.5)).toBeCloseTo(v / 2, 1)
    expect(speed(1)).toBeCloseTo(0, 1)
  })

  it('velocity-5-tree: בתשובה הנכונה עוצרים לפני העץ, ובמהירות גדולה מדי מתנגשים בו', () => {
    const right = shot('velocity-5-tree', 1)
    expect(right.line.x(right.line.T)).toBeLessThan(right.n.d!)
    expect(right.line.crash).toBeUndefined()
    const fast = shot('velocity-5-tree', 3.6)
    expect(fast.line.x(fast.line.crash!)).toBeCloseTo(fast.n.d!, 6)
    expect(fast.line.x(fast.line.T)).toBe(fast.n.d)
    expect(fast.line.impact).toBeGreaterThan(0)
  })
})
