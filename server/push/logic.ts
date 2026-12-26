// ההחלטות והניסוחים של שולח ההתראות, בלי רשת ובלי מסד נתונים, כדי שאפשר יהיה לבדוק אותם ב־npm test

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** אותם זמנים כמו בהתראה שבתוך האתר (src/tasks/deadline.ts). בדיקה מוודאת שהם זהים */
export const REMINDERS = [24 * HOUR, 3 * HOUR, HOUR / 2]

/** מה אפשר להדליק ולכבות לחוד. אותם שמות מופיעים ב־src/push/push.ts */
export const KINDS = ['messages', 'tasks']

/** איזו תזכורת הגיע זמנה, לפי המקום ב־REMINDERS, ושעוד לא נשלחה. null כשאין מה לשלוח */
export function dueReminder(due: number, sent: number, now: number): number | null {
  if (due <= now) return null
  const passed = REMINDERS.filter((before) => due - now <= before).length - 1
  return passed > sent ? passed : null
}

/** ״24 שעות״, ״שעתיים״, ״30 דקות״. מעוגל, כי הבדיקה רצה רק פעם בכמה דקות */
export function timeLeft(ms: number): string {
  const minutes = Math.max(5, Math.round(ms / MINUTE / 5) * 5)
  if (minutes < 60) return `${minutes} דקות`
  const hours = Math.round(minutes / 60)
  return hours === 1 ? 'שעה' : hours === 2 ? 'שעתיים' : `${hours} שעות`
}

/** ״30.12, 20:00״, לפי השעון בישראל */
export const showDue = (due: number) =>
  new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(due)

export type Fields = Record<string, any>

/** מסמך של Firestore REST לאובייקט רגיל. זמן הופך למילישניות */
export function decode(value: Fields): unknown {
  const [type, v] = Object.entries(value)[0]!
  if (type === 'mapValue') return decodeFields(v.fields ?? {})
  if (type === 'arrayValue') return (v.values ?? []).map(decode)
  if (type === 'integerValue') return Number(v)
  if (type === 'timestampValue') return Date.parse(v)
  return v
}
export const decodeFields = (fields: Fields): Fields => Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decode(value)]))

/** הדפדפנים שולחים התראות רק דרך השירותים האלה. כל כתובת אחרת נדחית, כדי שהשולח לא יפנה לאן שמבקשים ממנו */
export function isPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return false
  }
  const hosts = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com']
  return url.protocol === 'https:' && hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
}

/** מזהה של מסמך, בלי תווים שיכולים לשנות את הנתיב */
export const isId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id)

export interface Note {
  title: string
  body: string
  /** באיזה מצב לפתוח את המסך. משפיע רק על מנהל האתר, שיש לו שלושה */
  view: 'site' | 'teacher' | 'student'
  /** המסך שנפתח בלחיצה, מה שאחרי # בכתובת */
  path: string
  /** התראה חדשה עם אותו tag מחליפה את הקודמת */
  tag: string
  /** להחליף בלי צליל נוסף */
  quiet?: true
  /** להציג גם כשהאתר פתוח מול העיניים */
  always?: true
}

/** הודעת צ'אט בשורה אחת */
export function preview(m: Fields): string {
  const text = String(m.text ?? '').slice(0, 200)
  if (m.kind === 'image') return text || 'תמונה'
  if (m.kind === 'voice') return 'הודעה קולית'
  if (m.kind === 'question') return text || 'קישור עזרה לשאלה'
  return m.kind === 'poll' ? `סקר: ${text}` : text
}

/** האם המכשיר הזה תויג בהודעה בצ'אט הכיתתי. אותו כלל כמו mentionsMe ב־src/chat/mentions.ts */
export function isTagged(m: Fields, device: { uid: string; class_id: string | null }, classId: string): boolean {
  const tags: Fields = m.mentions ?? {}
  if (device.class_id !== classId) return 'teacher' in tags
  return Object.hasOwn(tags, device.uid) || Object.hasOwn(tags, 'all')
}

/** tag נפרד, כדי שההודעות הבאות בצ'אט לא יחליפו את ההתראה על התיוג */
export const tagNote = (m: Fields, note: Note, classId: string, className: string): Note => ({
  ...note,
  title: `תיוג מאת ${m.name}, ${className}`,
  tag: `mention-${classId}`,
})

/** student: בשיחה פרטית, התלמיד שהשיחה שלו */
export function chatNote(m: Fields, classId: string, className: string, student?: string): Note {
  const body = preview(m)
  if (!student) return { title: `${m.name}, ${className}`, body, view: m.fromAdmin ? 'student' : 'teacher', path: `messages/chat/${classId}`, tag: `chat-${classId}` }
  const place = { path: `messages/private/${classId}/${student}`, tag: `private-${classId}-${student}` }
  return m.fromAdmin ? { title: 'הודעה פרטית מהמורה', body, view: 'student', ...place } : { title: `${m.name}, הודעה פרטית`, body, view: 'teacher', ...place }
}

export interface Item {
  kind: 'tasks' | 'exams'
  id: string
  title: string
  opens: number | null
  due: number | null
}
const itemPlace = ({ kind, id }: Item) => ({ view: 'student' as const, path: kind === 'exams' ? `tasks/exam-${id}` : `tasks/${id}`, tag: `item-${id}` })

export const newNote = (item: Item): Note => ({
  title: item.kind === 'exams' ? 'מבחן חדש' : 'מטלה חדשה',
  body: item.due ? `${item.title}, עד ${showDue(item.due)}` : item.title,
  ...itemPlace(item),
})
export const reminderNote = (item: Item, now: number): Note => ({
  title: `${item.kind === 'exams' ? 'המבחן ננעל' : 'הזמן להגשה נגמר'} בעוד ${timeLeft(item.due! - now)}`,
  body: item.title,
  ...itemPlace(item),
})

/** הוגשה. אותו כלל כמו isDone ב־src/tasks/tasks.ts */
export const isDone = (task: Fields, work: Fields) => (work.rounds?.length ?? 0) > 0 || (work.results?.length ?? 0) >= task.items.length
