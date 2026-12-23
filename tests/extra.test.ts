import { beforeAll, describe, expect, it, vi } from 'vitest'
import { extras } from '../content/extra'
import { positionWithTopSpeed, timeWithTopSpeed } from '../src/physics/kinematics'
import { practiceMission, sectionQuestion } from '../src/story/story'

const BANDS = { easy: [1, 2], medium: [2, 3], hard: [3, 4], challenge: [3, 4] } as const

describe('שאלות תרגול בסגנון הספר', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each(extras.map((e) => [e.template.id, e] as const))('%s: עולה מדרגה אחת, לפי רמת השאלה', (_, e) => {
    const levels = e.mission.sections!.parts.map((p) => p.weight)
    const [low, high] = BANDS[e.template.difficulty]
    expect(levels).toEqual([...levels].sort((a, b) => a - b))
    expect([levels[0], levels.at(-1)]).toEqual([low, high])
    expect(levels.every((l) => l === low || l === high)).toBe(true)
  })

  // כל השורות חושבו ביד מהנתונים
  it.each([
    ['velocity-2-units', { kmh: 5.4, minutes: 20, after: 25 }, [1.5, 1800, 25]],
    ['velocity-5-stop', { kmh: 90, t: 5 }, [25, 5, 62.5]],
    ['velocity-7-onward', { a: 2, t1: 5, later: 10, t2: 8, t3: 12 }, [2, 20, 8, 24]],
    ['velocity-7-seconds', { v0: 8, a: 4 }, [4, 8]],
    ['velocity-6-three', { v0: 2, v: 8, t1: 3, t2: 5, t3: 2 }, [2, 31, 6.3]],
    ['velocity-4-chase', { kmh: 54, a: 2 }, [15, 15, 225, 30]],
    ['velocity-2-back', { v1: 4, t1: 30, v2: 2, t2: 20 }, [160, 3.2, 1.6]],
    ['velocity-4-race', { d: 1000, a1: 4, top1: 40, a2: 2, top2: 50 }, [30, 32.5, 125]],
  ] as const)('%s: תשובות ידועות', (id, numbers, answers) => {
    const mission = practiceMission(id)
    const got = mission.sections!.parts.map((p) => p.answer(numbers))
    expect(got.length).toBe(answers.length)
    got.forEach((value, i) => expect(value).toBeCloseTo(answers[i]!, 6))
    expect(sectionQuestion(mission, 0, 1).scene).toBeDefined()
  })

  it('האצה עד מהירות מרבית', () => {
    expect(timeWithTopSpeed({ acceleration: 2, top: 20, distance: 64 })).toBe(8)
    expect(timeWithTopSpeed({ acceleration: 2, top: 20, distance: 300 })).toBe(20)
    expect(positionWithTopSpeed({ acceleration: 2, top: 20, time: 8 })).toBe(64)
    expect(positionWithTopSpeed({ acceleration: 2, top: 20, time: 20 })).toBe(300)
  })
})
