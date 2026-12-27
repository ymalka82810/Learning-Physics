import {
  Bytes,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { tell } from '../push/push'
import { db } from '../shared/firebase'
import { errorText } from '../shared/errors'
import type { HelpQuestion } from '../help/help'
import type { Profile, Time } from '../shared/types'
import { isExpired, isSweepDue, sweepEvery } from './expiry'
import { keepFile, type ChatFile } from './files'
import type { Mentions } from './mentions'
import { deleteMyReactions, type Reactions } from './reactionData'
import { deleteMyReceipts, receiptsPath } from './receipts'

/** צ'אט של כיתה שלמה, או שיחה פרטית של תלמיד אחד עם מנהלי הכיתה */
export interface ChatPlace {
  classId: string
  /** התלמיד, בשיחה פרטית בלבד */
  uid?: string
}

interface Common {
  id: string
  uid: string
  name: string
  fromAdmin: boolean
  text: string
  at: Time
  /** המזהה של ההודעה שהגיבו עליה. הציטוט נטען ממנה, ולכן מה שנערך או נמחק לא נשאר בו */
  reply?: string
  edited?: true
  /** את מי תייגו, בצ'אט הכיתתי בלבד */
  mentions?: Mentions
  /** מי הגיב באימוג'י, לפי מזהה */
  reactions?: Reactions
  /** עוד לא הגיעה לשרת */
  pending: boolean
}
export type Message = Common &
  (
    | { kind: 'text' }
    /** size הוא הרוחב והגובה, כדי לשמור לתמונה מקום לפני שהיא נטענת */
    | { kind: 'image'; size: [number, number] }
    | { kind: 'voice'; seconds: number }
    /** text הוא השאלה */
    | { kind: 'poll'; options: string[]; closed: boolean }
    /** קישור עזרה. text הוא מה שהתלמיד הוסיף, ויכול להיות ריק */
    | { kind: 'question'; question: HelpQuestion }
  )

export interface Vote {
  uid: string
  name: string
  choice: number
}

export type Draft =
  | { kind: 'text'; text: string }
  | { kind: 'image'; text: string; file: ChatFile; size: [number, number] }
  | { kind: 'voice'; file: ChatFile; seconds: number }
  | { kind: 'poll'; text: string; options: string[] }
  | { kind: 'question'; text: string; question: HelpQuestion }

const PAGE = 40

const roomPath = ({ classId, uid }: ChatPlace) => (uid ? `classes/${classId}/private/${uid}/chat` : `classes/${classId}/chat`)
/** הכתובת של השיחה באתר, אחרי #/ */
export const chatRoute = ({ classId, uid }: ChatPlace) => (uid ? `messages/private/${classId}/${uid}` : `messages/chat/${classId}`)
export const messagePath = (place: ChatPlace, id: string) => `${roomPath(place)}/${id}`
/** הקובץ נשמר בנפרד מההודעה, כדי שרשימת ההודעות תישאר קלה */
export const filePath = (place: ChatPlace, id: string) => `${messagePath(place, id)}/files/file`
/** השם של השיחה ברשימת ״מה כבר ראיתי״ שבפרופיל */
export const seenKey = ({ classId, uid }: ChatPlace) => (uid ? `${classId}_${uid}` : classId)

/** כל הכיתות שהמשתמש פתח בהן צ'אט, גם אם כבר יצא מהן */
export const chatClassIds = ({ chatSeen }: Profile) => [...new Set(Object.keys(chatSeen ?? {}).map((key) => key.split('_')[0]!))].filter((id) => id !== 'site' && id !== 'tasks')

/** ההודעות האחרונות, מהישנה לחדשה. more טוען עוד אחורה, ו־null אומר שאין יותר. */
export function useMessages(place: ChatPlace) {
  const path = roomPath(place)
  const [count, setCount] = useState(PAGE)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** כמה הגיעו מהמסד, כולל מה שפג */
  const [total, setTotal] = useState(0)
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, path), orderBy('at', 'desc'), limit(count)),
        { includeMetadataChanges: true },
        (s) => (
          setTotal(s.size),
          setMessages(
            s.docs
              .map((d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id, pending: d.metadata.hasPendingWrites }) as Message)
              // מה שפג לא מוצג, גם אם עוד לא נמחק
              .filter((m) => !isExpired(m.kind, m.at?.toMillis()))
              .reverse(),
          )
        ),
        (e) => setError(errorText(e)),
      ),
    [path, count],
  )
  return { messages, error, more: total >= count ? () => setCount(count + PAGE) : null }
}

