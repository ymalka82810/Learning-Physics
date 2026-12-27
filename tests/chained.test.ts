import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mapNumbers } from '../content/map-numbers'
import { extras, stageExtras } from '../content/extra'
import { checkAnswer, formatNumber } from '../src/questions/engine'
import type { Numbers } from '../src/questions/types'
import { missions, partLetter, practiceMission, sectionQuestion, sectionShare, sectionStars, sectionsIntro, stageSeed } from '../src/story/story'

const all = [...extras, ...stageExtras].map((e) => e.mission).filter((m) => m.chain)
const stages = missions.filter((m) => m.chain)
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1)
const BANDS = { easy: [1, 2], medium: [2, 3], hard: [3, 4], challenge: [3, 4] }

beforeAll(() => {
  vi.stubGlobal('localStorage', { getItem: () => null })
})

describe('שאלות מתגלגלות בסיפור', () => {
  // נפתר ביד, במספרים הקבועים של המפה. בשאלה במילים המספר הוא המקום של התשובה הנכונה
  it.each([
    ['velocity-2-refuel', [1600, 16, 3600, 20]],
    ['velocity-4-escort', [40, 1000, 25, 1100]],
    ['velocity-5-gust', [18, 14, 8, 16]],
    ['velocity-6-tachograph', [2.4, 1, 250, 12.5]],
    ['velocity-7-bridge', [16, 64, 256, 4, 288, 12]],
    ['fall-1-lookout', [10, 30, 4, 40]],
    ['fall-3-cliff-sack', [80, 25, 3, 120, 50]],
    ['newton-4-headwind', [2, 8, 80, 16, 64]],
    ['newton-8-ice-road', [40, 4, 8, 6, 20, 2, 5, 50]],
    ['newton-9-yard', [5, 10, 4, 20]],
    ['newton-7-lost-cart', [2, 40, 8, 4, 18]],
    ['newton-13-sack', [2, 24, 2, 4]],
    ['circle-1-half-lap', [15.7, 14.1, 31.4, 20, 1]],
    ['circle-1-stopwatch', [16, 1.6, 20, 3.1, 6.4]],
    ['circle-4-spin-up', [6, 18, 5.1, 5.2, 24.9]],
    ['circle-4-full-ride', [6, 18, 78, 1.5, 82.5, 35.3]],
    ['circle-3-speed-limit', [15, 4, 40, 6.4]],
    ['circle-2-tighter', [3.6, 288, 460.8, 78.5, 50]],
    ['circle-2-short-rope', [3, 18, 1, 36, 9, 0.4]],
    ['circle-5-coaster', [20000, 1500, 16000, 10]],
  ])('%s: תשובות ידועות', (id, expected) => {
    const mission = stages.find((m) => m.templateId === id)!
    mission.sections!.parts.forEach((p, i) => expect(p.answer(mapNumbers[id]!), p.id).toBeCloseTo(expected[i]!, 9))
    expect(mission.sections!.parts).toHaveLength(expected.length)
  })

  it('כל השלבים המתגלגלים נבדקו, ובכל נושא יש גם שלבים מהסוג הקודם', () => {
    expect(stages).toHaveLength(20)
    for (const { subtopicId } of stages) expect(missions.some((m) => m.subtopicId === subtopicId && !m.chain), subtopicId).toBe(true)
  })

  it('לכל שלב יש עלילה, וסוף טוב וסוף פחות טוב', () => {
    for (const m of stages) for (const text of [m.title, ...m.event, m.win, m.fail]) expect(text.length, m.templateId).toBeGreaterThan(3)
  })

  it('בשמונה חזרות המספרים לא חוזרים על עצמם', () => {
    for (const m of stages) {
      const seen = Array.from({ length: 8 }, (_, run) => JSON.stringify(sectionQuestion(m, 0, stageSeed(m, run)).numbers))
      expect(new Set(seen).size, m.templateId).toBe(8)
    }
  })
})

