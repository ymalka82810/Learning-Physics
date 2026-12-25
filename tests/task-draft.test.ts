import { describe, expect, it, vi } from 'vitest'

vi.mock('../src/shared/firebase', () => ({ auth: { currentUser: null } }))
const { dueOf, emptyDraft, opensOf, orderProblem, timesProblem } = await import('../src/tasks/draft')

describe('זמנים של מטלה או מבחן', () => {
  const now = new Date('2026-05-10T12:00').getTime()
  const draft = (change = {}) => ({ ...emptyDraft(false), ...change })
  it('בלי ימים: נפתח מיד ונשאר פתוח', () => {
    expect([opensOf(draft()), dueOf(draft()), timesProblem(draft(), now)]).toEqual([null, null, null])
  })
  it('סיום בעבר, או פתיחה אחרי הסיום', () => {
    expect(timesProblem(draft({ day: '2026-05-10', time: '11:00' }), now)).toContain('כבר עבר')
    expect(timesProblem(draft({ day: '2026-05-11', opensDay: '2026-05-12' }), now)).toContain('לפני מועד הסיום')
    expect(timesProblem(draft({ day: '2026-05-12', opensDay: '2026-05-11' }), now)).toBeNull()
  })
  it('שנה שהוקלדה עם ספרה מיותרת', () => {
    expect(timesProblem(draft({ day: '20266-05-12' }), now)).toContain('לא תקין')
    expect(timesProblem(draft({ opensDay: '20266-05-12' }), now)).toContain('לא תקין')
  })
  it('במבחן הרמזים והנוסחאות כבויים עד שמדליקים', () => {
    expect(emptyDraft(true)).toMatchObject({ noHints: true, noFormulas: true })
    expect(emptyDraft(false).noHints).toBeUndefined()
  })
})

it('גם אחרי השליחה מועד הסיום לא יכול להיות לפני הפתיחה', () => {
  const [early, late] = [new Date('2026-05-11T20:00'), new Date('2026-05-12T20:00')]
  expect(orderProblem(late, early)).toContain('לפני מועד הסיום')
  expect(orderProblem(null, new Date('20266-05-12T20:00'))).toContain('לא תקין')
  expect([orderProblem(early, late), orderProblem(null, late), orderProblem(early, null)]).toEqual([null, null, null])
})
