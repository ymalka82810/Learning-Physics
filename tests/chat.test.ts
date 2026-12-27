import { beforeAll, describe, expect, it, vi } from 'vitest'
import { doodles, fillers, formulas } from '../src/chat/doodles'
import { isExpired, isSweepDue, KEEP_DAYS, sweepEvery } from '../src/chat/expiry'
import { readFileSync } from 'node:fs'
import { actionsFor, DELETE_MINUTES, EDIT_MINUTES } from '../src/chat/actions'
import type { Message } from '../src/chat/chat'
import { fromEarlierTeacher, sinceEarlierTeacher } from '../src/chat/handover'
import { intent, mayStart, stretch, THRESHOLD } from '../src/chat/swipe'
import { splitLinks, showSeconds } from '../src/chat/text'
import { drawingPlaces, formulaPlaces } from '../src/chat/wallpaperPlaces'
import { wallOf } from '../src/chat/wall'
import { isStudent } from '../src/game/card'
import { emojiOnly, searchEmojis, toEntries } from '../src/chat/emoji'

vi.mock('../src/shared/firebase', () => ({ db: {}, auth: {}, LOCAL: false }))
vi.mock('firebase/firestore', async (original) => ({ ...(await original<object>()), collection: () => ({}) }))

describe("טקסט בצ'אט", () => {
  it('מזהה קישורים בלי הפיסוק שאחריהם', () => {
    expect(splitLinks('תראו https://example.com/a?b=1, טוב?')).toEqual([
      { text: 'תראו ', link: false },
      { text: 'https://example.com/a?b=1', link: true },
      { text: ', טוב?', link: false },
    ])
  })
  it('לא הופך כתובת מסוכנת לקישור', () => {
    expect(splitLinks('javascript:alert(1)').some((p) => p.link)).toBe(false)
  })
  it('מציג דקות ושניות', () => {
    expect([showSeconds(5), showSeconds(75.8), showSeconds(180)]).toEqual(['0:05', '1:15', '3:00'])
  })
})

describe('מחיקה אחרי שבועיים', () => {
  const day = 86_400_000
  it('רק תמונות והקלטות, ורק אחרי 14 יום', () => {
    expect(isExpired('image', 0, 14 * day + 1)).toBe(true)
    expect(isExpired('voice', 0, 13 * day)).toBe(false)
    expect(isExpired('text', 0, 100 * day)).toBe(false)
    expect(isExpired('image', undefined)).toBe(false)
  })
  it('אותו מספר ימים בכללי האבטחה', () => {
    expect(readFileSync('firestore.rules', 'utf8')).toContain(`duration.value(${KEEP_DAYS}, 'd')`)
  })
})

describe('תמונות', () => {
  it('מוקטנות לפי הצלע הארוכה, ולא מוגדלות', async () => {
    const { fit } = await import('../src/chat/files')
    expect(fit(1080, 2340, 1600)).toEqual([738, 1600])
    expect(fit(300, 200, 1600)).toEqual([300, 200])
  })
})

describe('מה חדש', () => {
  let unread: typeof import('../src/chat/unread')
  beforeAll(async () => {
    unread = await import('../src/chat/unread')
  })
  const at = (ms: number) => ({ toMillis: () => ms }) as never
  it('שיחה מחכה רק למי שלא כתב אחרון ועוד לא קרא', () => {
    const thread = { uid: 'dana', name: 'dana', fromAdmin: false, at: at(100) }
    expect(unread.isWaiting(thread, true, 50)).toBe(true)
    expect(unread.isWaiting(thread, true, 100)).toBe(false)
    expect(unread.isWaiting(thread, false, 0)).toBe(false)
  })
  it('צ׳אט שלא נפתח מעולם לא נקרא, וסימון שעוד בדרך הוא עכשיו', () => {
    expect(unread.seenAt(undefined, 'a')).toBe(0)
    expect(unread.seenAt({ a: at(7) }, 'a')).toBe(7)
    expect(unread.seenAt({ a: null }, 'a')).toBeGreaterThan(1e12)
  })
})

