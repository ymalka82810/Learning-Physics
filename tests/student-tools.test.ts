import { Timestamp } from 'firebase/firestore'
import { describe, expect, it } from 'vitest'
import { findSubtopic, topics } from '../content/topics'
import { withG } from '../src/physics/dynamics'
import { byTopic, clock, drawExam, examQuestion, grade, pastExams, timeLeftMs, type Exam } from '../src/practice/exam'
import { formulaSheet } from '../src/practice/formula-sheet'
import type { AnswerDoc } from '../src/practice/history'
import { addResult, EMPTY } from '../src/practice/mastery'
import { nextStep, URGENT_MS } from '../src/practice/next-step'
import { mistakesIn, taskMistakes } from '../src/practice/review'
import { buildQuestion, showAnswer } from '../src/questions/engine'
import { missions, practiceMission, sectionQuestion } from '../src/story/story'
import { periodTotals, topicChanges, weeks } from '../src/study/improvement'
import type { Task } from '../src/tasks/tasks'

const NOW = new Date('2026-12-23T12:00').getTime()
const subtopics = topics.flatMap((t) => t.subtopics).filter((s) => s.templates.length > 0)
const [first, second] = [subtopics[0]!, subtopics[1]!]

const task = (id: string, due: number | null): Task => ({
  id,
  title: id,
  items: [{ kind: 'own', by: 'words', text: 'שאלה', seed: 1, options: ['נכון', 'לא', 'אולי', 'אין'] }],
  due: due === null ? null : Timestamp.fromMillis(due),
  createdAt: Timestamp.fromMillis(NOW - 1000),
})

