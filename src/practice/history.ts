import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../shared/firebase'
import type { Time } from '../shared/types'
import type { PartAnswer } from './save'

/** תשובה שמורה של התלמיד, כמו ש־saveAnswer כתב אותה */
export interface AnswerDoc {
  id: string
  templateId: string
  subtopicId: string
  seed: number
  numbers: Record<string, number>
  value: number | null
  expected: number
  correct: boolean
  hintUsed: boolean
  parts?: PartAnswer[]
  exam?: string
  at: Time
}

/** התשובות האחרונות של התלמיד עצמו, מהחדשה לישנה */
export async function loadMyAnswers(uid: string, count: number): Promise<AnswerDoc[]> {
  const found = await getDocs(query(collection(db, 'users', uid, 'answers'), orderBy('at', 'desc'), limit(count)))
  return found.docs.map((d) => ({ id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as Omit<AnswerDoc, 'id'>) }))
}
