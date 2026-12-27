import { describe, expect, it } from 'vitest'
import { history } from '../src/practice/past'
import { missions, sectionQuestion } from '../src/story/story'
import { extras } from '../content/extra'

const all = [...new Map([...missions, ...extras.map((e) => e.mission)].filter((m) => m.sections).map((m) => [m.templateId, m])).values()]

describe('מה היה עד עכשיו', () => {
  it('בין הענפים: בסעיף ג רואים את הזמנים ואת התוצאות של שני הסעיפים שלפניו', () => {
    const gust = all.find((m) => m.templateId === 'velocity-5-gust')!
    const { numbers } = sectionQuestion(gust, 0)
    const past = history(gust, 2)
    expect(past.map((s) => s.letter)).toEqual(['א', 'ב'])
    expect(past[0]!.lines.join(' ')).toContain(`${numbers.t1} s`)
    expect(past[1]!.lines.join(' ')).toContain(`${numbers.t2} s`)
    expect(past.map((s) => s.results.length)).toEqual([1, 1])
  })

  it('בכל שאלה עם סעיפים, כל תשובה קודמת מופיעה, עם מה שקרה בסעיף שלה', () => {
    for (const mission of all) {
      const { parts } = mission.sections!
      parts.forEach((part, i) => {
        const sectionOf = (k: number) => (mission.chain ? parts[k]!.section! : k)
        const past = history(mission, i)
        const earlier = parts.map((_, k) => k).filter((k) => sectionOf(k) < sectionOf(i))
        expect(past.flatMap((s) => s.results.map((r) => r.at)), `${mission.templateId} ${part.id}`).toEqual(earlier)
      })
    }
  })
})
