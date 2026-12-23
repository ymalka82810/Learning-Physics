import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Scene } from '../src/engine/scene'
import { formatNumber } from '../src/questions/engine'
import { MAP_SEED, missions, sceneIsOpen, sectionQuestion } from '../src/story/story'

const numbersIn = (text: string) => (text.replaceAll(',', '').match(/\d+(\.\d+)?/g) ?? []).map(Number)

/** כל המספרים שנכתבים על הציור עד הרגע end. מספרי הסרגל לא נספרים, כי הם רק קנה מידה */
function written({ draw }: Scene, end: number) {
  const seen: string[] = []
  const known: Record<string, unknown> = {
    strokeText: (text: string) => seen.push(text),
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  const c = new Proxy({}, { get: (_, key) => known[String(key)] ?? (() => {}), set: () => true }) as CanvasRenderingContext2D
  for (let i = 0; i <= 12; i++) draw(c, { w: 340, h: 200, t: (end * i) / 12, skins: {} })
  return new Set(seen.flatMap(numbersIn))
}

describe('הציורים בשלבי המפה', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each(missions.map((m) => [m.templateId, m] as const))('%s: ציור בכל סעיף, בלי לגלות תשובה שעוד לא נמצאה', (_, mission) => {
    const { parts, intro } = mission.sections!
    const leaksWith = (seed: number) => {
      const leaks: string[] = []
      for (let i = 0; i < parts.length; i++) {
        const { scene, numbers } = sectionQuestion(mission, i, seed)
        expect(scene).toBeDefined()
        const shown = written(scene!, sceneIsOpen(mission, i) ? scene!.duration : scene!.revealUntil)
        const known = new Set([intro(numbers), ...parts.slice(0, i + 1).map((p) => p.ask(numbers))].flatMap(numbersIn))
        for (const found of parts.slice(0, i)) known.add(numbersIn(formatNumber(found.answer(numbers)))[0]!)
        parts.slice(i).forEach((later, j) => {
          const [answer] = numbersIn(formatNumber(later.answer(numbers)))
          if (shown.has(answer!) && !known.has(answer!)) leaks.push(`סעיף ${i + 1} מגלה את התשובה של סעיף ${i + j + 1}`)
        })
      }
      return leaks
    }
    // המספרים הקבועים נבחרו כך שאין גילוי בכלל
    expect(leaksWith(MAP_SEED)).toEqual([])
    // בחזרה, מד מהירות שרץ עובר לפעמים במקרה על התשובה. גילוי אמיתי חוזר ברוב המספרים
    const seeds = 20
    const times = new Map<string, number>()
    for (let seed = 1; seed <= seeds; seed++) for (const leak of leaksWith(seed)) times.set(leak, (times.get(leak) ?? 0) + 1)
    expect([...times].filter(([, count]) => count > seeds / 4)).toEqual([])
  })
})
