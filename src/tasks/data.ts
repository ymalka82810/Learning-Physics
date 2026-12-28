import { collection, deleteDoc, doc, FieldPath, getDocs, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type DocumentData } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { loadClassStudents, type Student } from '../admin/data'
import { seenAt, useClassIds } from '../chat/unread'
import { tell } from '../push/push'
import { auth, db } from '../shared/firebase'
import { countAnswer } from '../study/activity'
import { isClosed } from './deadline'
import { deleteMySheets, examsQuery, sheetRef, toExam, toSheet } from './examData'
import { examState, type Exam, type Sheet } from './exams'
import { isAsking, turnOf } from './grade'
import { deleteSolutions } from './solution'
import { isDone, isOpened, type Item, type Reply, type Task, type Work } from './tasks'

/*
 * המטלות של כיתה ב־classes/<כיתה>/tasks. התשובות של כל תלמיד במסמך אחד, classes/<כיתה>/taskResults/<תלמיד>,
 * כדי שהמורה יקרא מסמך אחד לתלמיד ולא מסמך לכל מטלה.
 */
const tasksOf = (classId: string) => query(collection(db, 'classes', classId, 'tasks'), orderBy('createdAt', 'desc'))
const resultsOf = (classId: string) => collection(db, 'classes', classId, 'taskResults')

const toTasks = (docs: { id: string; data: (options: { serverTimestamps: 'estimate' }) => unknown }[]): Task[] =>
  docs.map((d) => ({ id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as Omit<Task, 'id'>) }))

export interface NewTaskData {
  title: string
  items: Item[]
  due: Date | null
  opens?: Date
  noHints?: true
  noFormulas?: true
  askFirst?: true
  carried?: 'deduct'
  tolerance: number
}

/** אותה מטלה לכל אחת מהכיתות, בפעולה אחת */
export async function giveTask(classIds: string[], task: NewTaskData) {
  const batch = writeBatch(db)
  const refs = classIds.map((classId) => doc(collection(db, 'classes', classId, 'tasks')))
  for (const ref of refs) batch.set(ref, { ...task, createdAt: serverTimestamp() })
  await batch.commit()
  refs.forEach((ref, i) => tell({ action: 'tasks', classId: classIds[i]!, id: ref.id }))
}

/** תיקון או הארכה אחרי השליחה. מספר השאלות לא משתנה, כדי שהתשובות יישארו מול אותן שאלות */
export async function updateTask(classId: string, taskId: string, change: { title?: string; items?: Item[]; due?: Date | null }) {
  await updateDoc(doc(db, 'classes', classId, 'tasks', taskId), change)
  tell({ action: 'tasks', classId, id: taskId })
}

export async function deleteTask(classId: string, taskId: string) {
  await deleteSolutions(classId, where('work', '==', taskId))
  await deleteDoc(doc(db, 'classes', classId, 'tasks', taskId))
  tell({ action: 'tasks', classId, id: taskId })
}

/** המטלות והתלמידים של כיתה. את התשובות מקבלים מ־useMisses, בזמן אמת */
export async function loadClassTasks(classId: string): Promise<{ tasks: Task[]; students: Student[] }> {
  const [tasks, students] = await Promise.all([getDocs(tasksOf(classId)), loadClassStudents(classId)])
  // מורה ששייך לכיתה שלו לא צריך לעשות את המטלות
  return { tasks: toTasks(tasks.docs), students: students.filter((s) => s.uid !== auth.currentUser?.uid) }
}

/** העבודה של תלמיד אחד בכל המטלות, יחד עם מה שהמורה כתב לידה */
function toWork(data: DocumentData | undefined): Record<string, Work> {
  const { tasks = {}, marks = {}, replies = {} } = (data ?? {}) as { tasks?: Record<string, Work>; marks?: Record<string, Work['marks']>; replies?: Record<string, Work['reply']> }
  return Object.fromEntries(
    Object.entries(tasks).map(([id, work]) => [id, { ...work, results: work.results ?? [], misses: work.misses ?? [], ...(marks[id] && { marks: marks[id] }), ...(replies[id] && { reply: replies[id] }) }]),
  )
}

