import { describe, expect, it } from 'vitest'
import { chatNote, decodeFields, dueReminder, isDone, isId, isPushEndpoint, newNote, preview, reminderNote, REMINDERS, timeLeft } from '../server/push/logic'
import { REMINDERS as inSite } from '../src/tasks/deadline'
import { isDone as doneInSite, type Task, type Work } from '../src/tasks/tasks'

const HOUR = 3_600_000

describe('שולח ההתראות', () => {
  it('מזכיר באותם זמנים כמו האתר', () => expect(REMINDERS).toEqual(inSite))

  it('שולח כל תזכורת פעם אחת', () => {
    const due = 100 * HOUR
    expect(dueReminder(due, -1, due - 25 * HOUR)).toBeNull()
    expect(dueReminder(due, -1, due - 24 * HOUR)).toBe(0)
    expect(dueReminder(due, 0, due - 20 * HOUR)).toBeNull()
    expect(dueReminder(due, 0, due - 3 * HOUR)).toBe(1)
    expect(dueReminder(due, 1, due - HOUR / 2)).toBe(2)
    expect(dueReminder(due, 2, due - 60_000)).toBeNull()
    expect(dueReminder(due, -1, due)).toBeNull()
  })

  it('כותב כמה זמן נשאר, גם כשהבדיקה רצה כמה דקות אחרי', () => {
    expect(timeLeft(24 * HOUR - 4 * 60_000)).toBe('24 שעות')
    expect(timeLeft(3 * HOUR - 4 * 60_000)).toBe('3 שעות')
    expect(timeLeft(2 * HOUR)).toBe('שעתיים')
    expect(timeLeft(HOUR)).toBe('שעה')
    expect(timeLeft(HOUR / 2 - 4 * 60_000)).toBe('25 דקות')
  })

  it('מודיע על מטלה ועל מבחן, עם המועד לפי שעון ישראל', () => {
    const due = Date.parse('2026-12-30T18:00:00Z')
    const task = { kind: 'tasks' as const, id: 'a', title: 'תאוצה', opens: null, due }
    expect(newNote(task)).toMatchObject({ title: 'מטלה חדשה', body: 'תאוצה, עד 30.12, 20:00', path: 'tasks/a' })
    expect(newNote({ ...task, kind: 'exams', due: null })).toMatchObject({ title: 'מבחן חדש', body: 'תאוצה', path: 'tasks/exam-a' })
    expect(reminderNote(task, due - 3 * HOUR).title).toBe('הזמן להגשה נגמר בעוד 3 שעות')
    expect(reminderNote({ ...task, kind: 'exams' }, due - HOUR).title).toBe('המבחן ננעל בעוד שעה')
  })

  it('פותח את השיחה הנכונה אצל מי שמקבל', () => {
    const m = { name: 'דנה', fromAdmin: false, kind: 'text', text: 'שלום' }
    expect(chatNote(m, 'c', 'כיתה א')).toMatchObject({ title: 'דנה, כיתה א', body: 'שלום', path: 'messages/chat/c' })
    expect(chatNote(m, 'c', '', 'u')).toMatchObject({ view: 'teacher', path: 'messages/private/c/u' })
    expect(chatNote({ ...m, fromAdmin: true }, 'c', '', 'u')).toMatchObject({ view: 'student', title: 'הודעה פרטית מהמורה' })
    expect([{ kind: 'image', text: '' }, { kind: 'voice', text: '' }, { kind: 'poll', text: 'מתי?' }].map(preview)).toEqual(['תמונה', 'הודעה קולית', 'סקר: מתי?'])
  })

  it('יודע מי הגיש, כמו האתר', () => {
    const task = { items: [{}, {}] } as unknown as Task
    const works = [{ results: [], misses: [] }, { results: [2], misses: [] }, { results: [2, 0], misses: [] }, { results: [], misses: [], rounds: [{ at: 1, grade: 50 }] }] as Work[]
    for (const work of works) expect(isDone(task, work)).toBe(doneInSite(task, work))
  })

  it('קורא מסמך של Firestore', () => {
    expect(
      decodeFields({
        title: { stringValue: 'מטלה' },
        due: { nullValue: null },
        opens: { timestampValue: '1970-01-01T00:00:01Z' },
        tasks: { mapValue: { fields: { a: { mapValue: { fields: { results: { arrayValue: { values: [{ integerValue: '2' }] } }, misses: { arrayValue: {} } } } } } } },
      }),
    ).toEqual({ title: 'מטלה', due: null, opens: 1000, tasks: { a: { results: [2], misses: [] } } })
  })

  it('פונה רק לשירותי ההתראות של הדפדפנים', () => {
    expect(isPushEndpoint('https://fcm.googleapis.com/fcm/send/x')).toBe(true)
    expect(isPushEndpoint('https://web.push.apple.com/x')).toBe(true)
    expect(isPushEndpoint('https://evil.example/fcm.googleapis.com')).toBe(false)
    expect(isPushEndpoint('https://evilpush.apple.com.example/x')).toBe(false)
    expect(isPushEndpoint('http://fcm.googleapis.com/x')).toBe(false)
  })

  it('לא מקבל מזהה שמשנה את הנתיב', () => {
    expect(isId('abc_DEF-123')).toBe(true)
    expect(isId('a/b')).toBe(false)
    expect(isId('..')).toBe(false)
  })
})
