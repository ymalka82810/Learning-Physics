import { beforeAll, describe, expect, it, vi } from 'vitest'

let direction: typeof import('../src/shared/slide').direction
beforeAll(async () => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
  ;({ direction } = await import('../src/shared/slide'))
})

describe('כיוון ההחלקה בין מסכים', () => {
  it('בסרגל התחתון מחליקים לצד של הכפתור, גם כשחוזרים', () => {
    expect(direction('#/', '#/practice', false)).toBe('forward')
    expect(direction('#/me', '#/practice', false)).toBe('back')
    expect(direction('', '#/class', true)).toBe('forward')
  })
  it('כניסה לשלב היא קדימה, וקישור חזרה לסיפור הוא אחורה', () => {
    expect(direction('#/', '#/story/velocity-1', false)).toBe('forward')
    expect(direction('#/story/velocity-1', '#/', false)).toBe('back')
  })
  it('בין עמודים באותה רמה קובע כפתור ״אחורה״', () => {
    expect(direction('#/me/skins', '#/me/stats', false)).toBe('forward')
    expect(direction('#/me/stats', '#/me/skins', true)).toBe('back')
    expect(direction('#/try', '#/', true)).toBe('back')
  })
})
