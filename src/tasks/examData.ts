import { collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { loadClassStudents } from '../admin/data'
import { auth, db } from '../shared/firebase'
import type { Exam, Sheet } from './exams'
import { groupsOf } from './parts'
import type { Item } from './tasks'

const examsOf = (classId: string) => collection(db, 'classes', classId, 'exams')
const examRef = (classId: string, examId: string) => doc(db, 'classes', classId, 'exams', examId)
const paperRef = (classId: string, examId: string) => doc(examRef(classId, examId), 'paper', 'items')
const sheetsOf = (classId: string, examId: string) => collection(examRef(classId, examId), 'sheets')
export const sheetRef = (classId: string, examId: string, uid: string) => doc(sheetsOf(classId, examId), uid)
export const examsQuery = (classId: string) => query(examsOf(classId), orderBy('createdAt', 'desc'))

export const toExam = (d: { id: string; data: (options: { serverTimestamps: 'estimate' }) => unknown }): Exam => ({
  id: d.id,
  ...(d.data({ serverTimestamps: 'estimate' }) as Omit<Exam, 'id'>),
})
export const toSheet = (data: unknown) => data as Sheet | undefined

export interface NewExam {
  title: string
  items: Item[]
  minutes: number
  opens: Date | null
  due: Date | null
  g?: number
  noHints?: true
  noFormulas?: true
}

/** אותו מבחן לכל אחת מהכיתות, בפעולה אחת */
export async function giveExam(classIds: string[], { items, ...exam }: NewExam) {
  const batch = writeBatch(db)
  for (const classId of classIds) {
    const ref = doc(examsOf(classId))
    batch.set(ref, { ...exam, count: items.length, questions: groupsOf(items).length, createdAt: serverTimestamp() })
    batch.set(doc(ref, 'paper', 'items'), { items })
  }
  await batch.commit()
}

export const updateExam = (classId: string, examId: string, change: { title: string; due: Date | null; minutes: number }) =>
  updateDoc(examRef(classId, examId), change)

export async function deleteExam(classId: string, examId: string) {
  const sheets = await getDocs(sheetsOf(classId, examId))
  for (let i = 0; i < sheets.docs.length; i += 400) {
    const batch = writeBatch(db)
    for (const sheet of sheets.docs.slice(i, i + 400)) batch.delete(sheet.ref)
    await batch.commit()
  }
  await deleteDoc(paperRef(classId, examId))
  await deleteDoc(examRef(classId, examId))
}

export const loadPaper = async (classId: string, examId: string) => ((await getDoc(paperRef(classId, examId))).data()?.items ?? []) as Item[]

export interface ExamReportData {
  items: Item[]
  sheets: Record<string, Sheet>
}

export async function loadExamReport(classId: string, examId: string): Promise<ExamReportData> {
  const [items, sheets] = await Promise.all([loadPaper(classId, examId), getDocs(sheetsOf(classId, examId))])
  return { items, sheets: Object.fromEntries(sheets.docs.map((d) => [d.id, d.data() as Sheet])) }
}

/** המבחנים של כיתה והתלמידים שלה, למורה */
export async function loadClassExams(classId: string) {
  const [exams, students] = await Promise.all([getDocs(examsQuery(classId)), loadClassStudents(classId)])
  return { exams: exams.docs.map(toExam), students: students.filter((s) => s.uid !== auth.currentUser?.uid) }
}

export async function startExam(classId: string, examId: string, uid: string) {
  const batch = writeBatch(db)
  batch.set(sheetRef(classId, examId, uid), { startedAt: serverTimestamp(), answers: {} })
  await batch.commit()
}

export const saveAnswers = (classId: string, examId: string, uid: string, answers: Sheet['answers']) =>
  updateDoc(sheetRef(classId, examId, uid), { answers })

export const submitExam = (classId: string, examId: string, uid: string, answers: Sheet['answers']) =>
  updateDoc(sheetRef(classId, examId, uid), { answers, submittedAt: serverTimestamp() })

/** כשיוצאים מהכיתה */
export async function deleteMySheets(classId: string, uid: string, examIds: string[]) {
  for (const id of examIds) await deleteDoc(sheetRef(classId, id, uid))
}