/** הפתרון בנוסחה אחת מהנתונים, בלי המנוע שמגלגל את המצב. g = 10 */
const formulas: Record<string, (n: Numbers) => number[]> = {
  'units-1-chain': (n) => [n.d! * 1000, n.T! * 60, (n.d! * 1000) / (n.T! * 60), (n.d! * 60) / n.T!],
  'velocity-1-chain': (n) => [n.v! * n.t1!, n.v! * n.t1! + n.u! * n.t2!, n.v! * n.t1! - n.u! * n.t2!],
  'velocity-2-chain': (n) => [n.v! * n.t!, n.d! / n.u!, (n.v! * n.t! + n.d!) / (n.t! + n.d! / n.u!)],
  'velocity-3-chain': (n) => [n.x0! + 2 * n.v!, n.x0! + 4 * n.v!, n.x0! + 6 * n.v!, 2, (n.x! - n.x0!) / n.v!],
  'velocity-4-chain': (n) => {
    const gap = n.d! - (n.v1! + n.v2!) * n.t!
    return [n.v1! * n.t!, n.d! - n.v2! * n.t!, gap, gap / n.v2!, n.t! + gap / n.v2!]
  },
  'velocity-5-chain': (n) => [n.v0! + n.a! * n.t!, (n.v! - n.v0!) / n.a! - n.t!],
  'velocity-6-chain': (n) => [n.v! / n.t1!, n.v! * n.t2!, n.v! * (n.t1! / 2 + n.t2!)],
  'velocity-7-chain-easy': (n) => [n.a! * n.t!, n.a! * n.t! * n.t2!],
  'velocity-7-chain': (n) => [n.v! - n.b! * n.t!, n.v! * n.t! - (n.b! * n.t! ** 2) / 2, n.v! / n.b!, n.v! ** 2 / (2 * n.b!)],
  'fall-1-chain': (n) => [10 * n.t!, 0, n.h! - 5 * (n.t! + 1) ** 2],
  'fall-2-chain': (n) => {
    const top = n.h! + n.v! ** 2 / 20
    return [n.v! / 10, top, Math.sqrt(top / 5), Math.sqrt(20 * top)]
  },
  'fall-2-chain-hard': (n) => {
    const hit = Math.sqrt(n.v! ** 2 + 20 * n.h!)
    return [n.h! + n.v! - 5, n.h! + 2 * n.v! - 20, 1, (n.v! + hit) / 10, hit]
  },
  'fall-3-chain': (n) => [Math.sqrt(n.h! / 5), n.v! * Math.sqrt(n.h! / 5), 1, 2],
  'newton-1-chain': (n) => [Math.hypot(n.a!, n.b!), n.a! - n.c!, Math.hypot(n.a! - n.c!, n.b!)],
  'newton-2-chain': (n) => [10 * n.m!, 10 * n.m! - n.F! / 2, 1, 10 * n.m! - n.G! / 2],
  'newton-3-chain': (n) => [n.k! * n.m! * 10, 0, n.v! / (10 * n.k!), n.v! ** 2 / (20 * n.k!)],
  'newton-4-chain': (n) => {
    const net = n.F! - n.B!
    const v = (net / n.m!) * n.t!
    return [net, net / n.m!, v, 0.5, (v * n.m!) / n.B!, (v ** 2 * n.m!) / (2 * n.B!)]
  },
  'newton-5-chain': (n) => [n.m! * (10 + n.a!), 2, n.m! * (10 - n.b!), (n.a! * n.t!) / n.b!],
  'newton-6-chain': (n) => {
    const a = n.F! / (n.m1! + n.m2!)
    return [a, n.m1! * a, 1, 3 * a]
  },
  'newton-10-chain': (n) => {
    const kinetic = (n.s! - 0.1) * n.m! * 10
    return [n.s! * n.m! * 10, n.F!, kinetic, (n.P! - kinetic) / n.m!]
  },
  'newton-11-chain': (n) => {
    const [top, board] = [10 * n.k!, (n.P! - 10 * n.k! * n.m1!) / n.m2!]
    return [(n.m1! + n.m2!) * (n.k! + 0.1) * 10, n.F! / (n.m1! + n.m2!), top, board, (board - top) / 2]
  },
  'newton-13-chain': (n) => {
    const a = (10 * n.m2! - 10 * n.k! * n.m1!) / (n.m1! + n.m2!)
    const v = a * n.t!
    return [a, n.m2! * (10 - a), v, v / (10 * n.k!), v ** 2 / (20 * n.k!)]
  },
  'newton-7-chain': (n) => {
    const a = (10 * Math.abs(n.m1! - n.m2!)) / (n.m1! + n.m2!)
    const v = Math.sqrt(2 * a * n.h!)
    return [a, Math.min(n.m1!, n.m2!) * (10 + a), v, 2 * n.h! - n.h! + v ** 2 / 20]
  },
}

describe('שאלות מתגלגלות בתרגול', () => {
  it.each(Object.keys(formulas))('%s: כמו פתרון ישיר בנוסחה', (id) => {
    const { parts } = practiceMission(id).sections!
    for (const seed of SEEDS) {
      const n = sectionQuestion(practiceMission(id), 0, seed).numbers
      const expected = formulas[id]!(n)
      expect(parts).toHaveLength(expected.length)
      parts.forEach((p, i) => expect(p.answer(n), `${p.id} ${JSON.stringify(n)}`).toBeCloseTo(expected[i]!, 6))
    }
  })
  it('newton-12-chain: תשובה ידועה', () => {
    // m = 8, F = 48 במעלה מדרון של 30°: רכיב הכובד 40, תאוצה −1, ואחרי 3 s המהירות −3. בלי הכוח התאוצה 5, ועוצר אחרי 0.6 s
    const { parts } = practiceMission('newton-12-chain').sections!
    expect(parts.map((p) => p.answer({ m: 8, p: 1, t: 3 }))).toEqual([40, -1, -3, 5, 0.6].map((x) => expect.closeTo(x, 9)))
  })
  it('לכל שאלה של התרגול יש פתרון להשוואה', () => {
    expect(extras.map((e) => e.mission).filter((m) => m.chain).map((m) => m.templateId).sort()).toEqual([...Object.keys(formulas), 'newton-12-chain'].sort())
  })
})