describe('הדבר הבא שלך', () => {
  const base = { tasks: null, daily: undefined, progress: {}, plan: null, now: NOW }
  const done = { day: '2026-12-23', questions: [], results: [] }
  const weak = { [first.id]: { answered: 4, correct: 1, recent: '1000' } }

  it('מטלה דחופה לפני הכול, והקרובה ביותר ראשונה', () => {
    const tasks = { tasks: [task('later', NOW + URGENT_MS), task('soon', NOW + 3_600_000)], work: {} }
    expect(nextStep({ ...base, tasks, progress: weak }).href).toBe('#/tasks/soon')
  })
  it('אחריה החזרה היומית, ואז מטלה לא דחופה, נושא חלש והסיפור', () => {
    const tasks = { tasks: [task('later', NOW + URGENT_MS * 2)], work: {} }
    expect(nextStep({ ...base, tasks, progress: weak }).href).toBe('#/practice/daily')
    expect(nextStep({ ...base, tasks, progress: weak, daily: done }).href).toBe('#/tasks/later')
    expect(nextStep({ ...base, progress: weak, daily: done }).href).toBe(`#/practice/${first.id}`)
    expect(nextStep({ ...base, daily: done }).href).toBe(`#/story/${missions[0]!.templateId}`)
  })
  it('תלמיד חדש מתחיל בסיפור, ולא בחזרה', () => {
    expect(nextStep(base).href).toBe(`#/story/${missions[0]!.templateId}`)
  })
  it('מה שהמורה הסתיר או סגר לא מומלץ', () => {
    expect(nextStep({ ...base, plan: { story: false } }).href).toBe('#/practice')
    expect(nextStep({ ...base, progress: weak, plan: { daily: false } }).href).toBe(`#/practice/${first.id}`)
    expect(nextStep({ ...base, progress: weak, plan: { daily: false, story: false, on: true, opens: {} } }).href).toBe('#/practice')
  })
  it('מטלה שהוגשה או שנסגרה לא מומלצת', () => {
    const tasks = { tasks: [task('closed', NOW - 1), task('sent', NOW + 1000)], work: { sent: { results: [2], misses: [] } } }
    expect(nextStep({ ...base, tasks, daily: done }).href).toMatch(/^#\/story\//)
  })
})

describe('מבחן לדוגמה', () => {
  it('מתחלק בין הנושאים ולא חוזר על סוג שאלה כשיש אחר', () => {
    const drawn = drawExam([first.id, second.id], 6, 7)
    expect(drawn).toHaveLength(6)
    for (const s of [first, second]) {
      const own = drawn.filter((d) => d.subtopicId === s.id)
      expect(own).toHaveLength(3)
      expect(new Set(own.map((d) => d.templateId)).size).toBe(Math.min(3, s.templates.length))
      expect(own.every((d) => d.seed !== 0)).toBe(true)
    }
    expect(drawExam([], 5, 1)).toEqual([])
  })
  it('בודק את התשובות, ושאלה ריקה היא לא נכונה', () => {
    const questions = drawExam([first.id], 3, 3)
    const answers = questions.map((q, i) => (i === 0 ? String(examQuestion(q)!.answer) : ''))
    const exam: Exam = { id: 'e', startedAt: NOW, minutes: 1, questions, answers }
    expect(grade(exam).map((r) => r.correct)).toEqual([true, false, false])
    expect(grade(exam)[1]!.value).toBeNull()
    expect(timeLeftMs(exam, NOW + 15_000)).toBe(45_000)
    expect(timeLeftMs(exam, NOW + 90_000)).toBe(0)
    expect(clock(75_000)).toBe('1:15')
  })
  it('מי שמשנה את g בהגדרות באמצע המבחן נשאר עם אותן שאלות ואותן תשובות', () => {
    const falls = topics.flatMap((t) => t.subtopics).find((s) => s.id === 'fall-1')!
    const questions = drawExam([falls.id], 5, 3)
    const answers = questions.map((q) => String(withG(9.8, () => examQuestion(q)!.answer)))
    const exam: Exam = { id: 'e', startedAt: NOW, minutes: 1, g: 9.8, questions, answers }
    expect(withG(10, () => grade(exam)).every((r) => r.correct)).toBe(true)
    expect(questions.map((q) => examQuestion(q, 9.8)!.text)).toEqual(questions.map((q) => withG(9.8, () => examQuestion(q)!.text)))
  })
  it('הנושא החלש ראשון', () => {
    const scores = byTopic([
      { subtopicId: first.id, correct: true },
      { subtopicId: second.id, correct: false },
      { subtopicId: second.id, correct: true },
    ])
    expect(scores.map((s) => [s.subtopicId, s.right, s.total])).toEqual([
      [second.id, 1, 2],
      [first.id, 1, 1],
    ])
  })
  it('נספר בסטטיסטיקה ולא בנקודות התרגול', () => {
    const next = addResult(EMPTY, { correct: true, difficulty: 'easy', half: false, exam: true })
    expect(next).toMatchObject({ answered: 1, correct: 1, recent: '1' })
    expect(next.practice?.easy ?? 0).toBe(0)
  })
})

const doc = (over: Partial<AnswerDoc>): AnswerDoc => ({
  id: 'a',
  templateId: '',
  subtopicId: '',
  seed: 5,
  numbers: {},
  value: 1,
  expected: 1,
  correct: false,
  hintUsed: false,
  at: Timestamp.fromMillis(NOW),
  ...over,
})

describe('הטעויות שלי', () => {
  const mission = missions.find((m) => (m.sections?.parts.length ?? 0) >= 2)!
  const { subtopicId, templateId } = mission
  const source = findSubtopic(subtopicId)!.subtopic.templates.find((t) => t.id === templateId)!
  const whole = buildQuestion(source, 5)
  const count = mission.sections!.parts.length

  it('משאלה עם סעיפים מוצגים רק הסעיפים שלא נפתרו', () => {
    const parts = mission.sections!.parts.map((_, i) => ({ value: 3, expected: 1, correct: i !== 1, hint: false }))
    const found = mistakesIn(doc({ templateId, subtopicId, numbers: whole.numbers, correct: true, parts }))
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ part: 1, given: 3 })
    expect(found[0]!.question.answer).toBe(sectionQuestion(practiceMission(templateId), 1, 5).answer)
    // שאלה שמספר הסעיפים שלה השתנה מאז
    expect(mistakesIn(doc({ templateId, subtopicId, parts: [...parts, parts[0]!] }))).toEqual([])
    expect(count).toBe(parts.length)
  })
  it('גם טעויות בשאלות שיש רק בתרגול מופיעות', () => {
    for (const s of subtopics)
      for (const t of s.templates) {
        const { parts } = practiceMission(t.id).sections!
        const wrong = parts.map((_, i) => ({ value: null, expected: sectionQuestion(practiceMission(t.id), i, 5).answer, correct: false, hint: false }))
        expect(mistakesIn(doc({ templateId: t.id, subtopicId: s.id, parts: wrong })), t.id).toHaveLength(parts.length)
      }
  })
  it('שאלה שלמה משוחזרת עם המספרים שנשמרו, ותשובה נכונה לא מופיעה', () => {
    const base = { templateId, subtopicId, numbers: whole.numbers, expected: whole.answer }
    const [found] = mistakesIn(doc(base))
    expect(showAnswer(found!.question.answer)).toBe(showAnswer(whole.answer))
    expect(found!.part).toBeUndefined()
    expect(mistakesIn(doc({ ...base, correct: true }))).toEqual([])
  })
  it('תשובה ישנה מסוף שאלה עם סעיפים משוחזרת כסעיף האחרון', () => {
    const last = sectionQuestion(practiceMission(templateId), count - 1, 5)
    if (Math.abs(last.answer - whole.answer) < Math.abs(whole.answer) * 0.02) return
    const [found] = mistakesIn(doc({ templateId, subtopicId, numbers: whole.numbers, expected: last.answer }))
    expect(found!.part).toBe(count - 1)
  })
  it('ממטלה מופיעות רק שאלות שנגמרו בלי פתרון', () => {
    const t = task('t', null)
    expect(taskMistakes([t], {})).toEqual([])
    expect(taskMistakes([t], { t: { results: [1], misses: [] } })).toEqual([])
    // באמצע השאלה, אחרי טעות אחת
    expect(taskMistakes([t], { t: { results: [], misses: [{ question: 0, value: 1, at: NOW }] } })).toEqual([])
    const [found] = taskMistakes([t], { t: { results: [0], misses: [{ question: 0, value: 2, at: NOW }] } })
    expect(found).toMatchObject({ given: 2, title: 't' })
  })
})

