import { Timestamp } from 'firebase/firestore'
import { describe, expect, it, vi } from 'vitest'
import { graphKind } from '../src/tasks/chain/topics/graphs'
import { TOPICS, topicOf } from '../src/tasks/chain/topics'
import type { ChainItem, Start, Step } from '../src/tasks/chain/types'
import { answerSection, canAnswer, gradeOf, isAsking, isPerfect, isStale, MAX_MISSES, mergeWork, slotScore, solutionOpen, submitWork, verdictNow } from '../src/tasks/grade'
import { changed, examGrade, finalAnswers, itemsFor, withSheet, type Sheet } from '../src/tasks/exams'
import { slotsOf } from '../src/tasks/slots'
import { copyGroup, groupsOf, numberOf, removeItem } from '../src/tasks/parts'
import { makeVersions, numbersOf, setNumber, versionNote } from '../src/tasks/makeVersions'
import { questionOf, type Item, type Task, type Work } from '../src/tasks/tasks'
import { playable } from '../src/study/plan'

vi.mock('../src/shared/firebase', () => ({ auth: { currentUser: null } }))

const start = (topic: string, values: Record<string, number> = {}): Start => {
  const t = topicOf(topic)!
  return { topic, story: 'רכב נוסע.', names: t.bodies.map((b) => b.start), values: { ...Object.fromEntries(t.fields.map((x) => [x.key, x.start])), ...values } }
}
const ask = (asks: string[], end?: [string, number?], more: Partial<Step> = {}): Step => ({ type: 'ask', asks, mode: 'type', ...(end && { end: { id: end[0], value: end[1] ?? 0 } }), ...more })
const chain = (from: Start, ...steps: Step[]): ChainItem[] => steps.map((step, i) => ({ kind: 'chain', seed: 5, step, g: 10, ...(i ? { part: true } : { start: from }) }))
const car = chain(start('line'), ask(['v', 'x'], ['time', 5]), ask(['dx'], ['time', 10], { type: 'change', change: { id: 'steady', values: {} } }))
const NOW = 1_900_000_000_000
const task = (more: Partial<Task> = {}): Task => ({ id: 't', title: 'מטלה', items: car, due: Timestamp.fromMillis(NOW + 1000), createdAt: null as never, ...more })
const none: Work = { results: [], misses: [] }
const slot = (id: string) => car.flatMap((_, i) => slotsOf(car, i)).find((s) => s.id === id)!

