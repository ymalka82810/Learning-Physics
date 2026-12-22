import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import type { Question } from '../questions/types'
import { db } from '../shared/firebase'
import type { Profile } from '../shared/types'
import { addResult } from './mastery'

/** שומר את התשובה הראשונה לשאלה ומעדכן את השליטה. value הוא null כשהתלמיד פתח את הפתרון בלי לענות. */
export async function saveAnswer(input: {
  uid: string
  profile: Profile
  subtopicId: string
  question: Question
  value: number | null
  correct: boolean
  hintUsed: boolean
}) {
  const { uid, profile, subtopicId, question, value, correct, hintUsed } = input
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
    [`progress.${subtopicId}`]: addResult(profile.progress[subtopicId], correct),
    lastPractice: { subtopicId, difficulty: question.difficulty },
    lastActive: serverTimestamp(),
  })
  await batch.commit()
}
