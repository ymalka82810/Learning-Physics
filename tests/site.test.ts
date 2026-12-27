import { expect, it } from 'vitest'
import type { Role } from '../src/shared/types'
import { siteStats, summarise, type Member } from '../src/site/stats'

const DAY = 86_400_000
const now = 100 * DAY
const ago = (days: number) => ({ toMillis: () => now - days * DAY }) as never
const member = (more: Partial<Member> = {}): Member => ({ progress: {}, lastActive: ago(1), ...more })
const done = (answered: number, correct: number) => ({ answered, correct, recent: '' })

it('מספרי כיתה: סכומים בלבד', () => {
  const students = [member({ progress: { x: done(10, 8), y: done(2, 1) } }), member({ lastActive: ago(8) }), member({ lastActive: null })]
  expect(summarise(students, now)).toEqual({ students: 3, active: 2, answered: 12, correct: 9 })
})
it('בכיתה של פחות משלושה אין אחוזי הצלחה', () => {
  expect(summarise([member({ progress: { x: done(4, 4) } }), member()], now)).toEqual({ students: 2, active: 2, answered: 0, correct: 0 })
})
it('סיכום האתר', () => {
  const classes = ['a', 'b'].map((id) => ({ id, name: id, createdAt: 0 }))
  const roles = new Map<string, Role>([
    ['t', { role: 'class', classIds: ['a'] }],
    // מינוי לכיתה שכבר נמחקה לא הופך אותו למורה
    ['former', { role: 'class', classIds: ['gone'] }],
  ])
  const stats = siteStats(classes, new Map([['a', { students: 4, active: 3, answered: 16, correct: 13 }]]), roles)
  expect(stats.all).toEqual({ students: 4, active: 3, answered: 16, correct: 13 })
  expect(stats.teachers).toBe(1)
  expect(stats.classes.map((c) => [c.hasTeacher, c.summary?.students ?? null])).toEqual([[true, 4], [false, null]])
})