describe('כל השאלות המתגלגלות', () => {
  it.each(all.map((m) => [m.templateId, m] as const))('%s', (id, mission) => {
    const { parts } = mission.sections!
    const levels = parts.map((p) => p.weight)
    const [low, high] = BANDS[sectionQuestion(mission, 0, 1).difficulty]
    // הרמה עולה מדרגה אחת, ולא יורדת
    expect(levels[0]).toBe(low)
    expect(levels.at(-1)).toBe(high)
    expect(levels).toEqual([...levels].sort())
    // עד עשר תשובות לשאלה: כך כתוב בכללי השמירה
    expect(parts.length).toBeLessThanOrEqual(10)

    for (const seed of SEEDS) {
      expect(sectionsIntro(mission, seed)).not.toMatch(/undefined|NaN/)
      parts.forEach((p, i) => {
        const q = sectionQuestion(mission, i, seed)
        const where = `${p.id}, זרע ${seed}`
        expect(checkAnswer(q, q.answer), where).toEqual({ correct: true })
        expect(checkAnswer(q, q.answer * 1.3 + 7.77).correct, where).toBe(false)
        expect(Math.abs(q.answer * 10 - Math.round(q.answer * 10)), where).toBeLessThan(1e-6)
        if (!q.choices) return
        expect(q.choices.filter((c) => c.value === q.answer), where).toHaveLength(1)
        expect(new Set(q.choices.map((c) => c.label)).size, where).toBe(q.choices.length)
        for (const c of q.choices) expect(checkAnswer(q, c.value).correct, where).toBe(c.value === q.answer)
      })
    }
    expect(id).toBeTruthy()
  })

  it('בפתרון אין תוצאה של חישוב שלא משמשת בהמשך', () => {
    const last = (math: string) => math.split('= ').at(-1)!.split(' ')[0]!
    for (const mission of all)
      mission.sections!.parts.forEach((p, i) => {
        const lines = sectionQuestion(mission, i, 1).solution
        lines.slice(0, -1).forEach((l, at) => {
          // משך של קטע נכתב רק כשמשתמשים בו
          if (l.text.startsWith('משך הקטע')) expect(lines.slice(at + 1).some((later) => later.math!.includes(last(l.math!))), `${mission.templateId} ${p.id}`).toBe(true)
        })
      })
  })

  it('פתרון של כל סעיף מסתיים בתוצאה שלו', () => {
    for (const mission of all)
      mission.sections!.parts.forEach((p, i) => {
        const q = sectionQuestion(mission, i, 1)
        if (p.id.endsWith(':words')) expect(q.solution.at(-1)!.text).toContain(q.choices!.find((c) => c.value === q.answer)!.label)
        else expect(q.solution.at(-1)!.math, `${mission.templateId} ${p.id}`).toContain(formatNumber(q.answer))
      })
  })

  it('תשובה שגויה מקבלת הסבר כשהטעות מוכרת', () => {
    const q = sectionQuestion(practiceMission('velocity-7-chain'), 0, 1)
    const wrong = q.choices!.filter((c) => c.value !== q.answer).map((c) => checkAnswer(q, c.value))
    expect(wrong.some((v) => !v.correct && v.explain)).toBe(true)
  })

  it('האות של הסעיף, גם כשיש בו כמה תשובות', () => {
    const id = 'velocity-7-bridge'
    expect(stages.find((m) => m.templateId === id)!.sections!.parts.map((_, i) => partLetter(id, i, true))).toEqual(['א (1)', 'א (2)', 'ב', 'ג (1)', 'ג (2)', 'ג (3)'])
    expect(partLetter(id, 4)).toBe('ג')
    expect(partLetter('velocity-1-path', 1, true)).toBe('ב')
  })

  it('כל התשובות נותנות שלושה תפוחים, וחצי שאלה פחות', () => {
    for (const mission of stages) {
      const { parts } = mission.sections!
      const { difficulty } = sectionQuestion(mission, 0)
      expect(sectionStars(difficulty, sectionShare(mission, parts.map(() => 1)))).toBe(3)
      expect(sectionStars(difficulty, sectionShare(mission, parts.map(() => 0.5)))).toBeLessThan(3)
    }
  })
})
