// ההחלטות של שולח ההתראות, בלי רשת ובלי מסד נתונים, כדי שאפשר יהיה לבדוק אותן ב־npm test

/** אותם זמנים כמו בהתראה שבתוך האתר (src/tasks/deadline.ts). בדיקה מוודאת שהם זהים */
export const REMINDERS = [24 * 3_600_000, 3 * 3_600_000, 1_800_000]

/** איזו תזכורת הגיע זמנה, לפי המקום ב־REMINDERS, ושעוד לא נשלחה. null כשאין מה לשלוח */
export function dueReminder(due: number, sent: number, now: number): number | null {
  if (due <= now) return null
  const passed = REMINDERS.filter((before) => due - now <= before).length - 1
  return passed > sent ? passed : null
}

/** מסמך של Firestore REST לאובייקט רגיל */
export function decode(value: Record<string, unknown>): unknown {
  const [type, v] = Object.entries(value)[0]!
  if (type === 'mapValue') return decodeFields((v as { fields?: Fields }).fields ?? {})
  if (type === 'arrayValue') return ((v as { values?: Record<string, unknown>[] }).values ?? []).map(decode)
  if (type === 'integerValue') return Number(v)
  if (type === 'nullValue') return null
  return v
}

type Fields = Record<string, Record<string, unknown>>
export const decodeFields = (fields: Fields): Record<string, unknown> =>
  Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decode(value)]))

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
