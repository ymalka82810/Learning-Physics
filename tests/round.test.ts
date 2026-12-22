import { describe, expect, it } from 'vitest'
import { afterRound, isHalf, nextSubtopic } from '../src/practice/round'

describe('סבב', () => {
  it('ניסיון שני או רמז שווים חצי', () => {
    expect(isHalf({ wrong: [], hint: false })).toBe(false)
    expect(isHalf({ wrong: [7], hint: false })).toBe(true)
    expect(isHalf({ wrong: [], hint: true })).toBe(true)
  })
  it('מי שהצליח עולה רמה, ובסוף הרמות עובר לנושא הבא', () => {
    expect(afterRound('velocity-1', 'easy', 4)?.path).toBe('practice/velocity-1/medium')
    expect(afterRound('velocity-1', 'hard', 5)?.path).toBe('practice/velocity-2/learn')
    expect(afterRound('velocity-7', 'challenge', 5)?.path).toBe('practice/newton-1/learn')
  })
  it('מי שהתקשה חוזר להסבר, ובאמצע עושים עוד סבב', () => {
    expect(afterRound('velocity-1', 'easy', 2)?.path).toBe('practice/velocity-1/learn')
    expect(afterRound('velocity-1', 'easy', 3)).toBeNull()
  })
  it('אחרי הנושא האחרון אין לאן להתקדם', () => {
    expect(afterRound('newton-9', 'hard', 5)).toBeNull()
  })
})

describe('הנושא הבא', () => {
  it('הראשון שעוד לא התחילו, בלי הנושא שכבר מוצג', () => {
    const started = { answered: 1, correct: 0, recent: '0' }
    expect(nextSubtopic({}, 'velocity-1')?.id).toBe('velocity-2')
    expect(nextSubtopic({ 'velocity-1': started, 'velocity-2': started })?.id).toBe('velocity-3')
  })
})
