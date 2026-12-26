import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isTagged } from '../server/push/logic'
import { candidates, insert, matching, mentionsMe, MOST_MENTIONS, splitMentions, stillThere, typing } from '../src/chat/mentions'

const students = [
  { uid: 'dana', name: 'דנה' },
  { uid: 'dk', name: 'דנה כהן' },
  { uid: 'omer', name: 'עומר' },
]

describe("תיוג בצ'אט", () => {
  it('תלמיד מתייג את המורה או חבר לכיתה, ומורה את כולם או תלמיד', () => {
    expect(candidates(students, 'dana', false).map((c) => c.name)).toEqual(['המורה', 'דנה כהן', 'עומר'])
    expect(candidates(students, 'teacher1', true).map((c) => c.id)).toEqual(['all', 'dana', 'dk', 'omer'])
  })
  it('מזהה @ רק בתחילת מילה, לפי מקום הסמן', () => {
    expect(typing('היי @דנ', 7)).toEqual({ from: 4, query: 'דנ' })
    expect(typing('@', 1)).toEqual({ from: 0, query: '' })
    expect(typing('a@b.com', 7)).toBeNull()
    expect(typing('@דנה ועוד', 0)).toBeNull()
    expect(typing('בלי', 3)).toBeNull()
  })
  it('מחפש בתחילת כל מילה בשם', () => {
    const all = candidates(students, 'x', false)
    expect(matching(all, 'מור').map((c) => c.id)).toEqual(['teacher'])
    expect(matching(all, 'כה').map((c) => c.id)).toEqual(['dk'])
    expect(matching(all, 'דנה ').map((c) => c.id)).toEqual(['dk'])
    expect(matching(all, 'נה')).toEqual([])
  })
  it('משלים את השם ושם את הסמן אחריו', () => {
    expect(insert('היי @דנ מה קורה', 4, 7, 'דנה כהן')).toEqual({ text: 'היי @דנה כהן מה קורה', caret: 13 })
  })
  it('שומר רק את מי שעדיין כתוב', () => {
    const chosen = { dana: 'דנה', dk: 'דנה כהן', omer: 'עומר' }
    expect(stillThere(chosen, '@דנה כהן, בוא')).toEqual({ dk: 'דנה כהן' })
    expect(stillThere(chosen, '@דנה ו@דנה כהן')).toEqual({ dana: 'דנה', dk: 'דנה כהן' })
    expect(stillThere({ a: 'דנה', b: 'דנה' }, '@דנה')).toEqual({ a: 'דנה', b: 'דנה' })
    expect(stillThere(chosen, 'שלום')).toBeUndefined()
    const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`u${i}`, `n${i}x`]))
    expect(Object.keys(stillThere(many, Object.values(many).map((n) => `@${n}`).join(' '))!)).toHaveLength(MOST_MENTIONS)
  })
  it('מדגיש את השם הארוך, ולא נופל על שם עם סימנים', () => {
    expect(splitMentions('@דנה כהן ו@א.ב', { dk: 'דנה כהן', dana: 'דנה', x: 'א.ב' }).filter((p) => p.mention).map((p) => p.text)).toEqual(['@דנה כהן', '@א.ב'])
    expect(splitMentions('@דנה', undefined)).toEqual([{ text: '@דנה', mention: false }])
  })
  it('האתר ושולח ההתראות מסכימים מי תויג', () => {
    for (const mentions of [undefined, { dana: 'דנה' }, { all: 'כולם' }, { teacher: 'המורה' }] as (Record<string, string> | undefined)[]) {
      expect(isTagged({ mentions }, { uid: 'dana', class_id: 'a' }, 'a')).toBe(mentionsMe(mentions, 'dana', false))
      expect(isTagged({ mentions }, { uid: 't', class_id: null }, 'a')).toBe(mentionsMe(mentions, 't', true))
    }
  })
  it('אותו מספר בכללי האבטחה', () => expect(readFileSync('firestore.rules', 'utf8')).toContain(`data.mentions.size() <= ${MOST_MENTIONS}`))
})
