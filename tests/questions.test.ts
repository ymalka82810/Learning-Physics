import { describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { buildQuestion, checkAnswer, formatNumber, nextQuestion, parseAnswer } from '../src/questions/engine'

const templates = topics.flatMap((t) => t.subtopics).flatMap((s) => s.templates)

describe('כל התבניות', () => {
  it('לכל תבנית ולכל תת נושא מזהה ייחודי', () => {
    const ids = [...templates.map((t) => t.id), ...topics.flatMap((t) => t.subtopics.map((s) => s.id))]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(templates.map((t) => [t.id, t] as const))('%s: 500 גרסאות תקינות', (_id, source) => {
    for (let seed = 0; seed < 500; seed++) {
      const q = buildQuestion(source, seed)
      expect(q.answer).toBeGreaterThan(0)
      // תשובה נוחה: לכל היותר ספרה אחת אחרי הנקודה
      expect(Math.abs(q.answer * 10 - Math.round(q.answer * 10))).toBeLessThan(1e-6)
      expect(checkAnswer(q, q.answer).correct).toBe(true)
      const allText = [q.text, q.hint, ...q.solution.flatMap((s) => [s.text, s.math ?? ''])].join(' ')
      expect(allText).not.toMatch(/NaN|undefined|Infinity/)
      // השורה האחרונה בפתרון חייבת להגיע לאותה תשובה שהמנוע מצפה לה
      expect(q.solution.at(-1)?.math).toContain(`= ${formatNumber(q.answer)} `)
      for (const m of q.mistakes) expect(checkAnswer(q, m.value)).toEqual({ correct: false, explain: m.explain })
      // אותו זרע מחזיר אותה שאלה, וכך אפשר לשחזר דיווח של תלמיד
      expect(buildQuestion(source, seed).text).toBe(q.text)
    }
  })
})

describe('קריאת תשובות', () => {
  it.each([
    ['12', 12],
    [' 2.5 ', 2.5],
    ['2,5', 2.5],
    ['-3', -3],
    ['−3', -3],
    ['.5', 0.5],
  ])('%s', (raw, value) => expect(parseAnswer(raw)).toBe(value))
  it.each(['', 'abc', '1.2.3', '5 מטר', '-'])('לא מספר: "%s"', (raw) => expect(parseAnswer(raw)).toBeNull())
})

describe('שאלה הבאה', () => {
  const meeting = topics[0]!.subtopics[3]!
  it('מכבדת את רמת הקושי ולא חוזרת על אותה שאלה', () => {
    let previous = nextQuestion(meeting, 'easy')!
    for (let i = 0; i < 50; i++) {
      const q = nextQuestion(meeting, 'easy', previous)!
      expect(q.difficulty).toBe('easy')
      expect(q.text).not.toBe(previous.text)
      previous = q
    }
  })
  it('מחזירה כלום כשאין תבנית ברמה הזאת', () => {
    expect(nextQuestion(meeting, 'challenge')).toBeNull()
  })
})
