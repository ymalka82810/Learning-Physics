import { describe, expect, it, vi } from 'vitest'
import { motionStages } from '../content/extra/chained-motion'
import { isSlowing } from '../src/engine/vehicles'
import { sectionQuestion } from '../src/story/story'

vi.stubGlobal('localStorage', { getItem: () => null })

describe('אורות בלימה', () => {
  it('נדלקים רק כשמאטים, גם אם המהירות יורדת רק במעט', () => {
    const braking = (t: number) => 18 * t - t * t
    for (const t of [0, 1, 2]) expect(isSlowing(braking, t, 2)).toBe(true)
    for (const t of [0, 1, 2]) {
      expect(isSlowing((s) => 500 + 18 * s, t, 2)).toBe(false)
      expect(isSlowing((s) => 3 * s + s * s, t, 2)).toBe(false)
    }
  })

  it.each([['velocity-5-gust', 1], ['velocity-7-bridge', 2]] as const)('%s: מה שלפנינו נשאר לפנינו', (id, section) => {
    const mission = motionStages.find((e) => e.mission.templateId === id)!.mission
    const index = mission.sections!.parts.findIndex((p) => p.section === section)
    expect(sectionQuestion(mission, index).scene!.world!.clear).toBeGreaterThan(0)
  })
})
