import { beforeAll, describe, expect, it, vi } from 'vitest'

let direction: typeof import('../src/shared/slide').direction
beforeAll(async () => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
  ;({ direction } = await import('../src/shared/slide'))
})

describe('כיוון ההחלקה בין מסכים', () => {
  it('בסרגל התחתון מחליקים לצד של הכפתור, גם כשחוזרים', () => {
    expect(direction('#/', '#/class', false)).toBe('forward')
    expect(direction('#/me', '#/practice', false)).toBe('back')
    expect(direction('', '#/class', true)).toBe('forward')
  })
  it('מהמשבצות נכנסים קדימה לסיפור או לתרגול, והכפתור בסרגל מחזיר אחורה', () => {
    expect(direction('#/', '#/story', false)).toBe('forward')
    expect(direction('#/', '#/practice', false)).toBe('forward')
    expect(direction('#/practice', '#/', false)).toBe('back')
  })
  it('אזור המשחקים נפתח ממסך הבית, לצד הסיפור והתרגול', () => {
    expect(direction('#/', '#/games', false)).toBe('forward')
    expect(direction('#/games', '#/', false)).toBe('back')
    expect(direction('#/games', '#/games/pairs', false)).toBe('forward')
    expect(direction('#/games/pairs', '#/games', false)).toBe('back')
  })
  it('מאזור הכיתה נכנסים קדימה להודעות, ומשם חוזרים אחורה', () => {
    expect(direction('#/class', '#/messages', false)).toBe('forward')
    expect(direction('#/class', '#/class/ranking', false)).toBe('forward')
    expect(direction('#/class', '#/admin', false)).toBe('forward')
    expect(direction('#/admin', '#/class', false)).toBe('back')
    expect(direction('#/messages', '#/class', false)).toBe('back')
    expect(direction('#/', '#/messages', false)).toBe('forward')
    expect(direction('#/messages/chat/a', '#/messages', false)).toBe('back')
  })
  it('אצל מנהל האתר: מהסטטיסטיקות לפניות ולהגדרות קדימה, וכיתה נפתחת קדימה', () => {
    expect(direction('#/', '#/inbox', false)).toBe('forward')
    expect(direction('#/inbox', '#/me/settings', false)).toBe('forward')
    expect(direction('#/inbox/dana', '#/inbox', false)).toBe('back')
    expect(direction('#/', '#/classes/a', false)).toBe('forward')
    expect(direction('#/classes/a', '#/', false)).toBe('back')
  })
  it('כניסה לשלב היא קדימה, וקישור חזרה לסיפור הוא אחורה', () => {
    expect(direction('#/story', '#/story/velocity-1', false)).toBe('forward')
    expect(direction('#/story/velocity-1', '#/story', false)).toBe('back')
  })
  it('עולם בונוס נמצא בין המפה לבין השלבים שבו', () => {
    expect(direction('#/story', '#/story/world/1', false)).toBe('forward')
    expect(direction('#/story/world/1', '#/story', true)).toBe('back')
    expect(direction('#/story/world/1', '#/story/math-1-ramp', false)).toBe('forward')
    expect(direction('#/story/math-1-ramp', '#/story/world/1', true)).toBe('back')
  })
  it('בין עמודים באותה רמה קובע כפתור ״אחורה״', () => {
    expect(direction('#/me/skins', '#/me/stats', false)).toBe('forward')
    expect(direction('#/me/stats', '#/me/skins', true)).toBe('back')
    expect(direction('#/try', '#/', true)).toBe('back')
  })
})
