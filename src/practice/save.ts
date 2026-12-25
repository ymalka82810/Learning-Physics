import { collection, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import type { Question } from '../questions/types'
import { db } from '../shared/firebase'
import { EXTRA_KEY } from '../understanding/logic'
import { countAnswer } from '../study/activity'
import type { Daily, SubtopicProgress } from '../shared/types'

/** שומר רק את ההתקדמות, כשפתרון נראה בלי שהייתה תשובה חדשה */
export const saveProgress = (uid: string, subtopicId: string, progress: SubtopicProgress) =>
  updateDoc(doc(db, 'users', uid), { [`progress.${subtopicId}`]: progress, lastActive: serverTimestamp() })

/** מה קרה בסעיף אחד של שאלה עם סעיפים */
export interface PartAnswer {
  /** null כשפתחו את הפתרון בלי לענות */
  value: number | null
  expected: number
  correct: boolean
  /** השתמשו ברמז */
  hint: boolean
}

/** שומר את התשובה שהכריעה את השאלה ומעדכן את השליטה. value הוא null כשהתלמיד פתח את הפתרון בלי לענות. */
export async function saveAnswer(input: {
  uid: string
  /** ההתקדמות בתת הנושא אחרי התשובה הזאת */
  progress: SubtopicProgress
  subtopicId: string
  question: Question
  value: number | null
  correct: boolean
  hintUsed: boolean
  /** מצב החזרה היומית אחרי התשובה, כשהשאלה שייכת לה */
  daily?: Daily
  /** בשאלה עם סעיפים: כל הסעיפים לפי הסדר */
  parts?: PartAnswer[]
  /** הספירה של ההישגים אחרי התשובה (withFeat), כשהיא השתנתה */
  feats?: SubtopicProgress | null
  /** מזהה המבחן לדוגמה שהשאלה שייכת לו */
  exam?: string
}) {
  const { uid, progress, subtopicId, question, value, correct, hintUsed, daily, parts, exam, feats } = input
  const user = doc(db, 'users', uid)
  const batch = writeBatch(db)
  batch.set(doc(collection(user, 'answers')), {
    templateId: question.templateId,
    subtopicId,
    difficulty: question.difficulty,
    seed: question.seed,
    numbers: question.numbers,
    value,
    expected: question.answer,
    correct,
    hintUsed,
    ...(parts && { parts }),
    ...(exam && { exam }),
    at: serverTimestamp(),
  })
  batch.update(user, {
    [`progress.${subtopicId}`]: progress,
    lastPractice: { subtopicId, difficulty: question.difficulty },
    ...(feats && { [`progress.${EXTRA_KEY}`]: feats }),
    ...(daily && { daily }),
    lastActive: serverTimestamp(),
  })
  await batch.commit()
  countAnswer(uid, correct)
}
