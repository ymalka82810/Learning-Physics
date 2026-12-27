import { Loading } from '../nerdy/Loading'
import { storyShown } from '../study/plan'
import { useClassPlan } from '../study/useStudyPlan'
import { loadClassStudents, type ClassInfo } from './data'
import { stuckStudents, topicPictures } from './overview'
import { useLoaded } from './useLoaded'
import { FoldArrow } from '../shared/FoldArrow'

/** תמונת מצב של הכיתה: מי תקוע, ובאילו נושאים הכיתה מתקשה */
export function OverviewTab({ info }: { info: ClassInfo }) {
  const { data: students, error } = useLoaded(() => loadClassStudents(info.id))
  const plan = useClassPlan(info.id)
  if (error) return <p className="feedback wrong">{error}</p>
  if (!students || plan === undefined) return <Loading />
  if (students.length === 0) return <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>
  const stuck = stuckStudents(students, Date.now(), storyShown(plan))
  const pictures = topicPictures(students)
  const student = (uid: string) => `#/admin/${info.id}/student/${uid}`
  return (
    <>
      <h2>מי צריך עזרה</h2>
      {stuck.length === 0 && <p className="muted">אף אחד לא נראה תקוע כרגע.</p>}
      <ul className="list">
        {stuck.map((s) => (
          <li key={s.uid}>
            <a className="row" href={student(s.uid)}>
              <span>
                <strong>{s.name}</strong>
                {s.reasons.map((reason) => (
                  <small key={reason}>{reason}</small>
                ))}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <h2>לפי נושא, מהחלש לחזק</h2>
      {pictures.length === 0 && <p className="muted">אין תרגול עדיין.</p>}
      <div className="list">
        {pictures.map((p) => (
          <details key={p.id} className="chapter-fold">
            <summary className="row">
              <span>
                <strong>{p.title}</strong>
                <small>
                  תרגלו {p.practiced} מתוך {students.length}
                  {p.weak.length > 0 && `, מתקשים: ${p.weak.length}`}
                </small>
                <span className="meter" data-level={p.rate >= 80 ? 'strong' : p.rate >= 50 ? 'improving' : undefined}>
                  <i style={{ width: `${p.rate}%` }} />
                </span>
              </span>
              <strong>{p.rate}%</strong>
              <FoldArrow />
            </summary>
            <ul>
              {p.weak.length === 0 && <li className="row muted">אין מי שטועה בו הרבה.</li>}
              {p.weak.map((s) => (
                <li key={s.uid}>
                  <a className="row" href={student(s.uid)}>
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <p className="muted">האחוז הוא ההצלחה בעשר התשובות האחרונות של כל תלמיד בנושא.</p>
    </>
  )
}
