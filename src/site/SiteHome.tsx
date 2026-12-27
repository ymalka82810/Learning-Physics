import { Empty, Framed } from '../shared/Framed'
import { useState } from 'react'
import { approveClassRequest, rejectClassRequest, useClassRequests } from '../account/classRequests'
import { percent } from '../admin/activityText'
import { Tiles } from '../admin/Tiles'
import { useLoaded } from '../admin/useLoaded'
import { formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { errorText } from '../shared/errors'
import { loadSite } from './data'
import type { ClassStats } from './stats'

/** המסך הראשון של מנהל האתר: כמה כיתות ואנשים יש, ומה קורה בכל כיתה */
export function SiteHome() {
  const { data, error, run } = useLoaded(loadSite)
  // אחרי אישור של כיתה טוענים את הרשימה מחדש
  const reload = () => void run(async () => {})
  return (
    <Framed>
      <h1>ניהול האתר</h1>
      {error && <p className="feedback wrong">{error}</p>}
      {!data && !error && <Loading />}
      <Requests onApproved={reload} />
      {data && (
        <>
          <Tiles
            items={[
              ['כיתות', formatPoints(data.classes.length)],
              ['תלמידים בכיתות', formatPoints(data.all.students)],
              ['מורים', formatPoints(data.teachers)],
              ['נכנסו השבוע', `${data.all.active} מתוך ${data.all.students}`],
              ['שאלות ושלבים', formatPoints(data.all.answered)],
              ['הצלחה', percent(data.all.correct, data.all.answered)],
            ]}
          />
          <h2>הכיתות</h2>
          {data.classes.length === 0 && <Empty picture="house">עוד אין כיתות.</Empty>}
          <ul className="list cards">
            {data.classes.map((c) => (
              <ClassRow key={c.info.id} stats={c} />
            ))}
          </ul>
        </>
      )}
    </Framed>
  )
}

/** בקשות לפתוח כיתה, שמחכות לאישור */
function Requests({ onApproved }: { onApproved: () => void }) {
  const requests = useClassRequests()
  const [error, setError] = useState<string | null>(null)
  const run = (action: () => Promise<unknown>) =>
    action()
      .then(() => setError(null))
      .catch((e) => setError(errorText(e)))
  if (requests.length === 0) return null
  return (
    <>
      <h2>בקשות לפתוח כיתה</h2>
      {error && <p className="feedback wrong">{error}</p>}
      {requests.map((r) => (
        <div key={r.uid} className="card">
          <p>
            <strong>{r.className}</strong>
          </p>
          <p>
            {r.name}, <span dir="ltr">{r.email}</span>
          </p>
          <div className="actions">
            <button type="button" className="button primary" onClick={() => run(() => approveClassRequest(r).then(onApproved))}>
              אישור
            </button>
            <button type="button" className="button quiet" onClick={() => run(() => rejectClassRequest(r))}>
              דחייה
            </button>
          </div>
        </div>
      ))}
    </>
  )
}

function ClassRow({ stats: c }: { stats: ClassStats }) {
  const s = c.summary
  return (
    <li>
      <a className="row" href={`#/classes/${c.info.id}`}>
        <span>
          <strong>{c.info.name}</strong>
          <small>{c.info.teacher ? `מורה: ${c.info.teacher}` : c.hasTeacher ? 'יש מורה' : 'אין מורה'}</small>
          <small>{!s ? 'עוד אין מספרים' : s.students === 0 ? 'עוד אין תלמידים' : `השבוע נכנסו ${s.active} מתוך ${s.students} תלמידים`}</small>
        </span>
        <span className="student-side">
          <strong>{percent(s?.correct ?? 0, s?.answered ?? 0)}</strong>
          <small>הצלחה</small>
        </span>
      </a>
    </li>
  )
}
