import { Timestamp } from 'firebase/firestore'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { answerDetails } from '../src/admin/answerText'
import type { SavedAnswer } from '../src/admin/data'
import { stuckStudents, topicPictures, type Learner } from '../src/admin/overview'
import { missions, practiceMission, sectionQuestion } from '../src/story/story'
import { playable } from '../src/study/plan'
import { answersOpen, endsAt, examGrade, examState, isExamRight, type Exam, type Sheet } from '../src/tasks/exams'
import { finalGrade, gradeOf, scoreOf } from '../src/tasks/grade'
import { average, gradeColumns, gradeRows, gradeSheet, totals, totalTitles, type GradeColumn } from '../src/tasks/gradeTable'
import { questionOf, type Item, type Task } from '../src/tasks/tasks'
import { columnName, crc32, xlsx } from '../src/tasks/xlsx'

const HOUR = 3_600_000
const NOW = 1_800_000_000_000
const at = (ms: number) => Timestamp.fromMillis(ms)
const sum = (exercise: string, change = {}): Item => ({ kind: 'own', by: 'sum', text: '', seed: 1, sum: exercise, unit: '', wrong: null, ...change })
const words = (options: string[], change = {}): Item => ({ kind: 'own', by: 'words', text: 'איזה?', seed: 1, options, ...change })
const task = (items: Item[], due: number | null = null): Task => ({ id: 't', title: 'מטלה', items, due: due === null ? null : at(due), createdAt: at(NOW - 10 * HOUR) })

describe('ציון במטלה', () => {
  const two = task([sum('2+2'), sum('3+3')])
  it('חצי על שאלה אחרי עזרה, ואפס על מה שלא נענה', () => {
    expect(gradeOf(two, { results: [2, 2], misses: [] })).toBe(100)
    expect(gradeOf(two, { results: [2, 1], misses: [] })).toBe(75)
    expect(gradeOf(two, { results: [1], misses: [] })).toBe(25)
    expect(gradeOf(two, undefined)).toBe(0)
  })
  it('סופי רק כשסיימו או כשהזמן נגמר', () => {
    expect(finalGrade(two, { results: [2], misses: [] }, NOW)).toBeNull()
    // הגשה בלי תשובה על הכול היא הגשה
    expect(finalGrade(two, { results: [], misses: [], points: { 0: 1 }, rounds: [{ at: 1, grade: 50 }] }, NOW)).toBe(50)
    expect(finalGrade(two, { results: [2, 0], misses: [] }, NOW)).toBe(50)
    expect(finalGrade(task(two.items, NOW - 1), { results: [2], misses: [] }, NOW)).toBe(50)
  })
  it('אחרי תיקון, מי שענה את הנכון מקבל את השאלה', () => {
    const fixed = task([sum('2+3', { fixed: NOW })])
    expect(scoreOf(fixed, { results: [0], misses: [{ question: 0, value: 5, at: NOW - 1 }] }, 0)).toBe(1)
    expect(scoreOf(fixed, { results: [0], misses: [{ question: 0, value: 4, at: NOW - 1 }] }, 0)).toBe(0)
    // תיקון לא מוריד
    expect(scoreOf(fixed, { results: [2], misses: [] }, 0)).toBe(1)
    expect(scoreOf(task([sum('2+3')]), { results: [0], misses: [{ question: 0, value: 5, at: 1 }] }, 0)).toBe(0)
  })
  it('בתשובות במילים נבדק על מה לחצו, לפי הרשימה שהייתה אז', () => {
    const item = words(['ב', 'א', 'ג', 'ד'], { fixed: NOW, was: ['א', 'ב', 'ג', 'ד'] })
    expect(scoreOf(task([item]), { results: [0], misses: [{ question: 0, value: 1, at: NOW - 1 }] }, 0)).toBe(1)
    expect(scoreOf(task([item]), { results: [0], misses: [{ question: 0, value: 2, at: NOW - 1 }] }, 0)).toBe(0)
  })
})

