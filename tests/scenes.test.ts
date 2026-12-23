import { beforeAll, describe, expect, it, vi } from 'vitest'
import { formatNumber } from '../src/questions/engine'
import { MAP_SEED, missions, sceneIsOpen, sectionQuestion } from '../src/story/story'
import { allUnderstanding } from '../src/understanding/subtopic'
import { numbersIn, textOn, writtenOn } from './scene-text'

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
        const shown = writtenOn(scene!, sceneIsOpen(mission, i) ? scene!.duration : scene!.revealUntil)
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

describe('שאלה על שני גופים מראה את שניהם', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it('כדור מופל וכדור נזרק אופקית', () => {
    const scene = allUnderstanding.find((i) => i.id === 'intuition-bullet')!
    if (scene.kind !== 'choice') throw new Error('לא שאלת בחירה')
    expect(textOn(scene.scene!(), 3)).toEqual(expect.arrayContaining(['נזרק', 'הופל']))
  })

  it.each([
    ['units-1-speed', 'המכונית העוקפת'],
    ['units-1-trip', 'המשאית השנייה'],
  ])('%s: הגוף השני מופיע רק בסעיף שמדבר עליו', (id, name) => {
    const mission = missions.find((m) => m.templateId === id)!
    const written = (i: number) => textOn(sectionQuestion(mission, i).scene!, 1).join(' ')
    const last = mission.sections!.parts.length - 1
    expect(written(last)).toContain(name.split(' ')[1]!)
    expect(written(0)).not.toContain(name.split(' ')[1]!)
  })
})
