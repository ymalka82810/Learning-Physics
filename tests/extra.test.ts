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
    ['newton-4-push-and-run', { m: 5, F: 30, T: 4 }, [6, 24, 48]],
    ['newton-4-release', { m: 5, F: 40, k: 10, T: 6 }, [6, 36, 18]],
    ['newton-4-turn-back', { m: 4, F: 12, v: 15 }, [3, 5, 10]],
    ['newton-5-planets', { m: 20, x: 9 }, [200, 32, 9]],
    ['newton-4-through-wall', { g: 10, cm: 10, a: 200, b: 100 }, [150000, 1500]],
    ['newton-5-lift-trip', { m: 80, a: 1, t1: 4, t2: 5, t3: 2 }, [880, 640, 32]],
    ['newton-10-push-harder', { m: 10, s: 0.5, k: 0.4, F1: 30, F2: 60 }, [50, 30, 2]],
    ['newton-8-slide-to-stop', { v: 12, k: 0.4 }, [4, 3, 18]],
    ['newton-8-angled-pull', { m: 10, F: 50, k: 0.2 }, [70, 14, 2.6]],
    ['newton-9-up-and-back', { v: 9.6 }, [4.8, 2.4, 4.8]],
    ['newton-10-wall', { m: 2, mu: 0.5, F2: 20 }, [20, 40, 5]],
    ['newton-13-touching', { a: 3, b: 2, F: 20 }, [4, 8, 12]],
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
    ['newton-4-two-pulls', [8, 18, 42]],
    ['newton-5-scales', [70, 840]],
    ['newton-5-cable', [1550, 750, 10]],
    ['newton-4-clay', [10, 100, 440]],
    ['newton-4-toss', [20, 6, 1.8]],
    ['newton-1-ropes', [200, 160, 36]],
    ['newton-3-belt', [8, 0.3, 2.4]],
    ['newton-4-bounce', [10, 200, 105]],
    ['newton-1-hanging-in-truck', [7.5, 20]],
    ['newton-9-ramp', [5, 3.6, 6]],
    ['newton-11-not-to-slide', [4, 36, 18]],
    ['newton-7-atwood', [2, 24, 4]],
    ['newton-8-measure-friction', [2, 0.2, 16]],
    ['newton-8-push-and-let-go', [12, 18, 54]],
    ['newton-12-hold-and-release', [60, 100, 12]],
    ['newton-7-detach', [2, 4, 12]],
    ['newton-11-stuck-on-cart', [20, 40, 200]],
    ['newton-12-pushing-down', [4, 3.2, 2.4]],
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