describe('מטלה: תיקון בלי הגבלה', () => {
  it('מתקנים, הציון עולה ולא יורד, וציון מלא סוגר', () => {
    const t = task()
    let work = answerSection(t, none, { '0:v': 8, '0:x': 25 }, 1)
    expect(gradeOf(t, work)).toBe(25)
    expect(work.misses).toEqual([{ question: 0, key: 'v', value: 8, at: 1 }])
    expect([canAnswer(t, work, slot('0:v')), canAnswer(t, work, slot('0:x'))]).toEqual([true, false])
    // נכון לפי ה־8 שלו
    work = submitWork(t, answerSection(t, work, { '1:dx': 80 }, 2), 3)
    expect(work.rounds).toEqual([{ at: 3, grade: 75 }])
    expect(solutionOpen(t, work, NOW)).toBe(false)
    work = answerSection(t, work, { '0:v': 9 }, 4)
    expect(work.rounds).toHaveLength(1)
    work = answerSection(t, work, { '0:v': 10 }, 5)
    expect(work.rounds).toEqual([{ at: 3, grade: 75 }, { at: 5, grade: 100 }])
    expect(isPerfect(t, work) && solutionOpen(t, work, NOW)).toBe(true)
  })
  it('מי שתיקן סעיף שומר על הניקוד של מה שבנוי עליו, ויכול לעדכן אותו', () => {
    const t = task()
    let work = answerSection(t, none, { '0:v': 8, '0:x': 1, '1:dx': 80 }, 1)
    expect([isStale(t, work, slot('1:dx')), verdictNow(t, work, slot('1:dx'), work.answers!)?.kind]).toEqual([false, 'carried'])
    work = answerSection(t, work, { '0:v': 10 }, 2)
    expect([isStale(t, work, slot('1:dx')), canAnswer(t, work, slot('1:dx')), slotScore(t, work, slot('1:dx'))]).toEqual([true, true, 1])
    expect(verdictNow(t, work, slot('1:dx'), work.answers!)?.student).toMatch(/הניקוד נשמר/)
    work = answerSection(t, work, { '1:dx': 100 }, 3)
    expect([isStale(t, work, slot('1:dx')), canAnswer(t, work, slot('1:dx'))]).toEqual([false, false])
  })
  it('מטלה שפתוחה בשני מכשירים לא מאבדת ניקוד שהושג באחד מהם', () => {
    const t = task({ askFirst: true })
    const phone = answerSection(t, none, { '0:v': 8 }, 1)
    const computer = submitWork(t, answerSection(t, { ...phone, reply: { asked: 1, turn: 1, ok: true } }, { '0:v': 10, '0:x': 25 }, 2), 3)
    const merged = mergeWork(phone, computer)
    expect(gradeOf(t, merged)).toBe(gradeOf(t, computer))
    expect([merged.answers, merged.rounds, merged.misses.length]).toEqual([{ '0:v': 10, '0:x': 25 }, computer.rounds, 1])
    // תשובה שגויה שנבדקה שם לא נפתחת כאן בלי אישור
    const wrong = answerSection(t, none, { '0:x': 1 }, 4)
    expect(canAnswer(t, mergeWork(none, wrong), slot('0:x'))).toBe(false)
    // גם תיקון שאושר ונוצל שם בלי הצלחה לא פותח כאן ניסיון נוסף
    const asked = { ...answerSection(t, none, { '0:v': 8 }, 1), reply: { asked: 1, turn: 1, ok: true } }
    const used = answerSection(t, asked, { '0:v': 9 }, 2)
    expect([canAnswer(t, asked, slot('0:v')), canAnswer(t, mergeWork(asked, used), slot('0:v'))]).toEqual([true, false])
    // מה שנשמר מכאן עצמו, גם באיחור, לא משנה כלום
    expect(mergeWork(computer, phone)).toBe(computer)
    expect(mergeWork(phone, undefined)).toBe(phone)
  })
  it('הפתרון נפתח אחרי המועד', () => expect(solutionOpen(task(), none, NOW + 1000)).toBe(true))
  it('כשצריך אישור: כל שדה נבדק פעם אחת, ואחרי שהמורה מאשר אפשר שוב', () => {
    const t = task({ askFirst: true })
    let work = answerSection(t, none, { '0:v': 8 }, 1)
    expect([canAnswer(t, work, slot('0:v')), canAnswer(t, work, slot('0:x'))]).toEqual([false, true])
    work = { ...work, asked: 1 }
    expect(isAsking(work)).toBe(true)
    work = { ...work, reply: { asked: 1, turn: 0, ok: false } }
    expect([isAsking(work), canAnswer(t, work, slot('0:v'))]).toEqual([false, false])
    work = { ...work, asked: 2, reply: { asked: 2, turn: 1, ok: true } }
    expect(canAnswer(t, work, slot('0:v'))).toBe(true)
    work = answerSection(t, work, { '0:v': 9 }, 2)
    expect(canAnswer(t, work, slot('0:v'))).toBe(false)
  })
  it('ניקוד ביד של המורה קובע, ומספר הטעויות השמורות מוגבל', () => {
    const t = task()
    expect(gradeOf(t, { ...answerSection(t, none, { '0:v': 1 }, 1), marks: { '0:v': 1, '0:x': 1 } })).toBe(50)
    let work = none
    for (let i = 0; i < MAX_MISSES + 5; i++) work = answerSection(t, work, { '0:v': 100 + i }, i)
    expect(work.misses).toHaveLength(MAX_MISSES)
  })
})