describe('צד ההודעה', () => {
  it('מה שנכתב בתפקיד השני מאותו חשבון לא בצד שלי', async () => {
    const { isMine, isFromOtherSide } = await import('../src/chat/chat')
    const asTeacher = { uid: 'me', fromAdmin: true }
    const asStudent = { uid: 'me', fromAdmin: false }
    expect([isMine(asTeacher, 'me', true), isMine(asTeacher, 'me', false)]).toEqual([true, false])
    expect([isMine(asStudent, 'me', false), isMine(asStudent, 'me', true)]).toEqual([true, false])
    expect(isMine({ uid: 'dana', fromAdmin: false }, 'me', false)).toBe(false)
    expect(isFromOtherSide(asTeacher, { classId: 'a' }, 'me', false)).toBe(true)
    expect(isFromOtherSide(asTeacher, { classId: 'a' }, 'me', true)).toBe(false)
  })
})

describe('פעולות על הודעה', () => {
  const minute = 60_000
  const message = (change: object = {}) =>
    ({ id: 'a', uid: 'dana', name: 'dana', fromAdmin: false, kind: 'text', text: 'שלום', at: { toMillis: () => 0 }, pending: false, ...change }) as unknown as Message
  const dana = { uid: 'dana', teacher: false, closed: false }
  const allowed = (m: Message, who = dana, now = 0) => Object.entries(actionsFor(m, who, now)).flatMap(([name, can]) => (can ? [name] : []))
  it('עורכים עד רבע שעה ומוחקים עד שעה', () => {
    expect(allowed(message())).toEqual(['reply', 'copy', 'edit', 'remove'])
    expect(allowed(message(), dana, 14 * minute)).toContain('edit')
    expect(allowed(message(), dana, 15 * minute)).toEqual(['reply', 'copy', 'remove'])
    expect(allowed(message(), dana, 60 * minute)).toEqual(['reply', 'copy'])
  })
  it('הודעה של מישהו אחר: רק מורה מוחק, בלי הגבלת זמן, ואף אחד לא עורך', () => {
    expect(allowed(message({ uid: 'omer' }))).toEqual(['reply', 'copy'])
    expect(allowed(message(), { uid: 'teacher', teacher: true, closed: false }, 9000 * minute)).toEqual(['reply', 'copy', 'remove'])
  })
  it('הקלטה לא מעתיקים ולא עורכים, ותמונה מעתיקים רק עם טקסט', () => {
    expect(allowed(message({ kind: 'voice', text: '' }))).toEqual(['reply', 'remove'])
    expect(allowed(message({ kind: 'image', text: '' }))).toEqual(['reply', 'remove'])
    expect(allowed(message({ kind: 'image' }))).toEqual(['reply', 'copy', 'remove'])
  })
  it('הודעה שעוד בדרך, ושיחה סגורה', () => {
    expect(allowed(message({ pending: true }))).toEqual(['copy'])
    expect(allowed(message(), { ...dana, closed: true })).toEqual(['copy', 'remove'])
  })
  it('אותם זמנים בכללי האבטחה', () => {
    const rules = readFileSync('firestore.rules', 'utf8')
    for (const minutes of [EDIT_MINUTES, DELETE_MINUTES]) expect(rules).toContain(`duration.value(${minutes}, 'm')`)
  })
})

describe('החלקה לתגובה', () => {
  it('לשני הצדדים, וגלילה מנצחת', () => {
    expect(intent(4, 3)).toBe(null)
    expect(intent(20, 5)).toBe('swipe')
    expect(intent(-20, 5)).toBe('swipe')
    expect(intent(20, 18)).toBe('other')
    expect(intent(0, 30)).toBe('other')
  })
  it('ההתנגדות גדלה, ולא חוזרים לצד השני', () => {
    expect(stretch(-30)).toBe(0)
    expect(stretch(20)).toBeGreaterThan(15)
    expect(stretch(THRESHOLD)).toBeLessThan(THRESHOLD)
    expect(stretch(2000)).toBeLessThan(95)
  })
  it('לא מתחילים בקצה, שם הדפדפן חוזר אחורה', () => {
    expect([10, 100, 370].map((x) => mayStart(x, 375))).toEqual([false, true, false])
  })
})

