import { expect, it } from 'vitest'
import type { Role } from '../src/shared/types'
import { viewOf } from '../src/shared/view'

const head: Role = { role: 'head' }
const teacher: Role = { role: 'class', classIds: ['a'] }

it('מנהל האתר בוחר בין שלושת התפקידים', () => {
  for (const view of ['site', 'teacher', 'student'] as const) expect(viewOf(head, view)).toBe(view)
})
it('אצל כל השאר התפקיד האמיתי קובע, גם אם בחירה שמורה במכשיר', () => {
  for (const view of ['site', 'teacher', 'student'] as const) {
    expect(viewOf(teacher, view)).toBe('teacher')
    expect(viewOf(null, view)).toBe('student')
  }
})