describe('מבחן', () => {
  const exam: Exam = { id: 'e', title: 'מבחן', minutes: 30, count: 2, opens: at(NOW), due: at(NOW + 2 * HOUR), createdAt: at(NOW - HOUR) }
  const sheet = (change: Partial<Sheet> = {}): Sheet => ({ startedAt: at(NOW), answers: {}, ...change })
  it('מצב המבחן', () => {
    expect(examState(exam, undefined, NOW - 1)).toBe('waiting')
    expect(examState(exam, undefined, NOW)).toBe('open')
    expect(examState(exam, undefined, NOW + 2 * HOUR)).toBe('missed')
    expect(examState(exam, sheet(), NOW + HOUR / 4)).toBe('running')
    expect(examState(exam, sheet(), NOW + HOUR / 2)).toBe('done')
    expect(examState(exam, sheet({ submittedAt: at(NOW + 1) }), NOW + 2)).toBe('done')
  })
  it('מועד הנעילה קוטע גם זמן שעוד לא נגמר', () => {
    expect(endsAt(exam, sheet({ startedAt: at(NOW + 2 * HOUR - 60_000) }))).toBe(NOW + 2 * HOUR)
    expect(answersOpen(exam, NOW)).toBe(false)
    expect(answersOpen(exam, NOW + 2 * HOUR)).toBe(true)
    expect(answersOpen({ ...exam, due: null }, NOW)).toBe(true)
  })
  it('הציון מחושב מהתשובות עצמן', () => {
    const items = [sum('2+2'), sum('3+3')]
    expect(examGrade(items, sheet({ answers: { 0: 4, 1: 7 } }))).toBe(50)
    expect(examGrade(items, sheet())).toBe(0)
  })
  it('גם תשובה לפי g אחר מתקבלת, כי הבודק יכול להיות עם g אחר', () => {
    const item: Item = { kind: 'site', subtopicId: playable.find((s) => s.id.startsWith('fall'))!.id, templateId: playable.find((s) => s.id.startsWith('fall'))!.templates[0]!.id, seed: 3, american: false }
    const question = questionOf(item)!
    for (const o of question.otherG) expect(isExamRight([item], sheet({ answers: { 0: o.value } }), 0)).toBe(true)
  })
})

describe('טבלת הציונים', () => {
  const tasks = [task([sum('2+2')], NOW - HOUR)]
  const columns = gradeColumns(tasks, { a: { t: { results: [2], misses: [] } } }, [], NOW)
  const students = [
    { uid: 'a', name: 'א', email: 'a@x', createdAt: at(0) },
    { uid: 'b', name: 'ב', email: 'b@x', createdAt: at(0) },
    { uid: 'c', name: 'ג', email: 'c@x', createdAt: at(NOW) },
  ]
  const joint = { split: false, exams: null }
  it('מי שלא הגיש בזמן מקבל אפס, ומי שהגיע אחרי המועד לא', () => {
    expect(gradeRows(joint, columns, students).map((r) => r.totals)).toEqual([[100], [0], [null]])
    expect(average([100, null, 50])).toBe(75)
  })
  it('שורת כותרת ושורה לכל תלמיד', () => {
    const sheet = gradeSheet(joint, columns, gradeRows(joint, columns, students))
    expect(sheet[0]).toEqual(['שם', 'דואר', 'מטלה', 'ממוצע'])
    expect(sheet).toHaveLength(4)
  })
  it('ציון כולל: ביחד, משוקלל, או כל סוג לחוד', () => {
    const three = [false, false, true].map((exam, i): GradeColumn => ({ key: String(i), title: '', exam, grade: () => null }))
    const grades = [100, 81, 60]
    expect(totals(joint, three, grades)).toEqual([80])
    // 0.7 · 60 + 0.3 · 90.5 = 69.15
    expect(totals({ split: false, exams: 70 }, three, grades)).toEqual([69])
    expect(totals({ split: true, exams: 70 }, three, grades)).toEqual([91, 60])
    // בלי מבחן אין מה לשקלל, ולחוד אין ציון מבחנים
    expect(totals({ split: false, exams: 70 }, three, [100, 81, null])).toEqual([91])
    expect(totals({ split: true, exams: null }, three, [100, 81, null])).toEqual([91, null])
    expect(totalTitles({ split: true, exams: null })).toHaveLength(2)
  })
})

