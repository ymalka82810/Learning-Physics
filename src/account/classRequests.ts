import { collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { newCode } from '../admin/data'
import { tell } from '../push/push'
import { db } from '../shared/firebase'
import type { ClassRequest, Profile, SavedRole } from '../shared/types'
import { readRole } from './session'

const requestRef = (uid: string) => doc(db, 'classRequests', uid)

/** בקשה לפתוח כיתה. מנהל האתר מאשר, ומי שביקש נעשה המורה שלה */
export const askForClass = (uid: string, profile: Profile, className: string) =>
  setDoc(requestRef(uid), {
    className: className.trim(),
    name: profile.name,
    email: profile.email,
    photo: profile.photo,
    status: 'waiting',
    at: serverTimestamp(),
  })

export const cancelClassRequest = (uid: string) => deleteDoc(requestRef(uid))

/** הבקשה של המשתמש עצמו. undefined בזמן הטעינה, null כשאין */
export function useMyClassRequest(uid: string) {
  const [request, setRequest] = useState<ClassRequest | null | undefined>(undefined)
  useEffect(
    () =>
      onSnapshot(
        requestRef(uid),
        (s) => setRequest(s.exists() ? (s.data() as ClassRequest) : null),
        (e) => {
          console.error(e)
          setRequest(null)
        },
      ),
    [uid],
  )
  return request
}

/** כל הבקשות שמחכות, למנהל האתר */
export function useClassRequests() {
  const [requests, setRequests] = useState<ClassRequest[]>([])
  useEffect(
    () =>
      onSnapshot(
        collection(db, 'classRequests'),
        (found) => setRequests(found.docs.map((d) => ({ ...(d.data() as ClassRequest), uid: d.id })).filter((r) => r.status === 'waiting')),
        console.error,
      ),
    [],
  )
  return requests
}

/** פותח את הכיתה, ממנה את מי שביקש למורה שלה ומוחק את הבקשה, הכול בפעולה אחת */
export async function approveClassRequest(request: ClassRequest) {
  const uid = request.uid!
  const classRef = doc(collection(db, 'classes'))
  const role = readRole((await getDoc(doc(db, 'roles', uid))).data() as SavedRole | undefined)
  const batch = writeBatch(db)
  batch.set(classRef, { name: request.className, teacher: request.name, createdAt: serverTimestamp() })
  batch.set(doc(db, 'classCodes', newCode()), { classId: classRef.id, className: request.className })
  batch.set(doc(db, 'roles', uid), { role: 'class', classIds: [...(role?.classIds ?? []), classRef.id] })
  batch.delete(requestRef(uid))
  await batch.commit()
  tell({ action: 'manager', uid })
}

export const rejectClassRequest = (request: ClassRequest) => updateDoc(requestRef(request.uid!), { status: 'rejected' })

/** כיתה מלפני שהיו בקשות, בלי מורה: מנהל האתר נעשה המורה שלה */
export async function claimOldClass(uid: string, classId: string) {
  const role = readRole((await getDoc(doc(db, 'roles', uid))).data() as SavedRole | undefined)
  await setDoc(doc(db, 'roles', uid), { role: 'class', classIds: [...(role?.classIds ?? []), classId] })
  tell({ action: 'manager', uid })
}