/** ההודעה האחרונה בשיחה, לשורה שברשימה. null: עוד לא נטענה, או שאין. */
export function useLastMessage(place: ChatPlace) {
  const path = roomPath(place)
  const [last, setLast] = useState<Message | null>(null)
  useEffect(
    () =>
      onSnapshot(
        // כמה אחרונות, כי תמונה או הקלטה שפגו לא מוצגות
        query(collection(db, path), orderBy('at', 'desc'), limit(5)),
        (s) =>
          setLast(
            s.docs
              .map((d) => ({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id, pending: d.metadata.hasPendingWrites }) as Message)
              .find((m) => !isExpired(m.kind, m.at?.toMillis())) ?? null,
          ),
        console.error,
      ),
    [path],
  )
  return last
}

/** איך הודעה נראית בשורה אחת */
export function previewText(m: Message) {
  if (m.kind === 'image') return m.text || 'תמונה'
  if (m.kind === 'voice') return 'הודעה קולית'
  if (m.kind === 'question') return m.text || 'קישור עזרה לשאלה'
  return m.text
}

/**
 * ההודעה שלי, כלומר בצד שלי. מנהל האתר כותב מאותו חשבון גם כמורה וגם כתלמיד,
 * ולכן לא מספיק מי כתב: הודעה שנכתבה בתפקיד השני נראית כמו של מישהו אחר.
 */
export const isMine = (m: Pick<Message, 'uid' | 'fromAdmin'>, me: string, asTeacher: boolean) => m.uid === me && m.fromAdmin === asTeacher

/** הודעה מהצד השני, כלומר כזאת שצפייה בה מסמנת שנקראה. בשיחה פרטית הצדדים הם תלמיד ומורים. */
export const isFromOtherSide = (m: Pick<Message, 'uid' | 'fromAdmin'>, place: ChatPlace, me: string, asTeacher: boolean) =>
  place.uid ? m.fromAdmin !== asTeacher : !isMine(m, me, asTeacher)

/** מנהל של הכיתה הזאת. בשיחה פרטית זה גם מה שמבדיל בין שני הצדדים. */
export const isTeacher = ({ role }: Pick<Session, 'role'>, classId: string) =>
  role !== null && role.classIds.includes(classId)

/** ההודעה מופיעה מיד אצל הכותב, וההבטחה מסתיימת כשהיא נשמרה בשרת. studentName: שם התלמיד בשיחה פרטית. */
export async function send(session: Session, place: ChatPlace, draft: Draft, studentName: string, reply?: string, mentions?: Mentions) {
  const { user, profile } = session
  // לפי מה שמוצג: מנהל האתר שבמצב תלמיד כותב כתלמיד, בלי תג ״מורה״
  const fromAdmin = isTeacher(session, place.classId)
  const ref = doc(collection(db, roomPath(place)))
  const batch = writeBatch(db)
  const message = {
    uid: user.uid,
    name: profile.name,
    fromAdmin,
    kind: draft.kind,
    text: draft.kind === 'voice' ? '' : draft.text.trim(),
    at: serverTimestamp(),
    ...(reply && { reply }),
    ...(mentions && !place.uid && { mentions }),
  }
  if (draft.kind === 'text') batch.set(ref, message)
  else if (draft.kind === 'image') batch.set(ref, { ...message, size: draft.size })
  else if (draft.kind === 'question') batch.set(ref, { ...message, question: draft.question })
  else if (draft.kind === 'voice') batch.set(ref, { ...message, seconds: draft.seconds })
  else batch.set(ref, { ...message, options: draft.options.map((o) => o.trim()), closed: false })
  if ('file' in draft) {
    const path = filePath(place, ref.id)
    keepFile(path, draft.file)
    batch.set(doc(db, path), { type: draft.file.type, data: Bytes.fromUint8Array(draft.file.data) })
  }
  if (place.uid) batch.set(doc(db, `classes/${place.classId}/private/${place.uid}`), { name: studentName, fromAdmin, at: serverTimestamp() })
  await batch.commit()
  tell({ action: 'chat', ...place, id: ref.id })
}

/**
 * מוחק מהמסד תמונות והקלטות שעברו שבועיים. אין שרת שעושה את זה, ולכן עושה את זה מי שנכנס לאתר.
 * הבדיקה קוראת את כל התמונות וההקלטות שבשיחה, ולכן לא בכל כניסה (sweepEvery).
 */
export async function sweepExpired(place: ChatPlace, teacher: boolean) {
  const key = `swept:${seenKey(place)}`
  const last = Date.parse(localStorage.getItem(key) ?? '')
  const today = new Date().toDateString()
  if (!isSweepDue(last, Date.parse(today), sweepEvery(place, teacher))) return
  // לפי הסוג בלבד, ואת הגיל בודקים כאן, כדי שלא יהיה צורך באינדקס
  const files = await getDocs(query(collection(db, roomPath(place)), where('kind', 'in', ['image', 'voice'])))
  for (const d of files.docs) {
    const m = d.data()
    // אולי מישהו אחר מחק באותו רגע, וזה תקין
    if (isExpired(m.kind, m.at?.toMillis())) await removeAt(d.ref, m.kind as Message['kind']).catch(console.warn)
  }
  localStorage.setItem(key, today)
}

