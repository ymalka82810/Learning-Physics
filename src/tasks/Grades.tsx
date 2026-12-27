import { Empty } from '../shared/Framed'
import { useState } from 'react'
import type { ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { dayOf } from '../study/plan'
import { loadClassTasks, useMisses } from './data'
import { loadClassExams, loadExamReport } from './examData'
import { average, gradeColumns, gradeRows, gradeSheet, totalTitles, type GradeView } from './gradeTable'
import { download, xlsx } from './xlsx'

const MODES = [
  { value: 'joint', name: 'מטלות ומבחנים ביחד' },
  { value: 'split', name: 'מטלות לחוד ומבחנים לחוד' },
]
const SHARES = [{ value: '', name: 'כל ציון שווה אותו דבר' }, ...[30, 40, 50, 60, 70, 80, 90].map((n) => ({ value: String(n), name: `מבחנים ${n}%, מטלות ${100 - n}%` }))]

/** הבחירה נשמרת במכשיר, לכל כיתה בנפרד */
const keyOf = (classId: string) => `grade-view-${classId}`
function savedView(classId: string): GradeView {
  try {
    return { split: false, exams: null, ...(JSON.parse(localStorage.getItem(keyOf(classId)) ?? '{}') as Partial<GradeView>) }
  } catch {
    return { split: false, exams: null }
  }
}

/** כל התלמידים מול כל המטלות והמבחנים */
export function Grades({ info }: { info: ClassInfo }) {
  const [view, setView] = useState(() => savedView(info.id))
  const work = useMisses().work[info.id] ?? {}
  const { data, error } = useLoaded(async () => {
    const [{ tasks, students }, { exams }] = await Promise.all([loadClassTasks(info.id), loadClassExams(info.id)])
    return { tasks, students, exams: await Promise.all(exams.map(async (exam) => ({ exam, ...(await loadExamReport(info.id, exam.id)) }))) }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const all = gradeColumns(data.tasks, work, data.exams, Date.now())
  // לחוד: קודם כל המטלות ואחריהן כל המבחנים
  const columns = view.split ? [...all.filter((c) => !c.exam), ...all.filter((c) => c.exam)] : all
  const both = all.some((c) => c.exam) && all.some((c) => !c.exam)
  function choose(next: GradeView) {
    setView(next)
    localStorage.setItem(keyOf(info.id), JSON.stringify(next))
  }
  if (data.students.length === 0) return <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>
  if (columns.length === 0) return <Empty picture="podium">עוד לא ניתנו מטלות או מבחנים.</Empty>
  const rows = gradeRows(view, columns, data.students)
  const show = (grade: number | null) => grade ?? '—'
  const titles = totalTitles(view)
  return (
    <>
      <Picker label="איך לחשב את הציון הכולל?" value={view.split ? 'split' : 'joint'} options={MODES} onChange={(mode) => choose({ ...view, split: mode === 'split' })} />
      {!view.split && both && (
        <Picker label="כמה שווה כל חלק?" value={view.exams === null ? '' : String(view.exams)} options={SHARES} onChange={(share) => choose({ ...view, exams: share ? Number(share) : null })} />
      )}
      <p>
        <button className="button primary" onClick={() => download(`ציונים ${info.name} ${dayOf()}.xlsx`, xlsx('ציונים', gradeSheet(view, columns, rows)))}>
          להוריד לאקסל
        </button>
      </p>
      <p className="muted">ציון מ־0 עד 100. קו: עוד לא הוגש והזמן לא נגמר.{!view.split && both && view.exams !== null && ' למי שיש ציונים רק במטלות או רק במבחנים, הציון המשוקלל הוא הממוצע שלהם.'} את הטבלה הזאת רואים רק מורי הכיתה.</p>
      <div className="grades" role="region" aria-label="טבלת ציונים" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">שם</th>
              {titles.map((title) => (
                <th key={title} scope="col">
                  {title}
                </th>
              ))}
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
                {r.totals.map((total, i) => (
                  <td key={titles[i]}>
                    <strong>{show(total)}</strong>
                  </td>
                ))}
                {r.grades.map((g, i) => (
                  <td key={columns[i]!.key}>{show(g)}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">ממוצע כיתתי</th>
              {titles.map((title, i) => (
                <td key={title}>{show(average(rows.map((r) => r.totals[i]!)))}</td>
              ))}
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
