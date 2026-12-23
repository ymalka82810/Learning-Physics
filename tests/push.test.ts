import { describe, expect, it } from 'vitest'
import { decodeFields, dueReminder, isId, isPushEndpoint, REMINDERS } from '../server/push/logic'
import { REMINDERS as inSite } from '../src/tasks/deadline'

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

  it('קורא מסמך של Firestore', () => {
    expect(
      decodeFields({
        title: { stringValue: 'מטלה' },
        due: { nullValue: null },
        tasks: { mapValue: { fields: { a: { mapValue: { fields: { results: { arrayValue: { values: [{ integerValue: '2' }] } }, misses: { arrayValue: {} } } } } } } },
      }),
    ).toEqual({ title: 'מטלה', due: null, tasks: { a: { results: [2], misses: [] } } })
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