describe('מבחן: נעילה, ניקוד ביד וגרסאות', () => {
  const sheet = (more: Partial<Sheet>): Sheet => ({ startedAt: null, answers: {}, ...more })
  it('תשובה שננעלה לא משתנה, גם אם נכתבה אחרת אחר כך', () => {
    const mine = sheet({ answers: { '0:v': 10, '0:x': 25, '1:dx': 100 }, frozen: { '0:v': 8, '0:x': null } })
    expect(finalAnswers(mine)).toEqual({ '0:v': 8, '1:dx': 100 })
    expect(examGrade(car, mine)).toBe(50)
    expect(examGrade(car, { ...mine, marks: { '0:v': 1 } })).toBe(75)
  })
  it('שני מכשירים: כל שמירה נוגעת רק במה שהשתנה בה', () => {
    const phone = { answers: { 0: 5 }, frozen: {} }
    const computer = { answers: { 1: 7, 2: null }, frozen: {} }
    const before = sheet({ answers: { 2: 9 } })
    expect(changed(changed(before, phone), computer).answers).toEqual({ 0: 5, 1: 7 })
    expect(changed(changed(before, computer), phone).answers).toEqual({ 0: 5, 1: 7 })
    expect('frozen' in changed(before, phone)).toBe(false)
  })
  it('מה שננעל במכשיר אחד לא ננעל מחדש בערך אחר', () => {
    const locked = changed(sheet({}), { answers: {}, frozen: { 0: 5, 1: null } })
    expect(changed(locked, { answers: { 0: 6 }, frozen: { 0: 6, 1: 3, 2: 4 } }).frozen).toEqual({ 0: 5, 1: null, 2: 4 })
  })
  it('תשובה ממכשיר אחר מופיעה, ומה שנכתב כאן ועוד לא נשמר נשאר', () => {
    const typed = { answers: { 0: 5, 1: 2, 4: 8 }, texts: { 0: '5.', 1: '2', 3: 'בערך', 4: '8' }, other: { 1: true } }
    const saved = sheet({ answers: { 0: 5, 1: 3, 2: 7, 4: 1 } })
    expect(withSheet(typed, saved, new Set(['4']))).toEqual({
      answers: { 0: 5, 1: 3, 2: 7, 4: 8 },
      // מה שהוקלד נשאר כמו שהוקלד, כל עוד המספר זהה
      texts: { 0: '5.', 1: '3', 2: '7', 3: 'בערך', 4: '8' },
      other: { 1: false, 2: false },
    })
    // נמחק במכשיר אחר
    expect(withSheet(typed, sheet({}), new Set()).answers).toEqual({})
    // ננעל במכשיר אחר, גם אם כאן עוד מקלידים
    expect(withSheet(typed, sheet({ answers: { 4: 8 }, frozen: { 4: 1, 1: null } }), new Set(['4', '1', '0'])).answers).toEqual({ 0: 5, 4: 1 })
  })
  it('כל תלמיד נבדק לפי הגרסה שלו', () => {
    const paper = { items: car, versions: makeVersions(car, 2, 4).map((items) => ({ items })) }
    expect(itemsFor(paper, sheet({}))).toBe(car)
    const mine = itemsFor(paper, sheet({ version: 2 }))
    expect(mine).toBe(paper.versions[1]!.items)
    const answers = Object.fromEntries(mine.flatMap((_, i) => slotsOf(mine, i).map((s) => [s.id, s.value])))
    expect(examGrade(mine, sheet({ answers }))).toBe(100)
    expect(examGrade(car, sheet({ answers }))).toBeLessThan(100)
  })
  it('בכל נושא: מספרים אחרים, בלי סתירות, ואותו סיפור', () => {
    for (const topic of TOPICS) {
      // גרף שהמורה צייר לא משתנה לבד
      if (graphKind(topic.id)) continue
      const from = start(topic.id, topic.id === 'vertical' ? { v0: 15 } : {})
      const id = topic.asks.find((a) => !a.timed && !a.marks && typeof slotsOf(chain(from, ask([a.id], undefined)), 0)[0]?.value === 'number' && slotsOf(chain(from, ask([a.id])), 0)[0]!.value !== 0)?.id
      const items = id ? chain(from, ask([id])) : chain(from, ask([topic.asks.find((a) => !['dt', 't'].includes(a.id))!.id], ['time', 1]))
      const made = makeVersions(items, 4, 9)
      const answers = [items, ...made].map((v) => slotsOf(v, 0).map((s) => s.value).join())
      expect(new Set(answers).size, `${topic.id} ${id} ${answers}`).toBe(5)
      expect(made.every((v) => (v[0] as ChainItem).start!.story === 'רכב נוסע.')).toBe(true)
    }
  })
  it('שאלות מהאתר ונוסחאות מקבלות מספרים אחרים, ושאלה עם מספרים בטקסט לא', () => {
    const s = playable[0]!
    const law: Item = { kind: 'own', by: 'law', law: 'steady', find: 'v', values: { Δx: 60, t: 5 }, text: '', seed: 1, wrong: null }
    const items: Item[] = [{ kind: 'site', subtopicId: s.id, templateId: s.templates[0]!.id, seed: 3, american: false }, law, { ...law, text: 'רכב עובר 60 מטר' }]
    const [made] = makeVersions(items, 1, 2)
    expect(questionOf(made![0]!)!.text).not.toBe(questionOf(items[0]!)!.text)
    expect(questionOf(made![1]!)!.answer).not.toBe(12)
    expect(made![2]).toEqual(items[2])
    expect(versionNote(items, [2], [made!])).toMatch(/זהים/)
    expect(versionNote(items, [1], [made!])).toBeNull()
  })
  it('המורה משנה מספר בגרסה', () => {
    const v0 = numbersOf(car, [0, 1]).find((x) => x.key === 'a')!
    expect(slotsOf(setNumber(car, v0, 4), 0)[0]!.value).toBe(20)
    expect(slotsOf(setNumber(car, numbersOf(car, [0, 1]).find((x) => x.path === 'end' && x.at === 0)!, 10), 0)[0]!.value).toBe(20)
  })
})

it('רשימת השאלות: מספור, מחיקת הסעיף הראשון ושכפול', () => {
  expect([numberOf(car, 1), groupsOf(car)]).toEqual(['1 ב׳', [[0, 1]]])
  const rest = removeItem(car, 0)
  expect((rest[0] as ChainItem).start).toEqual(car[0]!.start)
  expect(groupsOf(copyGroup(car, 0))).toEqual([[0, 1], [2, 3]])
})
