import { items } from '../../content/items'
import { useClassName } from '../account/classes'
import { JoinClassForm } from '../account/JoinClassPage'
import { useSession } from '../account/session'
import { usePlayers, type Player } from './card'
import { formatPoints, levelOf } from './rules'
import { Loading } from '../nerdy/Loading'

const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? id

/** הדירוג של הכיתה. מה שכל אחד מראה נבחר בעמוד הסטטיסטיקות שלו. */
export function ClassPage() {
  const { user, profile } = useSession()
  const className = useClassName(profile.classId)
  const { players, error } = usePlayers(profile.classId)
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
      {error && <p className="feedback wrong">{error}</p>}
      {!error && !players && <Loading />}
      {players && (
        <ol className="list">
          {players.map((p, i) => (
            <li key={p.uid} className="row" data-me={p.uid === user.uid}>
              <span className="rank">{i + 1}</span>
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
      )}
      <p>
        <a href="#/me/stats">מה הכיתה רואה עליי?</a>
      </p>
    </>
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
