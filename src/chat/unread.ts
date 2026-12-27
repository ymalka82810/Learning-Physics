import { collection, doc, FieldPath, limitToLast, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { db } from '../shared/firebase'
import { isExpired } from './expiry'
import { siteSeenKey } from '../messages/timeline'
import type { Profile, Time } from '../shared/types'
import { markReceipt } from './receipts'
import { mentionsMe } from './mentions'
import { isFromOtherSide, isTeacher, seenKey, sweepExpired, type ChatPlace, type Message } from './chat'

/** יותר מזה לא סופרים, כדי לא לקרוא מאות הודעות בכל כניסה */
const MOST = 20

/** השיחה הפרטית של תלמיד: מי כתב בה אחרון ומתי */
export interface Thread {
  uid: string
  name: string
  fromAdmin: boolean
  at: Time
}

/** מתי השיחה נקראה לאחרונה. null בפרופיל הוא שמירה שעוד בדרך, כלומר עכשיו. */
export function seenAt(seen: Profile['chatSeen'], key: string) {
  const time = seen?.[key]
  return time === undefined ? 0 : (time?.toMillis() ?? Date.now())
}

/** מחכה לי: הצד השני כתב אחרון, ועוד לא ראיתי */
export const isWaiting = (thread: Thread, asTeacher: boolean, seen: number) =>
  thread.fromAdmin !== asTeacher && (thread.at?.toMillis() ?? Infinity) > seen

export const markSiteSeen = (uid: string, of: string) =>
  updateDoc(doc(db, 'users', uid), new FieldPath('chatSeen', siteSeenKey(of)), serverTimestamp())

export const markChatSeen = (uid: string, place: ChatPlace) =>
  updateDoc(doc(db, 'users', uid), new FieldPath('chatSeen', seenKey(place)), serverTimestamp())

export interface ChatNews {
  /** כמה הודעות חדשות בצ'אט של כל כיתה */
  room: Record<string, number>
  /** הכיתות שבצ'אט שלהן תייגו אותי בהודעה שעוד לא קראתי */
  tagged: Record<string, boolean>
  /** השיחות הפרטיות שמחכות בכל כיתה, לפי תלמיד */
  waiting: Record<string, string[]>
  /** השיחות הפרטיות בכל כיתה. אצל תלמיד רק שלו */
  threads: Record<string, Thread[]>
  total: number
}
const NONE: ChatNews = { room: {}, tagged: {}, waiting: {}, threads: {}, total: 0 }
export const ChatNewsContext = createContext<ChatNews>(NONE)
export const useChatNews = () => useContext(ChatNewsContext)

/** הכיתות שהמשתמש מנהל או שייך אליהן */
export function useClassIds({ role, profile }: Session) {
  return [...new Set([...(role?.role === 'class' ? role.classIds : []), ...(profile.classId ? [profile.classId] : [])])].sort()
}

/** כמה מחכים לפני שרושמים ״נמסרה״: אם הצ'אט פתוח, ״נקרא״ נרשם קודם וחוסך כתיבה */
const SETTLE = 4000

/** מה חדש בכל הצ'אטים. מופעל פעם אחת, כל עוד מחוברים. */
export function useAllChatNews(session: Session): ChatNews {
  const { user, profile } = session
  const { uid } = user
  const classIds = useClassIds(session)
  const [room, setRoom] = useState<Record<string, number>>({})
  const [tagged, setTagged] = useState<Record<string, boolean>>({})
  const [threads, setThreads] = useState<Record<string, Thread[]>>({})

  /** עד איזו הודעה הגיע אליי משהו שעוד לא קראתי, בכל צ'אט כיתתי */
  const [arrived, setArrived] = useState<Record<string, number>>({})

  const seenRooms = classIds.map((id) => `${id}:${isTeacher(session, id)}:${profile.chatSeen?.[id] === null ? 'now' : seenAt(profile.chatSeen, id)}`).join()
  useEffect(() => {
    const stops = classIds.map((id) => {
      const since = seenAt(profile.chatSeen, id)
      return onSnapshot(
        // האחרונות, כדי שתיוג לא ייפול מחוץ למה שנקרא
        query(collection(db, 'classes', id, 'chat'), where('at', '>', new Date(since)), orderBy('at'), limitToLast(MOST)),
        (s) => {
          const teaches = isTeacher(session, id)
          // תמונה שפגה לא מוצגת בצ'אט, ולכן גם לא נספרת
          const fresh = s.docs.map((d) => d.data() as Message).filter((m) => isFromOtherSide(m, { classId: id }, uid, teaches) && !isExpired(m.kind, m.at?.toMillis()))
          setRoom((old) => ({ ...old, [id]: fresh.length }))
          setTagged((old) => ({ ...old, [id]: fresh.some((m) => mentionsMe(m.mentions, uid, teaches)) }))
          setArrived((old) => ({ ...old, [id]: Math.max(0, ...fresh.map((m) => m.at?.toMillis() ?? 0)) }))
        },
        console.error,
      )
    })
    return () => stops.forEach((stop) => stop())
    // seenRooms מכיל את הכיתות ואת מה שכבר נקרא בכל אחת
  }, [uid, seenRooms])

  const rooms = classIds.map((id) => `${id}:${isTeacher(session, id)}`).join()
  useEffect(() => {
    const stops = classIds.map((id) => {
      const all = collection(db, 'classes', id, 'private')
      const save = (list: Thread[]) => setThreads((old) => ({ ...old, [id]: list }))
      return isTeacher(session, id)
        ? onSnapshot(all, (s) => save(s.docs.map((d) => ({ uid: d.id, ...d.data() }) as Thread)), console.error)
        : onSnapshot(doc(all, uid), (d) => save(d.exists() ? [{ uid, ...d.data() } as Thread] : []), console.error)
    })
    return () => stops.forEach((stop) => stop())
  }, [uid, rooms])

  // מוחקים תמונות והקלטות שפגו, גם בשיחות שלא פותחים. כל כמה זמן: sweepEvery
  const places = classIds
    .flatMap((id) => [
      ...(profile.classId === id || isTeacher(session, id) ? [{ classId: id }] : []),
      ...(threads[id] ?? []).map((t) => ({ classId: id, uid: t.uid })),
    ])
  const sweepKeys = places.map(seenKey).join()
  useEffect(() => {
    for (const place of places) sweepExpired(place, isTeacher(session, place.classId)).catch(console.warn)
  }, [sweepKeys])

  // רק הכיתות של עכשיו: אחרי יציאה מכיתה נשארים כאן מספרים ישנים שלה
  const news: ChatNews = { room: {}, tagged: {}, waiting: {}, threads: {}, total: 0 }
  for (const id of classIds) {
    news.room[id] = room[id] ?? 0
    news.tagged[id] = news.room[id] > 0 && !!tagged[id]
    news.threads[id] = threads[id] ?? []
    news.waiting[id] = news.threads[id]
      .filter((t) => isWaiting(t, isTeacher(session, id), seenAt(profile.chatSeen, seenKey({ classId: id, uid: t.uid }))))
      .map((t) => t.uid)
    news.total += news.room[id] + news.waiting[id].length
  }

  // ״נמסרה״: האתר פתוח וההודעה הגיעה אליו
  const unreadUpTo = classIds.flatMap((id) => [
    ...(news.room[id]! > 0 ? [{ place: { classId: id } as ChatPlace, upTo: arrived[id] ?? 0 }] : []),
    ...news.threads[id]!.filter((t) => news.waiting[id]!.includes(t.uid)).map((t) => ({ place: { classId: id, uid: t.uid } as ChatPlace, upTo: t.at?.toMillis() ?? 0 })),
  ])
  const arrivedKeys = unreadUpTo.map((u) => `${seenKey(u.place)}:${u.upTo}`).join()
  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const { place, upTo } of unreadUpTo) markReceipt(session, place, 'got', upTo)
    }, SETTLE)
    return () => window.clearTimeout(timer)
  }, [uid, arrivedKeys])
  return news
}
