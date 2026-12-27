import { expect, it } from 'vitest'
import { PUPILS, studyDay } from '../src/demo/plan'
import { missions } from '../src/story/story'
import type { SubtopicProgress } from '../src/shared/types'

/** כמה שלבים נפתרו אחרי כמה ימים */
function after(days: number, pupil = PUPILS[0]!) {
  let progress: Record<string, SubtopicProgress> = {}
  for (let i = 1; i <= days; i++) progress = studyDay(pupil, `2027-01-${String(i).padStart(2, '0')}`, progress).progress
  return progress
}
const solved = (p: Record<string, SubtopicProgress>) => Object.values(p).reduce((sum, s) => sum + Object.keys(s.stages ?? {}).length, 0)

it('מתקדמים בקצב של אדם, ולפי סדר הסיפור', () => {
  const two = after(14)
  expect(solved(two)).toBeGreaterThan(10)
  expect(solved(two)).toBeLessThanOrEqual(14 * PUPILS[0]!.pace)
  const main = missions.filter((m) => !m.bonus)
  const done = main.map((m) => !!two[m.subtopicId]?.stages?.[m.templateId])
  expect(done.lastIndexOf(true)).toBe(solved(two) - 1)
})
it('חרוצים מתקדמים יותר, ואותו יום תמיד נראה אותו דבר', () => {
  expect(solved(after(20))).toBeGreaterThan(solved(after(20, PUPILS.at(-1)!)))
  expect(after(5)).toEqual(after(5))
})
