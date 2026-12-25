import { describe, expect, it } from 'vitest'
import { shotFor } from '../content/clips'
import { extras } from '../content/extra'
import { pushed, type Line } from '../src/engine/film/shots'
import { missions, sectionQuestion } from '../src/story/story'

const all = [...missions, ...extras.map((e) => e.mission)].filter((m) => m.chain && m.sections)
const find = (templateId: string, id: string) => {
  const mission = all.find((m) => m.templateId === templateId)!
  return sectionQuestion(mission, mission.sections!.parts.findIndex((p) => p.id === id), 1)
}

describe('סרטון של שאלה מתגלגלת', () => {
  it('עם התשובה הנכונה, הסוף של הסרטון מתאים לה', () => {
    let checked = 0
    for (const mission of all)
      mission.sections!.parts.forEach((part, i) => {
        const q = sectionQuestion(mission, i, 1)
        const shot = shotFor(q)?.(q.answer)
        const at = `${mission.templateId}/${part.id}`
        if (shot?.kind !== 'line' || shot.others || shot.route) return
        if (shot.flag !== undefined) expect(shot.x(shot.T), at).toBeCloseTo(shot.flag, 1)
        else if (shot.goal !== undefined) expect(shot.x(shot.T), at).toBeCloseTo(shot.goal, 1)
        else return
        checked++
      })
    expect(checked).toBeGreaterThan(10)
  })

  it('פגישה של שני כלי רכב: בזמן הנכון הם באותו מקום, ובזמן אחר לא', () => {
    const q = find('velocity-4-escort', '0:dt')
    const gap = (answer: number) => {
      const shot = shotFor(q)!(answer) as Line
      return Math.abs(shot.x(shot.T) - shot.others![0]!.x(shot.T))
    }
    expect(gap(q.answer)).toBeCloseTo(0, 5)
    expect(gap(q.answer * 1.5)).toBeGreaterThan(50)
  })

  it('כוח: עם החיכוך הנכון התאוצה היא זו שחושבה, ועם אחר היא משתנה', () => {
    const q = find('newton-8-ice-road', '0:f')
    const along = (answer: number) => {
      const shot = shotFor(q)!(answer)
      return shot.kind === 'push' ? pushed(shot).along : NaN
    }
    // 10 kg, כוח 80 N וחיכוך 30 N
    expect(along(30)).toBeCloseTo(5, 5)
    expect(along(60)).toBeCloseTo(2, 5)
    const shot = shotFor(q)!(30)
    // החיכוך נגד הכוח המושך
    expect(shot.kind === 'push' && shot.forces.find((f) => f.mine)?.to).toBe('left')
  })
})
