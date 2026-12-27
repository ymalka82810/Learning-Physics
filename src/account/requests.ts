import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { tell } from '../push/push'
import { db } from '../shared/firebase'
import type { JoinRequest, Profile, Role } from '../shared/types'
import { normalizeCode } from './classes'

const requestRef = (uid: string) => doc(db, 'joinRequests', uid)

/**
 * מה שקורה כשפותחים קישור הזמנה: מבקשים להצטרף, ומנהל הכיתה מאשר.
 * מנהל של הכיתה עצמה נכנס מיד. 'invalid' פירושו שהקישור לא פעיל.
 */
export async function askToJoin(uid: string, profile: Profile, role: Role | null, rawCode: string): Promise<'invalid' | 'asked' | 'joined'> {
  const code = normalizeCode(rawCode)
  if (!/^[A-Z0-9]{6,20}$/.test(code)) return 'invalid'
  const found = await getDoc(doc(db, 'classCodes', code))
  if (!found.exists()) return 'invalid'
  const { classId, className } = found.data() as { classId: string; className: string }
  if (role?.classIds.includes(classId)) {
    await updateDoc(doc(db, 'users', uid), { classId, joinCode: code })
    return 'joined'
  }
  const before = (await getDoc(requestRef(uid))).data() as JoinRequest | undefined
  // בקשה שכבר ממתינה, או שנדחתה, לאותה כיתה: לא שולחים שוב
  if (before?.classId === classId) return 'asked'
  await setDoc(requestRef(uid), {
    classId,
    className,
    code,
    name: profile.name,
    email: profile.email,
    photo: profile.photo,
    status: 'waiting',
    at: serverTimestamp(),
  })
  tell({ action: 'join' })
  return 'asked'
}

export const cancelRequest = (uid: string) => deleteDoc(requestRef(uid))

/** הבקשה של המשתמש עצמו. undefined בזמן הטעינה, null כשאין. */
export function useMyRequest(uid: string) {
  const [request, setRequest] = useState<JoinRequest | null | undefined>(undefined)
  useEffect(
    () =>
      onSnapshot(
        requestRef(uid),
        (s) => setRequest(s.exists() ? (s.data() as JoinRequest) : null),
        (e) => {
          console.error(e)
          setRequest(null)
        },
      ),
    [uid],
  )
  return request
}

/** כל הבקשות לכיתות שמנהלים, מהישנה לחדשה. למי שלא מנהל אין. */
export function useJoinRequests(role: Role | null) {
  const [requests, setRequests] = useState<JoinRequest[]>([])
  const key = role ? role.classIds.join() : ''
  useEffect(() => {
    setRequests([])
    if (!role) return
    const all = collection(db, 'joinRequests')
    return onSnapshot(
      query(all, where('classId', 'in', role.classIds)),
      (found) =>
        setRequests(
          found.docs
            .map((d) => ({ ...(d.data() as JoinRequest), uid: d.id }))
            .sort((a, b) => (a.at?.toMillis() ?? Infinity) - (b.at?.toMillis() ?? Infinity)),
        ),
      console.error,
    )
  }, [key])
  return requests
}

export const RequestsContext = createContext<JoinRequest[]>([])
export const useRequests = () => useContext(RequestsContext)
/** הבקשות שמחכות למנהל, בכל הכיתות שלו */
export const useWaiting = () => useRequests().filter((r) => r.status === 'waiting')

export async function approveRequest(request: JoinRequest) {
  const batch = writeBatch(db)
  batch.update(doc(db, 'users', request.uid!), { classId: request.classId, joinCode: request.code })
  batch.delete(requestRef(request.uid!))
  await batch.commit()
  tell({ action: 'approved', uid: request.uid! })
}

/** כמה אישורים נשלחים יחד. לא בכתיבה אחת, כי לכללי האבטחה יש מכסה לכל כתיבה מרוכזת */
const TOGETHER = 10

/** מאשר את כולם. מי שנכשל נשאר ברשימת הממתינים, והשאר מאושרים */
export async function approveAll(requests: readonly JoinRequest[]) {
  let failed: unknown
  for (let i = 0; i < requests.length; i += TOGETHER) {
    const done = await Promise.allSettled(requests.slice(i, i + TOGETHER).map(approveRequest))
    for (const one of done) if (one.status === 'rejected') failed ??= one.reason
  }
  if (failed) throw failed
}

export const rejectRequest = (request: JoinRequest) => updateDoc(requestRef(request.uid!), { status: 'rejected' })
