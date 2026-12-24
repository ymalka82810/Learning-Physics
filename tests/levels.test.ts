import { beforeAll, describe, expect, it, vi } from 'vitest'
import { stageLevels } from '../content/story-levels'
import { missions, missionTemplate, sectionQuestion } from '../src/story/story'

const BANDS = { easy: [1, 2], medium: [2, 3], hard: [3, 4], challenge: [3, 4] } as const

describe('רמה בתוך שאלה', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it('לכל שלב יש חלוקה, ואין חלוקה בלי שלב', () => {
    expect(Object.keys(stageLevels).sort()).toEqual(missions.filter((m) => !m.chain).map((m) => m.templateId).sort())
  })

  it.each(missions.map((m) => [m.templateId, m] as const))('%s: עולה מדרגה אחת בלבד, לפי רמת השאלה', (_, mission) => {
    const levels = mission.sections!.parts.map((p) => p.weight)
    const [low, high] = BANDS[missionTemplate(mission).difficulty]
    expect(levels).toEqual([...levels].sort((a, b) => a - b))
    expect([levels[0], levels.at(-1)]).toEqual([low, high])
    expect(levels.every((l) => l === low || l === high)).toBe(true)
  })

  it('אין בפתרון צעד שהתוצאה שלו לא משמשת בהמשך', () => {
    // בחיכוך סטטי משווים לגבול כדי לדעת אם הגוף זז, ולכן הגבול נדרש גם כשהוא לא בחשבון
    const checks: string[] = ['newton-10-below 1', 'newton-10-start 1']
    const numbers = (text: string): string[] => text.replace(/,(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) ?? []
    // לשאלות המתגלגלות יש בדיקה משלהן ב־chained.test
    const leftover = missions.filter((m) => !m.chain).flatMap((mission) =>
      mission.sections!.parts.flatMap((_, i) => {
        const math = sectionQuestion(mission, i).solution.map((s) => s.math ?? '')
        const unused = math.slice(0, -1).some((line, at) => {
          const [result] = numbers(line.split('=').at(-1)!)
          return !math.slice(at + 1).some((later) => numbers(later.split('=').length > 2 ? later.split('=').slice(0, -1).join('=') : later).includes(result!))
        })
        const where = `${mission.templateId} ${i + 1}`
        return unused && !checks.includes(where) ? [where] : []
      }),
    )
    expect(leftover).toEqual([])
  })

  it('תשובות ידועות של הסעיפים שנוספו, במספרים של המפה', () => {
    const last = (id: string) => sectionQuestion(missions.find((m) => m.templateId === id)!, 1).answer
    expect(
      ['units-1-trip', 'velocity-1-corner', 'velocity-3-return', 'velocity-5-two-stages', 'velocity-6-station', 'velocity-7-reaction', 'fall-2-later', 'newton-9-rough'].map(last),
    ).toEqual([7.2, 12, 48, 73.5, 13, 42.5, 50, 18])
    const more = (id: string) => sectionQuestion(missions.find((m) => m.templateId === id)!, 1).answer
    expect(['velocity-2-two-parts', 'newton-1-corner'].map(more)).toEqual([600, 60])
  })
})
