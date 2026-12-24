import { examGrade, examState, itemsFor, type Exam, type Paper, type Sheet } from './exams'
import { finalGrade } from './grade'
import type { Task, Work } from './tasks'
import type { Cell } from './xlsx'

export interface GradeColumn {
  key: string
  title: string
  exam: boolean
  /** הציון של תלמיד, או null כשעוד אין: לא הגיש והזמן לא נגמר */
  grade: (uid: string, joined: number) => number | null
}

/** מי שנרשם לאתר אחרי שהמועד עבר לא מקבל עליו אפס */
const missed = (due: number | undefined, joined: number) => (due !== undefined && joined > due ? null : 0)

export function gradeColumns(
  tasks: Task[],
  work: Record<string, Record<string, Work>>,
  exams: { exam: Exam; paper: Paper; sheets: Record<string, Sheet> }[],
  now: number,
): GradeColumn[] {
  const assignments = [...tasks].map((task) => ({
    key: task.id,
    title: task.title,
    exam: false,
    at: task.createdAt?.toMillis() ?? now,
    grade: (uid: string, joined: number) => {
      const mine = work[uid]?.[task.id]
      const grade = finalGrade(task, mine, now)
      return !mine && grade !== null ? missed(task.due?.toMillis(), joined) : grade
    },
  }))
  const tests = exams.map(({ exam, paper, sheets }) => ({
    key: exam.id,
    title: `מבחן: ${exam.title}`,
    exam: true,
    at: exam.createdAt?.toMillis() ?? now,
    grade: (uid: string, joined: number) => {
      const sheet = sheets[uid]
      const state = examState(exam, sheet, now)
      if (sheet && state === 'done') return paper.items.length > 0 ? examGrade(itemsFor(paper, sheet), sheet, exam) : null
      return state === 'missed' ? missed(exam.due?.toMillis(), joined) : null
    },
  }))
  return [...assignments, ...tests].sort((a, b) => a.at - b.at)
}

const mean = (grades: (number | null)[]) => {
  const given = grades.filter((g) => g !== null)
  return given.length === 0 ? null : given.reduce((a, b) => a + b, 0) / given.length
}
const round = (grade: number | null) => (grade === null ? null : Math.round(grade))
export const average = (grades: (number | null)[]) => round(mean(grades))

/** איך המורה רואה את הציון הכולל */
export interface GradeView {
  /** מטלות לחוד ומבחנים לחוד */
  split: boolean
  /** ביחד: כמה אחוזים שווים המבחנים. null: כל ציון שווה אותו דבר */
  exams: number | null
}

/** הציונים הכוללים של תלמיד: אחד לשניהם, או אחד לכל סוג */
export const totalTitles = (view: GradeView) => (view.split ? ['ממוצע מטלות', 'ממוצע מבחנים'] : [view.exams === null ? 'ממוצע' : 'ציון משוקלל'])
export function totals(view: GradeView, columns: GradeColumn[], grades: (number | null)[]): (number | null)[] {
  const [tasks, exams] = [false, true].map((exam) => mean(grades.filter((_, i) => columns[i]!.exam === exam)))
  if (view.split) return [round(tasks!), round(exams!)]
  // מי שיש לו ציונים רק מסוג אחד מקבל את הממוצע שלהם
  if (view.exams === null || tasks === null || exams === null) return [average(grades)]
  return [round((exams! * view.exams + tasks! * (100 - view.exams)) / 100)]
}

export interface GradeRow {
  uid: string
  name: string
  email: string
  grades: (number | null)[]
  totals: (number | null)[]
}

export const gradeRows = (view: GradeView, columns: GradeColumn[], students: { uid: string; name: string; email: string; createdAt: { toMillis: () => number } | null }[]): GradeRow[] =>
  students.map(({ uid, name, email, createdAt }) => {
    const grades = columns.map((c) => c.grade(uid, createdAt?.toMillis() ?? 0))
    return { uid, name, email, grades, totals: totals(view, columns, grades) }
  })

export const gradeSheet = (view: GradeView, columns: GradeColumn[], rows: GradeRow[]): Cell[][] => [
  ['שם', 'דואר', ...columns.map((c) => c.title), ...totalTitles(view)],
  ...rows.map((r) => [r.name, r.email, ...r.grades, ...r.totals]),
]
