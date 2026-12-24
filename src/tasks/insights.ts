/*
 * תמונת מצב של מטלה או מבחן, מתוך מה שכל תלמיד ענה.
 */

export interface Row {
  name: string
  /** ציון סופי, או null כשהתלמיד עוד באמצע */
  grade: number | null
  /** לפי מספר השאלה: כמה מהניקוד קיבל (0 עד 1), או undefined כשלא ענה, ומה ענה לא נכון */
  answers: ({ score: number | undefined; wrong: string[] } | undefined)[]
}

export interface QuestionInsight {
  at: number
  answered: number
  /** אחוז ההצלחה, או null כשאף אחד לא ענה */
  success: number | null
  /** התשובות השגויות הנפוצות, מהנפוצה ביותר, ומי ענה */
  wrong: { label: string; names: string[] }[]
}

export const BANDS = [
  { from: 85, name: '85 ומעלה' },
  { from: 70, name: '70 עד 84' },
  { from: 55, name: '55 עד 69' },
  { from: 0, name: 'מתחת ל־55' },
]
export const PASS = 55
/** שאלה שפחות מזה הצליחו בה כדאי לפתור שוב בכיתה */
export const HARD = 60

export function insights(rows: Row[], count: number) {
  const graded = rows.flatMap((r) => (r.grade === null ? [] : [{ name: r.name, grade: r.grade }])).sort((a, b) => a.grade - b.grade)
  const middle = graded.length / 2
  const questions: QuestionInsight[] = Array.from({ length: count }, (_, at) => {
    const scores = rows.flatMap((r) => r.answers[at]?.score ?? [])
    const wrong = new Map<string, string[]>()
    for (const r of rows)
      for (const label of new Set(r.answers[at]?.wrong ?? [])) wrong.set(label, [...(wrong.get(label) ?? []), r.name])
    return {
      at,
      answered: scores.length,
      success: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) : null,
      wrong: [...wrong].map(([label, names]) => ({ label, names })).sort((a, b) => b.names.length - a.names.length).slice(0, 3),
    }
  })
  return {
    graded: graded.length,
    average: graded.length ? Math.round(graded.reduce((sum, r) => sum + r.grade, 0) / graded.length) : null,
    median: graded.length ? Math.round((graded[Math.ceil(middle) - 1]!.grade + graded[Math.floor(middle)]!.grade) / 2) : null,
    bands: BANDS.map((band, i) => ({ ...band, count: graded.filter((r) => r.grade >= band.from && (i === 0 || r.grade < BANDS[i - 1]!.from)).length })),
    struggling: graded.filter((r) => r.grade < PASS),
    hard: questions.filter((q) => q.success !== null && q.success < HARD).sort((a, b) => a.success! - b.success!),
    questions,
  }
}

export type Insights = ReturnType<typeof insights>