/** שומר את כל העבודה של התלמיד במטלה אחת. answered: האם נבדקה עכשיו תשובה, והאם היא נכונה */
export async function saveWork(classId: string, uid: string, taskId: string, { marks: _, reply: __, notes: ___, files: ____, ...work }: Work, answered?: { right: boolean }) {
  // last אומר לכללי האבטחה איזו מטלה השתנתה, כדי שיבדקו שהזמן שלה לא נגמר
  await setDoc(doc(resultsOf(classId), uid), { tasks: { [taskId]: work }, last: taskId }, { merge: true })
  tell({ action: 'work', classId, id: taskId })
  if (answered) countAnswer(uid, answered.right)
}

/** שומר הסבר שנכתב, או כמה קבצים צורפו, בלי לגעת בתשובות ובלי להתריע למורה */
export async function saveExtras(classId: string, uid: string, taskId: string, extras: Pick<Work, 'notes' | 'files'>) {
  await setDoc(doc(resultsOf(classId), uid), { tasks: { [taskId]: extras }, last: taskId }, { merge: true })
}

/** המורה קובע ניקוד לשדה אחד במטלה */
export const markWork = (classId: string, uid: string, taskId: string, slotId: string, points: number) =>
  updateDoc(doc(resultsOf(classId), uid), new FieldPath('marks', taskId, slotId), points)

/** המורה עונה לבקשה לתקן */
export async function replyToAsk(classId: string, uid: string, taskId: string, work: Work, ok: boolean) {
  await updateDoc(doc(resultsOf(classId), uid), new FieldPath('replies', taskId), { asked: work.asked ?? 0, turn: turnOf(work) + (ok ? 1 : 0), ok } satisfies Reply)
  tell({ action: 'answered', classId, id: taskId, uid })
}

/** המבחנים של כיתה. נקרא לפני היציאה ממנה, כי אחריה אין הרשאה לראות אותם */
export async function myExamIds(classId: string) {
  try {
    return (await getDocs(examsQuery(classId))).docs.map((d) => d.id)
  } catch (e) {
    if ((e as { code?: string }).code !== 'permission-denied') throw e
    return []
  }
}

/** מוחק את התשובות שלי במטלות ובמבחנים. אפשר רק אחרי שיצאו מהכיתה, כדי שאי אפשר יהיה למחוק ציון ולענות שוב */
export async function deleteMyWork(classId: string, uid: string, examIds: string[]) {
  try {
    await deleteDoc(doc(resultsOf(classId), uid))
    await deleteMySheets(classId, uid, examIds)
    await deleteSolutions(classId, where('uid', '==', uid))
  } catch (e) {
    // אין הרשאה כשכללי האבטחה החדשים עוד לא פורסמו, או בכיתה שעוד לא יצאו ממנה
    if ((e as { code?: string }).code !== 'permission-denied') throw e
  }
}

export interface MyTasks {
  classId: string
  tasks: Task[]
  work: Record<string, Work>
  exams: Exam[]
  /** דף התשובות שלי בכל מבחן שהתחלתי */
  sheets: Record<string, Sheet>
}

/** מי שמנהל את הכיתה נותן בה מטלות, ולא מקבל אותן */
export const teaches = ({ role }: Pick<Session, 'role'>, classId: string) =>
  !!role?.classIds.includes(classId)