describe('דף נוסחאות', () => {
  it('כל נוסחה של כל נושא מופיעה, ופעם אחת', () => {
    const sheet = formulaSheet().flatMap((t) => t.subtopics.flatMap((s) => s.formulas.map((f) => f.math)))
    expect(new Set(sheet).size).toBe(sheet.length)
    for (const s of subtopics) for (const f of s.lesson.formulas) expect(sheet).toContain(f.math)
  })
})

it('בדף הנוסחאות רק נושאים פתוחים', () => {
  expect(formulaSheet((id) => id === first.id).flatMap((t) => t.subtopics.map((s) => s.id))).toEqual([first.id])
  expect(formulaSheet(() => false)).toEqual([])
})

describe('השיפור שלי', () => {
  const days = {
    '2026-12-23': { 10: { answered: 4, correct: 3, minutes: 5 } },
    '2026-12-17': { 9: { answered: 2, correct: 1 } },
    '2026-12-16': { 9: { answered: 10, correct: 2 } },
  }
  it('שבעה ימים מול שבעה', () => {
    expect(periodTotals(days, '2026-12-23')).toMatchObject({ answered: 6, correct: 4, minutes: 5 })
    const [before, now] = weeks(days, '2026-12-23', 2)
    expect(before).toMatchObject({ from: '2026-12-10', end: '2026-12-16', answered: 10 })
    expect(now).toMatchObject({ from: '2026-12-17', answered: 6 })
  })
  it('משווים נושא רק כשיש מספיק תשובות בשני הצדדים', () => {
    const answers = [false, false, true].map((correct) => ({ subtopicId: 'x', correct, at: 1 }))
    const now = [true, true, true].map((correct) => ({ subtopicId: 'x', correct, at: 10 }))
    expect(topicChanges([...answers, ...now], 5)).toEqual([{ subtopicId: 'x', before: 33, now: 100 }])
    expect(topicChanges([...answers, ...now.slice(1)], 5)).toEqual([])
  })
  it('מבחנים קודמים מקובצים לפי מזהה', () => {
    const found = pastExams([doc({ exam: 'b', correct: true }), doc({ exam: 'b' }), doc({})])
    expect(found).toEqual([{ id: 'b', at: NOW, right: 1, total: 2 }])
  })
})
