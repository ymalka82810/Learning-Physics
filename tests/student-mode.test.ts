import { expect, it } from 'vitest'
import { OWNER_UID } from '../src/shared/owner'
import { shownRole } from '../src/shared/studentMode'
import type { Role } from '../src/shared/types'

const head: Role = { role: 'head' }
const teacher: Role = { role: 'class', classIds: ['a'] }

it('מצב תלמיד מסתיר את התפקיד רק אצל מנהל האתר', () => {
  expect(shownRole(OWNER_UID, head, true)).toBeNull()
  expect(shownRole(OWNER_UID, head, false)).toBe(head)
  expect(shownRole('other', head, true)).toBe(head)
  expect(shownRole('other', teacher, true)).toBe(teacher)
  expect(shownRole('other', null, false)).toBeNull()
})
