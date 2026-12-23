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
    ['velocity-7-chase', { kmh: 54, a: 2 }, [15, 15, 225, 30]],
    ['velocity-2-back', { v1: 4, t1: 30, v2: 2, t2: 20 }, [160, 3.2, 1.6]],
    ['velocity-7-race', { d: 1000, a1: 4, top1: 40, a2: 2, top2: 50 }, [30, 32.5, 125]],
    ['fall-1-tower', { h: 180, t: 3 }, [30, 45, 135]],
    ['fall-2-round-trip', { v0: 30, v: 10 }, [3, 45, 4]],
    ['fall-1-last-second', { T: 4 }, [4, 80]],
    ['fall-2-roof', { v0: 10, h: 40 }, [2, 30, 4]],
    ['fall-3-ledge', { h: 45, v0: 40 }, [3, 120, 50]],
    ['fall-3-window', { t: 2, v0: 15 }, [15, 25]],
  ] as const)('%s: תשובות ידועות', (id, numbers, answers) => {
    const mission = practiceMission(id)
    const got = mission.sections!.parts.map((p) => p.answer(numbers))
    expect(got.length).toBe(answers.length)
    got.forEach((value, i) => expect(value).toBeCloseTo(answers[i]!, 6))
    expect(sectionQuestion(mission, 0, 1).scene).toBeDefined()
  })

  // שלבי המפה, במספרים של המפה
  it.each([
    ['velocity-2-pace', [36, 20, 7.2]],
    ['velocity-2-equal', [180, 4]],
    ['velocity-5-tree', [20, 4, 20]],
    ['velocity-6-ambulance', [4, 400, 16]],
    ['velocity-7-cover', [25, 10, 10, 100]],
    ['velocity-7-third', [4, 30]],
    ['velocity-7-must', [60, 360, 1.8]],
    ['velocity-7-headstart', [30, 32.5, 2.5]],
    ['velocity-7-trains', [60, 112.5, 2]],
    ['velocity-7-police', [50, 20, 800]],
    ['velocity-7-roadworks', [5, 210, 102.5]],
    ['velocity-7-gap', [480, 310, 170]],
    ['fall-1-lake', [20, 2, 60]],
    ['fall-2-down', [30, 40, 75]],
    ['fall-2-balloon', [45, 30, 4]],
    ['fall-2-meet', [2, 40, 10]],
    ['fall-3-table', [3, 0.5, 1.5]],
    ['fall-3-plane', [5, 300, 200]],
    ['fall-2-together', [4, 2, 30]],
    ['fall-2-rocket', [40, 180, 15]],
    ['fall-3-stairs', [0.4, 0.8, 4]],
  ] as const)('%s: תשובות ידועות', (id, answers) => {
    const mission = practiceMission(id)
    expect(mission.sections!.parts.length).toBe(answers.length)
    answers.forEach((answer, i) => expect(sectionQuestion(mission, i).answer).toBeCloseTo(answer, 6))
  })

  it('האצה עד מהירות מרבית', () => {
    expect(timeWithTopSpeed({ acceleration: 2, top: 20, distance: 64 })).toBe(8)
    expect(timeWithTopSpeed({ acceleration: 2, top: 20, distance: 300 })).toBe(20)
    expect(positionWithTopSpeed({ acceleration: 2, top: 20, time: 8 })).toBe(64)
    expect(positionWithTopSpeed({ acceleration: 2, top: 20, time: 20 })).toBe(300)
  })
})
