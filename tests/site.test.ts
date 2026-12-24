import { expect, it } from 'vitest'
import type { Role } from '../src/shared/types'
import { siteStats, type Member } from '../src/site/stats'

const DAY = 86_400_000
const now = 100 * DAY
const ago = (days: number) => ({ toMillis: () => now - days * DAY }) as never
const member = (uid: string, classId: string | null, more: Partial<Member> = {}): Member => ({ uid, name: uid, classId, progress: {}, lastActive: ago(1), createdAt: ago(30), ...more })
const done = (answered: number, correct: number) => ({ answered, correct, recent: '' })
const classes = ['a', 'b'].map((id) => ({ id, name: id, codes: [] }))

const stats = siteStats(
  classes,
  [
    member('dana', 'a', { progress: { x: done(10, 8), y: done(2, 1) } }),
    member('omer', 'a', { lastActive: ago(8), createdAt: ago(3) }),
    member('noa', 'b', { progress: { x: done(4, 4) } }),
    // מורה של a שרשום גם בכיתה שלו
    member('teacher', 'a', { progress: { x: done(50, 0) } }),
    // מורה של b שלומד אצל מורה אחר ב־a
    member('both', 'a'),
    // מינוי לכיתה שכבר נמחקה לא הופך אותו למורה
    member('former', null),
    member('new', null, { lastActive: null, createdAt: null }),
    member('owner', 'a', { progress: { x: done(99, 0) } }),
  ],
  new Map<string, Role>([
    ['owner', { role: 'head' }],
    ['teacher', { role: 'class', classIds: ['a'] }],
    ['both', { role: 'class', classIds: ['b'] }],
    ['former', { role: 'class', classIds: ['gone'] }],
  ]),
  [
    { classId: 'a', status: 'waiting' },
    { classId: 'a', status: 'rejected' },
  ],
  now,
)

it('כל כיתה: תלמידים בלי המורה שלה ובלי מנהל האתר, מורים ובקשות', () => {
  expect(stats.classes[0]).toEqual({ info: classes[0], students: 3, active: 2, answered: 12, correct: 9, teachers: ['teacher'], waiting: 1 })
  expect(stats.classes[1]).toMatchObject({ students: 1, active: 1, answered: 4, correct: 4, teachers: ['both'], waiting: 0 })
})
it('סיכום האתר', () => {
  expect(stats.all).toEqual({ students: 4, active: 3, answered: 16, correct: 13 })
  expect(stats).toMatchObject({ teachers: 2, outside: 2, joined: 2 })
})
it('אתר ריק', () => {
  expect(siteStats([], [], new Map(), [], now)).toEqual({ classes: [], all: { students: 0, active: 0, answered: 0, correct: 0 }, teachers: 0, outside: 0, joined: 0 })
})
