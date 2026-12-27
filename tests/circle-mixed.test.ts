import { beforeAll, describe, expect, it, vi } from 'vitest'
import { circleMixed } from '../content/extra/circle-mixed'
import { mapNumbers } from '../content/map-numbers'

beforeAll(() => {
  vi.stubGlobal('localStorage', { getItem: () => null })
})

describe('שלבים שמשלבים תנועה מעגלית', () => {
  // נפתר ביד, במספרים הקבועים של המפה. g = 10
  it.each([
    ['circle-2-cut', [6.3, 0.4, 2.5, 7.4]],
    ['circle-3-exit-brake', [12.6, 5, 15.8]],
    ['circle-3-enter-bend', [20, 80, 113.1]],
    ['circle-5-drop', [225, 2, 10, 20.6]],
    ['circle-5-scale', [10, 1200, 120]],
    ['circle-1-meet', [23.6, 94.2, 60]],
    ['circle-3-shoe', [50, 3, 1.5]],
  ])('%s: תשובות ידועות', (id, expected) => {
    const { parts } = circleMixed.find((e) => e.template.id === id)!.mission.sections!
    expect(parts).toHaveLength(expected.length)
    parts.forEach((p, i) => expect(p.answer(mapNumbers[id]!), p.id).toBeCloseTo(expected[i]!, 9))
  })
})