async function removeAt(ref: DocumentReference, kind: Message['kind']) {
  if (kind === 'poll') for (const vote of (await getDocs(collection(ref, 'votes'))).docs) await deleteDoc(vote.ref)
  const batch = writeBatch(db)
  if (kind === 'image' || kind === 'voice') batch.delete(doc(ref, 'files', 'file'))
  batch.delete(ref)
  await batch.commit()
}
export const removeMessage = (place: ChatPlace, message: Message) => removeAt(doc(db, messagePath(place, message.id)), message.kind)

export const editMessage = (place: ChatPlace, id: string, text: string) => updateDoc(doc(db, messagePath(place, id)), { text: text.trim(), edited: true })

/** ההודעה שציטטו, כשהיא לא בין אלה שכבר נטענו. undefined: עוד נטענת, null: נמחקה */
export function useQuoted(path: string, known: Message | undefined) {
  const [found, setFound] = useState<Message | null>()
  const missing = !known
  useEffect(() => {
    if (!missing) return
    return onSnapshot(
      doc(db, path),
      (s) => {
        const m = s.exists() ? ({ ...s.data(), id: s.id, pending: false } as Message) : null
        setFound(m && !isExpired(m.kind, m.at?.toMillis()) ? m : null)
      },
      (e) => (console.error(e), setFound(null)),
    )
  }, [path, missing])
  return known ?? found
}

export function useVotes(path: string, on: boolean) {
  const [votes, setVotes] = useState<Vote[] | null>(null)
  useEffect(() => {
    if (!on) return
    return onSnapshot(
      collection(db, path, 'votes'),
      (s) => setVotes(s.docs.map((d) => ({ uid: d.id, ...d.data() }) as Vote)),
      console.error,
    )
  }, [path, on])
  return votes
}
export const vote = ({ user, profile }: Session, path: string, choice: number) =>
  setDoc(doc(db, path, 'votes', user.uid), { name: profile.name, choice })
export const unvote = ({ user }: Session, path: string) => deleteDoc(doc(db, path, 'votes', user.uid))
export const closePoll = (path: string, closed: boolean) => updateDoc(doc(db, path), { closed })

/** מוחק את מה שהמשתמש השאיר על הודעות של אחרים: הצבעות, תגובות וסימוני קריאה. רק חבר בכיתה ניגש אליהם, ולכן לפני היציאה ממנה. */
export async function deleteMyMarks(classId: string, uid: string) {
  await deleteMyReceipts({ classId }, uid)
  await deleteMyReactions(roomPath({ classId }), uid).catch((e: { code?: string }) => {
    if (e.code !== 'permission-denied') throw e
  })
  const polls = await getDocs(query(collection(db, roomPath({ classId })), where('kind', '==', 'poll'))).catch((e: { code?: string }) => {
    // מכיתה שכבר יצאו ממנה ההצבעות נמחקו ביציאה, וכבר אין גישה לסקרים שלה
    if (e.code === 'permission-denied') return { docs: [] }
    throw e
  })
  await Promise.all(polls.docs.map((p) => deleteDoc(doc(p.ref, 'votes', uid))))
}

/** כל הצ'אט של כיתה: של כולם, וכל השיחות הפרטיות. למחיקת כיתה. */
export async function deleteClassChat(classId: string) {
  const threads = await getDocs(collection(db, `classes/${classId}/private`))
  const rooms: ChatPlace[] = [{ classId }, ...threads.docs.map((t) => ({ classId, uid: t.id }))]
  for (const place of rooms)
    for (const m of (await getDocs(collection(db, roomPath(place)))).docs) await removeAt(m.ref, m.data().kind as Message['kind'])
  for (const place of rooms) await deleteDoc(doc(db, receiptsPath(place)))
  for (const thread of threads.docs) await deleteDoc(thread.ref)
}

/** כל מה שהמשתמש כתב בכיתה, והשיחה הפרטית שלו בה. למחיקת חשבון. */
export async function deleteMyChat(classId: string, uid: string) {
  const mine = await getDocs(query(collection(db, roomPath({ classId })), where('uid', '==', uid)))
  const all = await getDocs(collection(db, roomPath({ classId, uid })))
  // אחת אחת, כי הכללים בודקים כל הודעה וקובץ לחוד ומגבילים כמה אפשר בבת אחת
  for (const m of [...mine.docs, ...all.docs]) await removeAt(m.ref, m.data().kind as Message['kind'])
  await deleteDoc(doc(db, receiptsPath({ classId, uid })))
  await deleteDoc(doc(db, `classes/${classId}/private/${uid}`))
}
