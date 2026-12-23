import { examGrade, examState, type Exam, type Sheet } from './exams'
import { finalGrade } from './grade'
import type { Item, Task, Work } from './tasks'
import type { Cell } from './xlsx'

export interface GradeColumn {
  key: string
  title: string
  /** הציון של תלמיד, או null כשעוד אין: לא הגיש והזמן לא נגמר */
  grade: (uid: string, joined: number) => number | null
}

/** מי שנרשם לאתר אחרי שהמועד עבר לא מקבל עליו אפס */
const missed = (due: number | undefined, joined: number) => (due !== undefined && joined > due ? null : 0)

export function gradeColumns(
  tasks: Task[],
  work: Record<string, Record<string, Work>>,
  exams: { exam: Exam; items: Item[]; sheets: Record<string, Sheet> }[],
  now: number,
): GradeColumn[] {
  const assignments = [...tasks].map((task) => ({
    key: task.id,
    title: task.title,
    at: task.createdAt?.toMillis() ?? now,
    grade: (uid: string, joined: number) => {
      const mine = work[uid]?.[task.id]
      const grade = finalGrade(task, mine, now)
      return !mine && grade !== null ? missed(task.due?.toMillis(), joined) : grade
    },
  }))
  const tests = exams.map(({ exam, items, sheets }) => ({
    key: exam.id,
    title: `מבחן: ${exam.title}`,
    at: exam.createdAt?.toMillis() ?? now,
    grade: (uid: string, joined: number) => {
      const sheet = sheets[uid]
      const state = examState(exam, sheet, now)
      if (sheet && state === 'done') return items.length > 0 ? examGrade(items, sheet) : null
      return state === 'missed' ? missed(exam.due?.toMillis(), joined) : null
    },
  }))
  return [...assignments, ...tests].sort((a, b) => a.at - b.at)
}

export const average = (grades: (number | null)[]) => {
  const given = grades.filter((g) => g !== null)
  return given.length === 0 ? null : Math.round(given.reduce((a, b) => a + b, 0) / given.length)
}

export interface GradeRow {
  uid: string
  name: string
  email: string
  grades: (number | null)[]
  average: number | null
}

export const gradeRows = (columns: GradeColumn[], students: { uid: string; name: string; email: string; createdAt: { toMillis: () => number } | null }[]): GradeRow[] =>
  students.map(({ uid, name, email, createdAt }) => {
    const grades = columns.map((c) => c.grade(uid, createdAt?.toMillis() ?? 0))
    return { uid, name, email, grades, average: average(grades) }
  })

export const gradeSheet = (columns: GradeColumn[], rows: GradeRow[]): Cell[][] => [
  ['שם', 'דואר', ...columns.map((c) => c.title), 'ממוצע'],
  ...rows.map((r) => [r.name, r.email, ...r.grades, r.average]),
]
