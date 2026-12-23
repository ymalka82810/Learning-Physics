import { beforeAll, describe, expect, it, vi } from 'vitest'
import { formatNumber } from '../src/questions/engine'
import { missions, sceneIsOpen, sectionQuestion } from '../src/story/story'
import { numbersIn, writtenOn } from './scene-text'

describe('הציורים בשלבי המפה', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each(missions.map((m) => [m.templateId, m] as const))('%s: ציור בכל סעיף, בלי לגלות תשובה שעוד לא נמצאה', (_, mission) => {
    const { parts, intro } = mission.sections!
    const leaks: string[] = []
    for (let i = 0; i < parts.length; i++) {
      const { scene, numbers } = sectionQuestion(mission, i)
      expect(scene).toBeDefined()
      const shown = writtenOn(scene!, sceneIsOpen(mission, i) ? scene!.duration : scene!.revealUntil)
      const known = new Set([intro(numbers), ...parts.slice(0, i + 1).map((p) => p.ask(numbers))].flatMap(numbersIn))
      for (const found of parts.slice(0, i)) known.add(numbersIn(formatNumber(found.answer(numbers)))[0]!)
      parts.slice(i).forEach((later, j) => {
        const [answer] = numbersIn(formatNumber(later.answer(numbers)))
        if (shown.has(answer!) && !known.has(answer!)) leaks.push(`סעיף ${i + 1} מגלה את התשובה של סעיף ${i + j + 1}: ${answer}`)
      })
    }
    expect(leaks).toEqual([])
  })
})
