import { items } from '../../content/items'
import { useEffect } from 'react'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { Formula } from '../questions/Formula'
import { teachesClass, usePlayers, type Player } from './card'
import { syncCards } from './missingCards'
import './leaderboard.css'
import { FrameArt, rankFrame } from '../me/Avatar'
import { RankTag } from './RankTag'
import { formatPoints, levelOf } from './rules'

const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? id

/** הנוסחה שעל כל מקום בדוכן, מהראשון לשלישי */
const FORMULAS = ['E=mc²', 'F=m·a', 'v = Δx / t']

/**
 * לוח המובילים: שלושת הראשונים על דוכן, והשאר ברשימה. התמונה של כל אחד בתוך כדור בדולח,
 * ואלקטרונים מקיפים אותו. הדוכן תמיד מלא: מקום שאין בו עדיין תלמיד נראה אותו דבר, רק בלי אדם.
 * מה שמוצג מעבר לשם ולניקוד נבחר בעמוד הסטטיסטיקות של כל אחד.
 */
export function Leaderboard({ classId }: { classId: string }) {
  const { players, error } = usePlayers(classId)
  const { actualRole } = useSession()
  const manages = actualRole?.role === 'head' || teachesClass(actualRole, classId)
  useEffect(() => {
    // כישלון כאן לא פוגע בלוח עצמו
    if (manages) syncCards(classId).catch((e) => console.warn('card', e))
  }, [classId, manages])
  if (error) return <p className="feedback wrong">{error}</p>
  if (!players) return <Loading />
  return <Board players={players} />
}

/**
 * players כבר מסודרים. apples: דירוג של המטע, לפי תפוחים, בלי נקודות, דרגות וסטטיסטיקות.
 * pin: השורה שלי נשארת תמיד בתחתית, גם כשאני על הדוכן
 */
export function Board({ players, apples, pin }: { players: readonly (Player & { apples?: number })[]; apples?: boolean; pin?: boolean }) {
  const { user } = useSession()
  const rest = players.slice(3)
  const mine = players.findIndex((p) => p.uid === user.uid)
  return (
    <div className="board">
      <ol className="podium">
        {FORMULAS.map((formula, i) => {
          const p = players[i]
          const me = p?.uid === user.uid
          return (
            <li key={p?.uid ?? formula} data-place={i + 1} data-me={me} aria-label={p ? undefined : `מקום ${i + 1} פנוי`}>
              {i === 0 && <Apple />}
              <Orb player={p} />
              <span className="rank">{i + 1}</span>
              <div className="block">
                {p && (
                  <>
                    <strong>
                      {p.name}
                      {me && ' (אני)'}
                    </strong>
                    {apples ? (
                      <>
                        <b>{formatPoints(p.apples ?? 0)}</b>
                        <small>תפוחים</small>
                      </>
                    ) : (
                      <>
                        <b>{formatPoints(p.points)}</b>
                        <small>נקודות, דרגה {levelOf(p.points)}</small>
                        <RankTag level={levelOf(p.points)} />
                        <SharedStats player={p} />
                      </>
                    )}
                  </>
                )}
                <i aria-hidden="true" dir="ltr">
                  <Formula math={formula} />
                </i>
              </div>
            </li>
          )
        })}
      </ol>
      {players.length === 0 && <p className="muted">עוד אין כאן תלמידים. מי שמצטרף מופיע אחרי הכניסה הראשונה.</p>}
      {rest.length > 0 && (
        <ol className="ranks" start={4}>
          {rest.map((p, i) => (
            <Row key={p.uid} player={p} place={i + 4} me={p.uid === user.uid} apples={apples} />
          ))}
        </ol>
      )}
      {/* מי שרחוק למטה רואה את המקום שלו בלי לגלול */}
      {mine >= (pin ? 0 : 7) && (
        <ol className="ranks pinned" aria-hidden="true">
          <Row player={players[mine]!} place={mine + 1} me apples={apples} />
        </ol>
      )}
    </div>
  )
}

function Row({ player, place, me, apples }: { player: Player & { apples?: number }; place: number; me: boolean; apples?: boolean }) {
  return (
    <li data-me={me}>
      <span className="rank">{place}</span>
      <Orb player={player} />
      <span className="who">
        <strong>
          {player.name}
          {me && ' (אני)'}
        </strong>
        {!apples && <RankTag level={levelOf(player.points)} />}
        {!apples && <SharedStats player={player} />}
      </span>
      <span className="score">
        <strong>{formatPoints(apples ? (player.apples ?? 0) : player.points)}</strong>
        <small>{apples ? 'תפוחים' : `דרגה ${levelOf(player.points)}`}</small>
      </span>
    </li>
  )
}

/** כדור בדולח עם התמונה. מי שאין לו תמונה מקבל את האות הראשונה של השם, ובמקום פנוי הכדור ריק. */
function Orb({ player }: { player?: Player }) {
  return (
    <span className="orb" aria-hidden="true" data-frame={player && rankFrame(player.frame, levelOf(player.points))}>
      <span className="glass">
        {player?.name.slice(0, 1)}
        {player?.photo && <img src={player.photo} alt="" referrerPolicy="no-referrer" />}
      </span>
      {player && <FrameArt id={player.frame} />}
      <svg viewBox="0 0 100 100">
        {[0, 60, 120].map((angle, i) => (
          <g key={angle} transform={`rotate(${angle} 50 50)`}>
            <ellipse cx="50" cy="50" rx="48" ry="17" />
            <circle r="3.6">
              <animateMotion dur={`${2.6 + i * 0.7}s`} repeatCount="indefinite" path="M2 50a48 17 0 1 0 96 0a48 17 0 1 0 -96 0" />
            </circle>
          </g>
        ))}
      </svg>
    </span>
  )
}

/** במקום כתר: התפוח של ניוטון */
function Apple() {
  return (
    <svg className="crown" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 7C8 4 2 6 3 13c1 6 5 11 9 8 4 3 8-2 9-8 1-7-5-9-9-6z" />
      <path className="stem" d="M12 7c0-3 1-4 4-5M12 4C10 2 8 2 7 3c1 2 3 2 5 1" />
    </svg>
  )
}

function SharedStats({ player }: { player: Player }) {
  const { record, rate, streak, items: owned } = player.stats
  return (
    <>
      {record && (
        <small>
          הצלחות: {record.wins}, כישלונות: {record.losses}
        </small>
      )}
      {rate !== undefined && <small>אחוז הצלחות: {rate}%</small>}
      {streak !== undefined && <small>רצף: {streak}</small>}
      {owned && owned.length > 0 && <small>סקינים: {owned.map(itemName).join(', ')}</small>}
    </>
  )
}
