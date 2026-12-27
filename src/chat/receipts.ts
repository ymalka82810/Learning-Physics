import { deleteField, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { db } from '../shared/firebase'
import type { Time } from '../shared/types'
import type { ChatPlace } from './chat'

/*
 * מתי הודעות הגיעו לכל אחד ומתי קרא אותן. לכל שיחה מסמך אחד, ובו שדה לכל אדם.
 * לא נשמרת שורה לכל הודעה, כי זה היה אוכל את מכסת הכתיבות: בכל פעם נשמר ״עד איזו הודעה״ ו״מתי״,
 * וכך אפשר לדעת על כל הודעה מתי לראשונה הגיעה או נקראה.
 */

/** מהזמן של ההודעה האחרונה שכוסתה (באלפיות שנייה) אל הרגע שזה קרה */
export type Marks = Record<string, Time>
export interface Receipt {
  name: string
  /** הגיעה למכשיר, בלי שנפתח הצ'אט */
  got?: Marks
  read?: Marks
}
export type Receipts = Record<string, Receipt>
export type MarkKind = 'got' | 'read'

/** כמה סימונים מכל סוג נשמרים לאדם בשיחה. מה שישן מזה מקבל את הזמן של הסימון הישן ביותר שנשאר */
export const KEEP_MARKS = 30

export const receiptsPath = ({ classId, uid }: ChatPlace) => `classes/${classId}/receipts/${uid ?? 'class'}`

/** מתי לראשונה כוסתה הודעה שנשלחה ב־at. undefined: עוד לא. null: הסימון עוד בדרך לשרת */
export function firstAt(marks: Marks | undefined, at: number): Time | undefined {
  let best: string | undefined
  for (const key in marks) if (Number(key) >= at && (best === undefined || Number(key) < Number(best))) best = key
  return best === undefined ? undefined : marks![best]
}

export interface Seen {
  uid: string
  name: string
  got: Time
  read: Time | undefined
}

/** מי קיבל את ההודעה שנשלחה ב־at, ומי גם קרא. בלי מי ששלח אותה */
export function seenBy(receipts: Receipts, at: number, sender: string): Seen[] {
  return Object.entries(receipts).flatMap(([uid, r]) => {
    if (uid === sender) return []
    const read = firstAt(r.read, at)
    // מי שקרא בלי שנרשם קודם שהגיעה: הגיעה כשקרא
    const got = firstAt(r.got, at)
    const arrived = got !== undefined && (read === undefined || (got !== null && (read === null || got.toMillis() < read.toMillis()))) ? got : read
    return arrived === undefined ? [] : [{ uid, name: r.name, got: arrived, read }]
  })
}

/** בשיחה פרטית יש שני צדדים: הודעה של מורה מגיעה לתלמיד, ומורה נוסף לא נספר */
export function recipients(receipts: Receipts, place: ChatPlace, m: { uid: string; fromAdmin: boolean }, at: number) {
  const all = seenBy(receipts, at, m.uid)
  return place.uid && m.fromAdmin ? all.filter((p) => p.uid === place.uid) : all
}

/** המפתחות לשמור, ואלה למחוק כדי לא לעבור את KEEP_MARKS */
export function addKey(keys: number[], upTo: number) {
  const all = [...keys, upTo].sort((a, b) => a - b)
  return { keep: all.slice(-KEEP_MARKS), drop: all.slice(0, -KEEP_MARKS) }
}

/** מה שהמכשיר הזה כבר סימן, כדי לא לכתוב פעמיים */
function written(key: string): number[] {
  try {
    const found: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(found) ? found.filter((n): n is number => typeof n === 'number') : []
  } catch {
    return []
  }
}

/** רושם שכל ההודעות עד upTo הגיעו אליי, או שקראתי אותן */
export function markReceipt({ user, profile }: Session, place: ChatPlace, kind: MarkKind, upTo: number) {
  const path = receiptsPath(place)
  const key = `receipt:${kind}:${user.uid}:${path}`
  const keys = written(key)
  const last = Math.max(0, ...keys, ...(kind === 'got' ? written(`receipt:read:${user.uid}:${path}`) : []))
  if (!upTo || upTo <= last) return
  const { keep, drop } = addKey(keys, upTo)
  localStorage.setItem(key, JSON.stringify(keep))
  const marks = Object.fromEntries([[upTo, serverTimestamp()], ...drop.map((k) => [k, deleteField()])])
  setDoc(doc(db, path), { [user.uid]: { name: profile.name, [kind]: marks } }, { merge: true }).catch((e) => {
    localStorage.setItem(key, JSON.stringify(keys))
    console.warn(e)
  })
}

/** מוחק את הסימונים שלי משיחה */
export async function deleteMyReceipts(place: ChatPlace, uid: string) {
  await updateDoc(doc(db, receiptsPath(place)), { [uid]: deleteField() }).catch((e: { code?: string }) => {
    // אין מסמך, או שכבר יצאו מהכיתה
    if (e.code !== 'not-found' && e.code !== 'permission-denied') throw e
  })
}

/** on: האם להתחבר. null עד שנטען */
export function useReceipts(place: ChatPlace, on: boolean) {
  const path = receiptsPath(place)
  const [receipts, setReceipts] = useState<Receipts | null>(null)
  useEffect(() => {
    if (!on) return
    return onSnapshot(
      doc(db, path),
      (s) => setReceipts((s.data() ?? {}) as Receipts),
      (e) => (console.warn(e), setReceipts({})),
    )
  }, [path, on])
  return receipts
}
