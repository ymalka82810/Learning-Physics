import { describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { allUnderstanding, understandingOf } from '../src/understanding/subtopic'
import { conceptsAt, conceptsBefore } from '../src/understanding/by-level'
import { levelsOf, openLevels } from '../src/practice/open-levels'
import { afterRound, isHalf } from '../src/practice/round'

describe('סבב', () => {
  it('ניסיון שני או רמז שווים חצי', () => {
    expect(isHalf({ wrong: [], hint: false })).toBe(false)
    expect(isHalf({ wrong: [7], hint: false })).toBe(true)
    expect(isHalf({ wrong: [], hint: true })).toBe(true)
  })
  const all = ['easy', 'medium', 'hard', 'challenge'] as const
  it('מי שהרמה הבאה נפתחה לו עולה אליה, ובסוף הרמות עובר לנושא הבא', () => {
    expect(afterRound('velocity-1', 'easy', 3, all)?.path).toBe('practice/velocity-1/medium')
    expect(afterRound('velocity-1', 'easy', 2, ['easy'])).toBeNull()
    expect(afterRound('velocity-1', 'hard', 3, all)?.path).toBe('practice/velocity-2/learn')
    expect(afterRound('velocity-1', 'hard', 2, all)).toBeNull()
    expect(afterRound('velocity-7', 'challenge', 3, all)?.path).toBe('practice/fall-1/learn')
  })
  it('מי שהתקשה חוזר להסבר', () => {
    expect(afterRound('velocity-1', 'easy', 1, all)?.path).toBe('practice/velocity-1/learn')
  })
  it('אחרי הנושא האחרון אין לאן להתקדם', () => {
    expect(afterRound('newton-15', 'challenge', 3, all)).toBeNull()
  })
})

describe('רמות שנפתחות', () => {
  const levels = ['easy', 'medium', 'hard'] as const
  const solved = (wins: object, hintedWins: object = {}) => ({ answered: 0, correct: 0, recent: '', wins, hintedWins })
  it('בהתחלה רק הראשונה', () => {
    expect(openLevels(levels, undefined)).toEqual(['easy'])
    expect(openLevels(levels, solved({ easy: 2 }))).toEqual(['easy'])
  })
  it('אחרי שלוש הצלחות נפתחת הבאה, גם אם חלקן בעזרה', () => {
    expect(openLevels(levels, solved({ easy: 2 }, { easy: 1 }))).toEqual(['easy', 'medium'])
    expect(openLevels(levels, solved({ easy: 3, medium: 3 }))).toEqual(['easy', 'medium', 'hard'])
  })
  it('מי שכבר הצליח ברמה גבוהה לא ננעל ממנה', () => {
    expect(openLevels(levels, solved({ hard: 1 }))).toEqual(['easy', 'medium', 'hard'])
  })
})

describe('שאלות הבנה בתוך רמות התרגול', () => {
  const subtopics = topics.flatMap((t) => t.subtopics)
  it('כל שאלה שייכת לרמה אחת, ומופיעה פעם אחת בסבב שלה', () => {
    const shown = subtopics.flatMap((s) =>
      levelsOf(s).flatMap((level) => {
        const own = conceptsAt(understandingOf(s.id), levelsOf(s), level)
        return [0, 1, 2].flatMap((at) => conceptsBefore(own, at, 3))
      }),
    )
    expect(shown.map((i) => i.id).sort()).toEqual(allUnderstanding.map((i) => i.id).sort())
  })
})