/** המטלות של התלמיד, מתעדכנות בזמן אמת. undefined עד שהן נטענות, ו־null למי שלא מקבל מטלות */
export function useMyTasks(session: Session): MyTasks | null | undefined {
  const { uid } = session.user
  const { classId } = session.profile
  const wanted = classId && !teaches(session, classId) ? classId : null
  const [tasks, setTasks] = useState<{ classId: string; list: Task[] }>()
  const [work, setWork] = useState<{ classId: string; map: Record<string, Work> }>()
  useEffect(() => {
    if (!wanted) return
    // תקלה כאן לא עוצרת את שאר האתר
    const fail = (e: unknown) => console.warn('tasks', e)
    const stops = [
      onSnapshot(tasksOf(wanted), (s) => setTasks({ classId: wanted, list: toTasks(s.docs) }), (e) => {
        fail(e)
        setTasks({ classId: wanted, list: [] })
      }),
      onSnapshot(doc(resultsOf(wanted), uid), (s) => setWork({ classId: wanted, map: toWork(s.data()) }), (e) => {
        fail(e)
        setWork({ classId: wanted, map: {} })
      }),
    ]
    return () => stops.forEach((stop) => stop())
  }, [wanted, uid])
  const [exams, setExams] = useState<{ classId: string; list: Exam[] }>()
  const [sheets, setSheets] = useState<Record<string, Sheet>>({})
  useEffect(() => {
    if (!wanted) return
    return onSnapshot(
      examsQuery(wanted),
      (s) => setExams({ classId: wanted, list: s.docs.map(toExam) }),
      (e) => {
        console.warn('exams', e)
        setExams({ classId: wanted, list: [] })
      },
    )
  }, [wanted])
  const examIds = exams?.classId === wanted ? exams.list.map((e) => e.id) : []
  useEffect(() => {
    if (!wanted) return
    const stops = examIds.map((id) =>
      onSnapshot(
        sheetRef(wanted, id, uid),
        (s) => setSheets((old) => {
          const { [id]: _, ...rest } = old
          const sheet = toSheet(s.data({ serverTimestamps: 'estimate' }))
          return sheet ? { ...rest, [id]: sheet } : rest
        }),
        (e) => console.warn('sheet', e),
      ),
    )
    return () => stops.forEach((stop) => stop())
  }, [wanted, uid, examIds.join()])
  if (!wanted) return null
  if (tasks?.classId !== wanted || work?.classId !== wanted || exams?.classId !== wanted) return undefined
  const now = Date.now()
  return { classId: wanted, tasks: tasks.list.filter((t) => isOpened(t, now)), work: work.map, exams: exams.list, sheets }
}

/** מטלות שאפשר עוד להגיש */
export const waitingTasks = (mine: MyTasks | null | undefined, now = Date.now()) =>
  mine?.tasks.filter((t) => !isDone(t, mine.work[t.id]) && !isClosed(t, now)).length ?? 0

/** מבחנים שאפשר להתחיל או להמשיך */
export const waitingExams = (mine: MyTasks | null | undefined, now = Date.now()) =>
  mine?.exams.filter((e) => ['open', 'running'].includes(examState(e, mine.sheets[e.id], now))).length ?? 0

export const TasksContext = createContext<MyTasks | null | undefined>(null)
export const useTasks = () => useContext(TasksContext)

/** התשובות של כל התלמידים בכיתות שהמורה מנהל, ומה מהטעויות הוא עוד לא ראה */
export interface Misses {
  /** כיתה, תלמיד ואז מטלה */
  work: Record<string, Record<string, Record<string, Work>>>
  /** כמה תשובות לא נכונות חדשות יש בכל כיתה, וכמה בקשות לתקן מחכות */
  fresh: Record<string, number>
  total: number
}
const NONE: Misses = { work: {}, fresh: {}, total: 0 }
export const MissesContext = createContext<Misses>(NONE)
export const useMisses = () => useContext(MissesContext)

export const missesKey = (classId: string) => `tasks_${classId}`
export const markMissesSeen = (uid: string, classId: string) =>
  updateDoc(doc(db, 'users', uid), new FieldPath('chatSeen', missesKey(classId)), serverTimestamp())

/** מופעל פעם אחת, כל עוד מחוברים, ורק אצל מי שמנהל כיתה */
export function useAllMisses(session: Session): Misses {
  const { uid } = session.user
  const classIds = useClassIds(session).filter((id) => teaches(session, id))
  const [work, setWork] = useState<Misses['work']>({})
  useEffect(() => {
    const stops = classIds.map((id) =>
      onSnapshot(
        resultsOf(id),
        (s) => setWork((old) => ({ ...old, [id]: Object.fromEntries(s.docs.filter((d) => d.id !== uid).map((d) => [d.id, toWork(d.data())])) })),
        (e) => console.warn('misses', e),
      ),
    )
    return () => stops.forEach((stop) => stop())
  }, [uid, classIds.join()])
  if (classIds.length === 0) return NONE
  const fresh = Object.fromEntries(
    classIds.map((id) => {
      const seen = seenAt(session.profile.chatSeen, missesKey(id))
      const all = Object.values(work[id] ?? {}).flatMap((tasks) => Object.values(tasks))
      return [id, all.flatMap((w) => w.misses).filter((m) => m.at > seen).length + all.filter(isAsking).length]
    }),
  )
  return { work, fresh, total: Object.values(fresh).reduce((a, b) => a + b, 0) }
}
