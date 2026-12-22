import { useEffect, useState } from 'react'
import { items } from '../../content/items'
import { loadClasses, type ClassInfo } from '../admin/data'
import { errorText } from '../shared/errors'
import { useClassName } from '../account/classes'
import { JoinClassForm } from '../account/JoinClassPage'
import { useSession } from '../account/session'
import { usePlayers, type Player } from './card'
import { formatPoints, levelOf } from './rules'
import { Loading } from '../nerdy/Loading'

const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? id

/** לוח המובילים של הכיתה. מנהל שלא שייך לכיתה רואה את הלוחות של הכיתות שהוא מנהל. */
export function ClassPage() {
  const { profile, role } = useSession()
  const className = useClassName(profile.classId)
  if (!profile.classId && role) return <ManagedClasses />
  if (!profile.classId)
    return (
      <>
        <h1>הכיתה</h1>
        <p>כדי לראות את הכיתה ולהופיע בה, מצטרפים עם קוד.</p>
        <JoinClassForm />
      </>
    )
  return (
    <>
      <h1>{className ?? 'הכיתה שלי'}</h1>
      <Leaderboard classId={profile.classId} />
      <p>
        <a href="#/me/stats">מה הכיתה רואה עליי?</a>
      </p>
    </>
  )
}

function ManagedClasses() {
  const { role } = useSession()
  const [classes, setClasses] = useState<ClassInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    loadClasses(role!).then(setClasses, (e) => setError(errorText(e)))
  }, [role])
  return (
    <>
      <h1>הכיתה</h1>
      {error && <p className="feedback wrong">{error}</p>}
      {!error && !classes && <Loading />}
      {classes?.length === 0 && (
        <p>
          עוד אין כיתות. <a href="#/admin/classes">פתיחת כיתה</a>
        </p>
      )}
      {classes?.map((c) => (
        <section key={c.id}>
          <h2>{c.name}</h2>
          <Leaderboard classId={c.id} />
        </section>
      ))}
    </>
  )
}

/** כל חברי הכיתה לפי הנקודות. מה שכל אחד מראה מעבר לניקוד נבחר בעמוד הסטטיסטיקות שלו. */
function Leaderboard({ classId }: { classId: string }) {
  const { user } = useSession()
  const { players, error } = usePlayers(classId)
  if (error) return <p className="feedback wrong">{error}</p>
  if (!players) return <Loading />
  if (players.length === 0) return <p className="muted">עוד אין כאן תלמידים. מי שמצטרף מופיע אחרי הכניסה הראשונה.</p>
  return (
    <ol className="list">
      {players.map((p, i) => (
        <li key={p.uid} className="row" data-me={p.uid === user.uid}>
          <span className="rank" data-place={i + 1}>
            {i + 1}
          </span>
          <span className="grow">
            <strong>
              {p.name}
              {p.uid === user.uid && ' (אני)'}
            </strong>
            <SharedStats player={p} />
          </span>
          <span>
            <strong>{formatPoints(p.points)} נקודות</strong>
            <small>רמה {levelOf(p.points)}</small>
          </span>
        </li>
      ))}
    </ol>
  )
}

function SharedStats({ player }: { player: Player }) {
  const { record, rate, streak, items: owned } = player.stats
  return (
    <>
      {record && (
        <small>
          ניצחונות: {record.wins}, הפסדים: {record.losses}
        </small>
      )}
      {rate !== undefined && <small>אחוז ניצחונות: {rate}%</small>}
      {streak !== undefined && <small>רצף: {streak}</small>}
      {owned && owned.length > 0 && <small>סקינים: {owned.map(itemName).join(', ')}</small>}
    </>
  )
}
