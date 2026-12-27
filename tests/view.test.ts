import { expect, it } from 'vitest'
import { viewOf } from '../src/shared/view'

it('מנהל האתר: ניהול, החשבון שלו, או בדיקה בכיתה לדוגמה', () => {
  expect(viewOf(true, false, 'site')).toEqual({ view: 'site', demo: false })
  expect(viewOf(true, false, 'own')).toEqual({ view: 'student', demo: false })
  expect(viewOf(true, true, 'own')).toEqual({ view: 'teacher', demo: false })
  expect(viewOf(true, true, 'teacher')).toEqual({ view: 'teacher', demo: true })
  expect(viewOf(true, true, 'student')).toEqual({ view: 'student', demo: true })
})
it('אצל כל השאר התפקיד האמיתי קובע, גם אם בחירה שמורה במכשיר', () => {
  for (const choice of ['site', 'own', 'teacher', 'student'] as const) {
    expect(viewOf(false, true, choice)).toEqual({ view: 'teacher', demo: false })
    expect(viewOf(false, false, choice)).toEqual({ view: 'student', demo: false })
  }
})