describe('קובץ אקסל', () => {
  it('שמות עמודות ו־CRC ידועים', () => {
    expect([0, 25, 26, 27, 52].map(columnName)).toEqual(['A', 'Z', 'AA', 'AB', 'BA'])
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
  it('נפתח כ־ZIP תקין, עם העברית והמספרים', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'xlsx-')), 'g.xlsx')
    writeFileSync(file, xlsx('ציונים', [['שם', 'ציון'], ['<דנה & "עומר">', 87], ['ג', null]]))
    const code = 'import sys,zipfile,xml.dom.minidom as m\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\n[m.parseString(z.read(n)) for n in z.namelist()]\nsys.stdout.write(z.read("xl/worksheets/sheet1.xml").decode())'
    const sheet = execFileSync('python3', ['-I', '-c', code, file]).toString()
    expect(sheet).toContain('<v>87</v>')
    expect(sheet).toContain('&lt;דנה &amp; &quot;עומר&quot;&gt;')
    expect(sheet).toContain('rightToLeft="1"')
  })
})

describe('תמונת מצב', () => {
  const mission = missions[0]!
  const learner = (uid: string, progress: Learner['progress'], days = 0): Learner => ({ uid, name: uid, progress, lastActive: at(NOW - days * 24 * HOUR) })
  const students = [
    learner('חזק', { [mission.subtopicId]: { answered: 4, correct: 4, recent: '1111' } }),
    learner('תקוע', { [mission.subtopicId]: { answered: 4, correct: 0, recent: '0000', tries: { [mission.templateId]: 3 } } }, 10),
    learner('חדש', {}),
  ]
  it('לפי נושא', () => {
    const [first] = topicPictures(students)
    expect(first).toMatchObject({ practiced: 2, rate: 50, weak: [{ uid: 'תקוע' }] })
  })
  it('מי תקוע ולמה', () => {
    const stuck = stuckStudents(students, NOW)
    expect(stuck.map((s) => s.uid)).toEqual(['תקוע', 'חדש'])
    expect(stuck[0]!.reasons).toHaveLength(3)
  })
})

describe('מה התלמיד ענה', () => {
  const mission = missions.find((m) => m.sections)!
  const practice = practiceMission(mission.templateId)
  const parts = practice.sections!.parts.map((_, i) => sectionQuestion(practice, i, 7))
  const saved = (change: Partial<SavedAnswer>): SavedAnswer => ({ id: '1', subtopicId: mission.subtopicId, templateId: mission.templateId, seed: 7, difficulty: 'easy', correct: false, hintUsed: false, value: 1, expected: parts.at(-1)!.answer, at: null, ...change })
  it('כל הסעיפים, כשנשמרו', () => {
    const details = answerDetails(saved({ parts: parts.map((q) => ({ value: q.answer, expected: q.answer, correct: true, hint: false })) }))
    expect(details.intro).toBeTruthy()
    expect(details.lines).toHaveLength(parts.length)
  })
  it('בתשובה ישנה: הסעיף האחרון', () => expect(answerDetails(saved({})).lines[0]!.ask).toContain('הסעיף האחרון'))
  it('תבנית שהשתנתה: בלי לנחש את הנוסח', () => expect(answerDetails(saved({ expected: 123456.789 })).lines[0]!.ask).toBeNull())
})