describe('הרקע', () => {
  it('כל ציור וכל נוסחה מופיעים, ואין מקום לציור שלא קיים', () => {
    const drawn = new Set(drawingPlaces.map(([id]) => id))
    expect(Object.keys(doodles).filter((id) => !drawn.has(id))).toEqual([])
    expect([...drawn].filter((id) => !(id in doodles) && !(id in fillers))).toEqual([])
    expect(new Set(formulaPlaces.map(([i]) => i)).size).toBe(formulas.length)
  })
})

describe('החלפת מורה', () => {
  const by = (uid: string, fromAdmin: boolean) => ({ uid, fromAdmin })
  // מי שהיה מורה, ואחר כך תלמיד באותה כיתה, כתב גם לעצמו
  const thread = [by('old', false), by('old', true), by('old', false), by('old', true), by('old', false), by('new', true)]

  it('המורה החדש רואה רק את מה שאחרי ההודעה האחרונה של המורה הקודם', () => {
    expect(sinceEarlierTeacher(thread, 'new')).toEqual([by('old', false), by('new', true)])
  })
  it('שיחה בלי מורה קודם לא משתנה', () => {
    const own = [by('dana', false), by('new', true), by('dana', false)]
    expect(sinceEarlierTeacher(own, 'new')).toEqual(own)
    expect(sinceEarlierTeacher([], 'new')).toEqual([])
  })
  it('שיחה שנגמרת בהודעה של המורה הקודם מוסתרת כולה', () => {
    expect(sinceEarlierTeacher(thread.slice(0, 4), 'new')).toEqual([])
    expect(fromEarlierTeacher(thread[3]!, 'new')).toBe(true)
  })
  it('הודעה של תלמיד היא לא של מורה קודם, גם אם מי שכתב היה פעם מורה', () => {
    expect(fromEarlierTeacher(by('old', false), 'new')).toBe(false)
  })
})

describe('כל כמה זמן בודקים מה למחוק', () => {
  const day = 86_400_000
  it('מורה ושיחה פרטית כל יום, תלמיד בצ׳אט הכיתה פעם בשבוע', () => {
    expect(sweepEvery({}, true)).toBe(1)
    expect(sweepEvery({ uid: 'a' }, false)).toBe(1)
    expect(sweepEvery({}, false)).toBe(7)
  })
  it('מכשיר שלא בדק אף פעם בודק', () => expect(isSweepDue(NaN, 10 * day, 7)).toBe(true))
  it('בודקים שוב רק כשעבר הזמן', () => {
    expect(isSweepDue(10 * day, 10 * day, 1)).toBe(false)
    expect(isSweepDue(10 * day, 11 * day, 1)).toBe(true)
    expect(isSweepDue(10 * day, 16 * day, 7)).toBe(false)
    expect(isSweepDue(10 * day, 17 * day, 7)).toBe(true)
  })
})

describe('רקע צ׳אט הכיתה', () => {
  it('מציג רקע אחד, לפי מה שזכו בו ומה שבחרו', () => {
    expect(wallOf(undefined, null)).toBe('physics')
    expect(wallOf({}, 'apples')).toBe('physics')
    expect(wallOf({ 'class:2': false }, null)).toBe('apples')
    expect(wallOf({ 'class:2': true }, 'physics')).toBe('physics')
  })
})

