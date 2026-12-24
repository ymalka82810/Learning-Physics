import { percent } from '../admin/activityText'
import { Tiles } from '../admin/Tiles'
import { useLoaded } from '../admin/useLoaded'
import { formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { loadSite } from './data'
import type { ClassStats } from './stats'

/** המסך הראשון של מנהל האתר: כמה כיתות ואנשים יש, ומה קורה בכל כיתה */
export function SiteHome() {
  const { data, error } = useLoaded(loadSite)
  return (
    <>
      <h1>ניהול האתר</h1>
      {error && <p className="feedback wrong">{error}</p>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <Tiles
            items={[
              ['כיתות', formatPoints(data.classes.length)],
              ['תלמידים בכיתות', formatPoints(data.all.students)],
              ['מורים', formatPoints(data.teachers)],
              ['נרשמו ואינם בכיתה', formatPoints(data.outside)],
            ]}
          />
          <h2>שבעת הימים האחרונים</h2>
          <Tiles
            items={[
              ['תלמידים שנכנסו', `${data.all.active} מתוך ${data.all.students}`],
              ['חשבונות חדשים', formatPoints(data.joined)],
            ]}
          />
          <h2>מאז ומתמיד</h2>
          <Tiles
            items={[
              ['שאלות ושלבים', formatPoints(data.all.answered)],
              ['הצלחה', percent(data.all.correct, data.all.answered)],
            ]}
          />
          <h2>הכיתות</h2>
          {data.classes.length === 0 && <p className="muted">עוד אין כיתות.</p>}
          <ul className="list">
            {data.classes.map((c) => (
              <ClassRow key={c.info.id} stats={c} />
            ))}
          </ul>
          <a className="button primary" href="#/classes/new">
            פתיחת כיתה
          </a>
        </>
      )}
    </>
  )
}

function ClassRow({ stats: c }: { stats: ClassStats }) {
  return (
    <li>
      <a className="row" href={`#/classes/${c.info.id}`}>
        <span>
          <strong>{c.info.name}</strong>
          <small>{teachersText(c.teachers)}</small>
          <small>
            {c.students === 0 ? 'עוד אין תלמידים' : `השבוע נכנסו ${c.active} מתוך ${c.students} תלמידים`}
            {c.waiting > 0 && `, מחכים לאישור: ${c.waiting}`}
          </small>
        </span>
        <span className="student-side">
          <strong>{percent(c.correct, c.answered)}</strong>
          <small>הצלחה</small>
        </span>
      </a>
    </li>
  )
}

const teachersText = (names: string[]) => (names.length === 0 ? 'עוד לא מונה מורה' : `${names.length === 1 ? 'מורה' : 'מורים'}: ${names.join(', ')}`)
