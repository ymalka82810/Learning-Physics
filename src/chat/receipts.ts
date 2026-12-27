import { collection, deleteField, doc, getDoc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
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

/**
 * הסימון ליד ההודעה: שני ויים כשהגיעה לכל מי שצריך, וכחולים כשכולם קראו.
 * who: מי צריך. רשימה ריקה: מספיק אחד (מורה כלשהו, בשיחה פרטית). null: עוד לא ידוע
 */
export function tickOf(found: Seen[], who: string[] | null): 'got' | 'read' | undefined {
  if (!who) return undefined
  if (who.length === 0) return found.some((p) => p.read !== undefined) ? 'read' : found.length > 0 ? 'got' : undefined
  const by = new Map(found.map((p) => [p.uid, p]))
  if (!who.every((uid) => by.has(uid))) return undefined
  return who.every((uid) => by.get(uid)!.read !== undefined) ? 'read' : 'got'
}

export interface Classmate {
  uid: string
  name: string
}

/** תלמידי הכיתה. נטענים פעם ביום ונשמרים במכשיר, כדי לא לקרוא את כל הכיתה בכל כניסה לצ'אט. null: עוד לא */
export function useClassmates(classId: string, me: string, on: boolean) {
  const [list, setList] = useState<Classmate[] | null>(null)
  useEffect(() => {
    if (!on) return
    let active = true
    const key = `classmates:${me}:${classId}`
    const today = new Date().toDateString()
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { day: string; list: Classmate[] } | null
      if (saved?.day === today) return setList(saved.list)
    } catch {
      // שמירה פגומה: טוענים מחדש
    }
    getDocs(collection(db, 'classes', classId, 'players')).then((cards) => {
      const found = cards.docs.map((c) => ({ uid: c.id, name: String(c.data().name) }))
      // תשובה מהזיכרון בלי רשת יכולה להיות חלקית, ולכן לא נשמרת
      if (!cards.metadata.fromCache) localStorage.setItem(key, JSON.stringify({ day: today, list: found }))
      if (active) setList(found)
    }, console.warn)
    return () => {
      active = false
    }
  }, [classId, me, on])
  return list
}

/** כל כמה זמן בודקים שוב בצ'אט הכיתתי, כשמחכים לסימון על הודעה טרייה */
const POLL = 20_000

/**
 * הסימונים של הצ'אט הכיתתי, בשביל הוויים על ההודעות שלי. לא מאזינים: עם כיתה גדולה כל קריאה של כל אחד
 * הייתה מורדת אצל כל מי שהצ'אט פתוח לו, וזה היה אוכל את מכסת הקריאות. בודקים בכניסה, ואם fresh גם מדי פעם.
 */
export function useCheckedReceipts(place: ChatPlace, on: boolean, fresh: boolean) {
  const path = receiptsPath(place)
  const [receipts, setReceipts] = useState<Receipts | null>(null)
  useEffect(() => {
    if (!on) return
    let active = true
    const load = () => {
      if (document.hidden) return
      getDoc(doc(db, path)).then((s) => active && setReceipts((s.data() ?? {}) as Receipts), console.warn)
    }
    load()
    const timer = fresh ? window.setInterval(load, POLL) : 0
    document.addEventListener('visibilitychange', load)
    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [path, on, fresh])
  return receipts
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
