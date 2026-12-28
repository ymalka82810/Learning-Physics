import { collection, deleteDoc, deleteField, doc, FieldPath, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore'
import { loadClassStudents } from '../admin/data'
import { auth, db } from '../shared/firebase'
import { tell } from '../push/push'
import type { Change, Exam, Paper, Sheet } from './exams'
import { groupsOf } from './parts'
import { deleteSolutions } from './solution'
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
  carried?: 'deduct'
  tolerance: number
  shuffle?: true
  lock?: true
  /** הגרסאות הנוספות */
  extra: Item[][]
}

/** אותו מבחן לכל אחת מהכיתות, בפעולה אחת */
export async function giveExam(classIds: string[], { items, extra, ...exam }: NewExam) {
  const batch = writeBatch(db)
  const refs = classIds.map((classId) => doc(examsOf(classId)))
  for (const ref of refs) {
    batch.set(ref, { ...exam, count: items.length, questions: groupsOf(items).length, ...(extra.length > 0 && { versions: extra.length + 1 }), createdAt: serverTimestamp() })
    batch.set(doc(ref, 'paper', 'items'), { items, ...(extra.length > 0 && { versions: extra.map((list) => ({ items: list })) }) })
  }
  await batch.commit()
  refs.forEach((ref, i) => tell({ action: 'exams', classId: classIds[i]!, id: ref.id }))
}

export async function updateExam(classId: string, examId: string, change: { title: string; due: Date | null; minutes: number }) {
  await updateDoc(examRef(classId, examId), change)
  tell({ action: 'exams', classId, id: examId })
}

export async function deleteExam(classId: string, examId: string) {
  const sheets = await getDocs(sheetsOf(classId, examId))
  for (let i = 0; i < sheets.docs.length; i += 400) {
    const batch = writeBatch(db)
    for (const sheet of sheets.docs.slice(i, i + 400)) batch.delete(sheet.ref)
    await batch.commit()
  }
  await deleteSolutions(classId, where('work', '==', examId))
  await deleteDoc(paperRef(classId, examId))
  await deleteDoc(examRef(classId, examId))
  tell({ action: 'exams', classId, id: examId })
}

export const loadPaper = async (classId: string, examId: string) => ({ items: [], ...(await getDoc(paperRef(classId, examId))).data() }) as Paper

export interface ExamReportData {
  paper: Paper
  sheets: Record<string, Sheet>
}

export async function loadExamReport(classId: string, examId: string): Promise<ExamReportData> {
  const [paper, sheets] = await Promise.all([loadPaper(classId, examId), getDocs(sheetsOf(classId, examId))])
  return { paper, sheets: Object.fromEntries(sheets.docs.map((d) => [d.id, d.data() as Sheet])) }
}

/** המבחנים של כיתה והתלמידים שלה, למורה */
export async function loadClassExams(classId: string) {
  const [exams, students] = await Promise.all([getDocs(examsQuery(classId)), loadClassStudents(classId)])
  return { exams: exams.docs.map(toExam), students: students.filter((s) => s.uid !== auth.currentUser?.uid) }
}

/** כשיש כמה גרסאות, כל תלמיד מקבל אחת באקראי ונשאר איתה */
export async function startExam(classId: string, exam: Pick<Exam, 'id' | 'versions'>, uid: string) {
  const batch = writeBatch(db)
  batch.set(sheetRef(classId, exam.id, uid), { startedAt: serverTimestamp(), answers: {}, ...(exam.versions && { version: Math.floor(Math.random() * exam.versions) }) })
  await batch.commit()
  tell({ action: 'started', classId, id: exam.id })
}

/** כל שדה נכתב לבד, כדי לא לדרוס מה שנענה בינתיים במכשיר אחר */
async function writeSheet(classId: string, examId: string, uid: string, { answers, frozen }: Change, more: [string, unknown][] = []) {
  const fields: [string | FieldPath, unknown][] = [
    ...Object.entries(answers).map(([id, value]) => [new FieldPath('answers', id), value ?? deleteField()] as [FieldPath, unknown]),
    ...Object.entries(frozen).map(([id, value]) => [new FieldPath('frozen', id), value] as [FieldPath, unknown]),
    ...more,
  ]
  const [first, ...rest] = fields
  if (first) await updateDoc(sheetRef(classId, examId, uid), ...first, ...rest.flat())
}
export const saveAnswers = (classId: string, examId: string, uid: string, change: Change) => writeSheet(classId, examId, uid, change)
export const submitExam = (classId: string, examId: string, uid: string, change: Change) => writeSheet(classId, examId, uid, change, [['submittedAt', serverTimestamp()]])

export async function saveExamNotes(classId: string, examId: string, uid: string, patch: Record<string, string>) {
  const [first, ...rest] = Object.entries(patch).map(([at, text]) => [new FieldPath('notes', at), text] as [FieldPath, string])
  if (first) await updateDoc(sheetRef(classId, examId, uid), ...first, ...rest.flat())
}

/** המורה קובע ניקוד לשדה אחד */
export const markExam = (classId: string, examId: string, uid: string, slotId: string, points: number) =>
  updateDoc(sheetRef(classId, examId, uid), new FieldPath('marks', slotId), points)

/** כשיוצאים מהכיתה */
export async function deleteMySheets(classId: string, uid: string, examIds: string[]) {
  for (const id of examIds) await deleteDoc(sheetRef(classId, id, uid))
}

