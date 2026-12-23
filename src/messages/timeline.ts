import type { AttachedQuestion, Inquiry, Profile, Reply, Time } from '../shared/types'

/*
 * במסד כל פנייה נשמרת לחוד, עם התשובות שלה. במסך כל אדם הוא שיחה אחת עם צוות האתר,
 * וכאן מחברים את הפניות שלו לפי הזמן.
 */
export interface SiteMessage {
  id: string
  uid: string
  name: string
  fromAdmin: boolean
  text: string
  at: Time
  question: AttachedQuestion | null
  device: string | null
}

const time = (at: Time) => at?.toMillis() ?? Infinity

export function timeline(inquiries: Inquiry[], replies: Record<string, Reply[]>): SiteMessage[] {
  return inquiries
    .flatMap((i): SiteMessage[] => [
      {
        id: i.id,
        // פנייה שמנהל פתח היא הודעה ממנו
        uid: i.from?.uid ?? i.uid,
        name: i.from?.name ?? i.name,
        fromAdmin: !!i.from,
        text: i.text,
        at: i.createdAt,
        question: i.question,
        device: i.device,
      },
      ...(replies[i.id] ?? []).map((r) => ({ ...r, id: `${i.id}/${r.id}`, question: null, device: null })),
    ])
    .sort((a, b) => time(a.at) - time(b.at))
}

export interface SitePerson {
  uid: string
  name: string
  /** יש הודעה שלו שעוד לא ענו עליה */
  waiting: boolean
  /** יש הודעה שלו שהמנהל הזה עוד לא ראה */
  unread: boolean
  at: Time
  /** ההתחלה של הפנייה שעודכנה אחרונה */
  about: string
}

/** המפתח ב־chatSeen שבפרופיל: מתי המנהל פתח את השיחה עם האדם הזה */
export const siteSeenKey = (uid: string) => `site_${uid}`

const isUnseen = (i: Inquiry, seen: Profile['chatSeen']) => {
  const at = seen?.[siteSeenKey(i.uid)]
  // null הוא שמירה שעוד בדרך, כלומר ראו עכשיו
  return i.status !== 'answered' && at !== null && time(i.updatedAt) > (at?.toMillis() ?? 0)
}

/** שורה לכל אדם ברשימה של המנהל. inbox ממוין מהחדשה לישנה. מי שמחכה לתשובה ראשון. */
export function people(inbox: Inquiry[], seen?: Profile['chatSeen']): SitePerson[] {
  const found = new Map<string, SitePerson>()
  for (const i of inbox) {
    const person = found.get(i.uid) ?? { uid: i.uid, name: i.name, waiting: false, unread: false, at: i.updatedAt, about: i.text }
    person.waiting ||= i.status !== 'answered'
    person.unread ||= isUnseen(i, seen)
    found.set(i.uid, person)
  }
  return [...found.values()].sort((a, b) => Number(b.waiting) - Number(a.waiting) || time(b.at) - time(a.at))
}
