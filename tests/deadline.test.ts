import { expect, it } from 'vitest'
import { onDue } from '../src/tasks/deadline'

it('מועד בתוך משפט: ״היום״ בלי ״ב־״ לפניו', () => {
  const now = new Date('2026-12-25T08:00')
  expect(onDue(new Date('2026-12-25T20:00'), now)).toMatch(/^היום, 20:00$/)
  expect(onDue(new Date('2026-12-30T20:00'), now)).toMatch(/^ב־30\.12, 20:00$/)
})
