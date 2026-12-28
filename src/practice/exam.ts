import { findSubtopic, topics } from '../../content/topics'
import { withG } from '../physics/dynamics'
import { buildQuestion, checkAnswer, underG } from '../questions/engine'
import { signNote } from '../questions/sign'
import { createRng, pick } from '../questions/random'
import { DIFFICULTIES, type Question } from '../questions/types'
import { readAnswer } from '../questions/unitText'
import type { DailyQuestion } from '../shared/types'
import type { AnswerDoc } from './history'

export const COUNTS = [5, 8, 10, 15] as const
export const MINUTES = [10, 20, 30, 45, 60] as const

/** מבחן שהתחילו. נשמר במכשיר, כדי שסגירה או רענון לא יאפסו את השעון */
export interface Exam {
  id: string
  /** במילישניות */
  startedAt: number
  minutes: number
  /** ה־g שנבחר בהתחלה, כדי ששינוי בהגדרות לא יחליף את התשובות באמצע */
  g?: number
  questions: DailyQuestion[]
  /** מה שכתוב כרגע בכל שדה תשובה */
  answers: string[]
  /** מתי הוגש. חסר כל עוד פותרים */
  submittedAt?: number
}

/**
 * מגריל שאלות מתתי הנושאים שנבחרו: קודם אחת מכל אחד, ורק אחר כך שנייה.
 * לא חוזרים על אותו סוג שאלה כל עוד יש אחר. מהקלה לקשה.
 */
export function drawExam(subtopicIds: string[], count: number, seed: number): DailyQuestion[] {
  const rng = createRng(seed)
  const pools = subtopicIds.flatMap((id) => {
    const templates = findSubtopic(id)?.subtopic.templates ?? []
    return templates.length > 0 ? [{ id, templates, used: new Map<string, number>(), taken: 0 }] : []
  })
  if (pools.length === 0) return []
  const drawn = Array.from({ length: count }, () => {
    const fewest = Math.min(...pools.map((p) => p.taken))
    const pool = pick(rng, pools.filter((p) => p.taken === fewest))
    const usedLeast = Math.min(...pool.templates.map((t) => pool.used.get(t.id) ?? 0))
    const template = pick(rng, pool.templates.filter((t) => (pool.used.get(t.id) ?? 0) === usedLeast))
    pool.taken++
    pool.used.set(template.id, usedLeast + 1)
    return { subtopicId: pool.id, template, seed: Math.floor(rng() * 0xfffffffe) + 1 }
  })
  return drawn
    .sort((a, b) => DIFFICULTIES.indexOf(a.template.difficulty) - DIFFICULTIES.indexOf(b.template.difficulty))
    .map((d) => ({ subtopicId: d.subtopicId, templateId: d.template.id, seed: d.seed }))
}

export function examQuestion({ subtopicId, templateId, seed }: DailyQuestion, g?: number): Question | null {
  const source = findSubtopic(subtopicId)?.subtopic.templates.find((t) => t.id === templateId)
  if (!source) return null
  const question = withG(g, () => buildQuestion(source, seed))
  // גם האנימציה רצה לפי ה־g של המבחן
  return g === undefined ? question : { ...question, scene: underG(g, () => question).scene }
}

export const timeLeftMs = (exam: Exam, now: number) => Math.max(0, exam.startedAt + exam.minutes * 60_000 - now)

/** 75 שניות מוצגות כ־1:15 */
export function clock(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export interface Graded {
  drawn: DailyQuestion
  question: Question
  /** null כשלא ענו */
  value: number | null
  correct: boolean
}

/** תשובה שהתקבלה אף על פי שהסימן שלה אחר */
export const signOf = (question: Question, value: number) => signNote({ ask: question.text, context: question.text, unit: question.unit }, value, question.answer)

export function grade(exam: Exam): Graded[] {
  return exam.questions.flatMap((drawn, i) => {
    const question = examQuestion(drawn, exam.g)
    if (!question) return []
    const value = readAnswer(exam.answers[i] ?? '', question.unit)
    return [{ drawn, question, value, correct: value !== null && (checkAnswer(question, value).correct || signOf(question, value) !== null) }]
  })
}

export interface TopicScore {
  subtopicId: string
  title: string
  right: number
  total: number
}

/** ההצלחה בכל תת נושא שהיה במבחן, מהחלש לחזק */
export function byTopic(results: readonly { subtopicId: string; correct: boolean }[]): TopicScore[] {
  const scores = new Map<string, TopicScore>()
  for (const { subtopicId, correct } of results) {
    const score = scores.get(subtopicId) ?? { subtopicId, title: findSubtopic(subtopicId)?.subtopic.title ?? subtopicId, right: 0, total: 0 }
    score.total++
    if (correct) score.right++
    scores.set(subtopicId, score)
  }
  return [...scores.values()].sort((a, b) => a.right / a.total - b.right / b.total)
}

export interface PastExam {
  id: string
  at: number
  right: number
  total: number
}

/** מבחנים קודמים, מתוך התשובות השמורות. מהישן לחדש */
export function pastExams(docs: AnswerDoc[]): PastExam[] {
  const exams = new Map<string, PastExam>()
  for (const doc of docs) {
    if (!doc.exam) continue
    const exam = exams.get(doc.exam) ?? { id: doc.exam, at: doc.at?.toMillis() ?? 0, right: 0, total: 0 }
    exam.total++
    if (doc.correct) exam.right++
    exams.set(doc.exam, exam)
  }
  return [...exams.values()].sort((a, b) => a.at - b.at)
}

/** הנושאים לפי הפרקים, רק מה שאפשר לתרגל */
export const examTopics = (open: (subtopicId: string) => boolean) =>
  topics
    .map((t) => ({ id: t.id, title: t.title, subtopics: t.subtopics.filter((s) => s.templates.length > 0 && open(s.id)) }))
    .filter((t) => t.subtopics.length > 0)

const keyOf = (uid: string) => `exam/${uid}`
export function loadExam(uid: string): Exam | null {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(uid)) ?? 'null') as Exam | null
    // משהו שנשמר פגום לא חוסם את המסך לתמיד
    return Array.isArray(saved?.questions) && Array.isArray(saved.answers) ? saved : null
  } catch {
    return null
  }
}
export const storeExam = (uid: string, exam: Exam | null) =>
  exam ? localStorage.setItem(keyOf(uid), JSON.stringify(exam)) : localStorage.removeItem(keyOf(uid))
