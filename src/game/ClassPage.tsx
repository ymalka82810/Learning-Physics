import { Leaderboard } from './Leaderboard'
import { useClassName } from '../account/classes'
import { JoinStatus } from '../account/JoinClassPage'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { useTeacher } from '../teacher/current'

/** לוח המובילים של הכיתה. מורה רואה את הלוח של הכיתה שכתובה בראש המסך. */
export function ClassPage() {
  const { profile, role } = useSession()
  const className = useClassName(profile.classId)
  if (role) return <ManagedClass />
  if (!profile.classId)
    return (
      <>
        <h1>הכיתה</h1>
        <p>כדי לראות את הכיתה ולהופיע בה, מצטרפים דרך קישור הזמנה.</p>
        <JoinStatus />
      </>
    )
  return (
    <>
      <h1>{className ?? 'הכיתה שלי'}</h1>
      <Leaderboard classId={profile.classId} />
      <p>
        <a className="button small" href="#/me/stats">
          מה הכיתה רואה עליי?
        </a>
      </p>
      <p className="muted">המורה של הכיתה רואה גם את התשובות שלכם, מתי תרגלתם וכמה זמן.</p>
    </>
  )
}

function ManagedClass() {
  const { info, classes, error } = useTeacher()
  return (
    <>
      <h1>דירוג</h1>
      {error && <p className="feedback wrong">{error}</p>}
      {!error && !classes && <Loading />}
      {classes?.length === 0 && (
        <p>
          עוד אין כיתות. <a href="#/me/new-class">פתיחת כיתה</a>
        </p>
      )}
      {info && <Leaderboard key={info.id} classId={info.id} />}
    </>
  )
}