describe('מי בוחר רקע לצ\'אט', () => {
  it('תלמיד, או מורה שגם לומד בכיתה של מורה אחר', () => {
    const teacher = { role: 'class' as const, classIds: ['a'] }
    expect(isStudent(null, { classId: null })).toBe(true)
    expect(isStudent(teacher, { classId: null })).toBe(false)
    expect(isStudent(teacher, { classId: 'a' })).toBe(false)
    expect(isStudent(teacher, { classId: 'b' })).toBe(true)
  })
})

describe('אימוג\'י בגדול', () => {
  it('רק הודעה שכולה עד שלושה אימוג\'ים', () => {
    expect(['👍', ' ❤️ ', '🙏🏽', '👨‍🔬', '🇮🇱', '😂😂😂'].map(emojiOnly)).toEqual([1, 1, 1, 1, 1, 3])
    expect(['', 'טוב 👍', '5', 'F=ma', '😂😂😂😂'].map(emojiOnly)).toEqual([0, 0, 0, 0, 0])
  })
})

describe('בחירת אימוג\'י', () => {
  it('מפרק את הרשימה ומחפש לפי המילים בעברית', () => {
    const groups = [{ icon: '🐻', title: 'חיות', list: toEntries('🐻 דוב|🦖 דינוזאור טי רקס|🫥') }]
    expect(groups[0]!.list.map((e) => e.emoji)).toEqual(['🐻', '🦖', '🫥'])
    expect(searchEmojis(groups, ' רקס ').map((e) => e.emoji)).toEqual(['🦖'])
    expect(searchEmojis(groups, 'חתול')).toEqual([])
  })
})

describe('מתי נמסרה ונקראה', () => {
  let receipts: typeof import('../src/chat/receipts')
  beforeAll(async () => {
    receipts = await import('../src/chat/receipts')
  })
  const at = (ms: number) => ({ toMillis: () => ms }) as never
  const all = () => ({
    dana: { name: 'dana', got: { 100: at(110) }, read: { 100: at(150), 300: at(320) } },
    omer: { name: 'omer', got: { 200: at(210) } },
    teacher: { name: 'teacher', read: { 200: at(230) } },
  })
  it('הזמן הוא של הסימון הראשון שכיסה את ההודעה', () => {
    const [dana] = receipts.seenBy(all(), 90, 'teacher')
    expect([dana!.got!.toMillis(), dana!.read!.toMillis()]).toEqual([110, 150])
    expect(receipts.seenBy(all(), 250, 'teacher').map((p) => [p.uid, p.read!.toMillis()])).toEqual([['dana', 320]])
    expect(receipts.seenBy(all(), 400, 'teacher')).toEqual([])
  })
  it('מי שרק קיבל לא נספר כקורא, ומי שקרא בלי סימון קודם קיבל כשקרא', () => {
    const found = receipts.seenBy(all(), 180, 'x')
    expect(found.find((p) => p.uid === 'omer')!.read).toBeUndefined()
    expect(found.find((p) => p.uid === 'teacher')!.got!.toMillis()).toBe(230)
  })
  it('בשיחה פרטית הודעה של מורה נמדדת רק אצל התלמיד', () => {
    const found = receipts.recipients(all(), { classId: 'a', uid: 'dana' }, { uid: 'other', fromAdmin: true }, 90)
    expect(found.map((p) => p.uid)).toEqual(['dana'])
  })
  it('שני ויים כשהגיעה לכולם, וכחולים כשכולם קראו', () => {
    const found = receipts.seenBy(all(), 180, 'x')
    expect(receipts.tickOf(found, ['dana', 'omer'])).toBe('got')
    expect(receipts.tickOf(found, ['dana', 'teacher'])).toBe('read')
    expect(receipts.tickOf(found, ['dana', 'noa'])).toBeUndefined()
    expect(receipts.tickOf(found, [])).toBe('read')
    expect(receipts.tickOf(found, null)).toBeUndefined()
  })
  it('שומר רק את הסימונים האחרונים', () => {
    const keys = Array.from({ length: receipts.KEEP_MARKS }, (_, i) => i + 1)
    expect(receipts.addKey(keys, 99).drop).toEqual([1])
  })
})
