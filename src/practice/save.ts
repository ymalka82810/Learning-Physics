import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import type { Question } from '../questions/types'
import { db } from '../shared/firebase'
import type { Daily, SubtopicProgress } from '../shared/types'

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
}) {
  const { uid, progress, subtopicId, question, value, correct, hintUsed, daily } = input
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
    at: serverTimestamp(),
  })
  batch.update(user, {
    [`progress.${subtopicId}`]: progress,
    lastPractice: { subtopicId, difficulty: question.difficulty },
    ...(daily && { daily }),
    lastActive: serverTimestamp(),
  })
  await batch.commit()
}
