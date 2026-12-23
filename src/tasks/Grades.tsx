import type { ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { dayOf } from '../study/plan'
import { loadClassTasks, useMisses } from './data'
import { loadClassExams, loadExamReport } from './examData'
import { average, gradeColumns, gradeRows, gradeSheet } from './gradeTable'
import { download, xlsx } from './xlsx'

/** כל התלמידים מול כל המטלות והמבחנים */
export function Grades({ info }: { info: ClassInfo }) {
  const work = useMisses().work[info.id] ?? {}
  const { data, error } = useLoaded(async () => {
    const [{ tasks, students }, { exams }] = await Promise.all([loadClassTasks(info.id), loadClassExams(info.id)])
    return { tasks, students, exams: await Promise.all(exams.map(async (exam) => ({ exam, ...(await loadExamReport(info.id, exam.id)) }))) }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const columns = gradeColumns(data.tasks, work, data.exams, Date.now())
  if (data.students.length === 0) return <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>
  if (columns.length === 0) return <p className="muted">עוד לא ניתנו מטלות או מבחנים.</p>
  const rows = gradeRows(columns, data.students)
  const show = (grade: number | null) => grade ?? '—'
  return (
    <>
      <p>
        <button className="button primary" onClick={() => download(`ציונים ${info.name} ${dayOf()}.xlsx`, xlsx('ציונים', gradeSheet(columns, rows)))}>
          להוריד לאקסל
        </button>
      </p>
      <p className="muted">ציון מ־0 עד 100. קו: עוד לא הוגש והזמן לא נגמר. את הטבלה הזאת רואים רק מנהלי הכיתה.</p>
      <div className="grades" role="region" aria-label="טבלת ציונים" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">שם</th>
              <th scope="col">ממוצע</th>
              {columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.uid}>
                <th scope="row">{r.name}</th>
                <td>
                  <strong>{show(r.average)}</strong>
                </td>
                {r.grades.map((g, i) => (
                  <td key={columns[i]!.key}>{show(g)}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">ממוצע כיתתי</th>
              <td>{show(average(rows.map((r) => r.average)))}</td>
              {columns.map((c, i) => (
                <td key={c.key}>{show(average(rows.map((r) => r.grades[i]!)))}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  )
}
