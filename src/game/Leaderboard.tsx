import { items } from '../../content/items'
import { useEffect, useRef, useState } from 'react'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { Formula } from '../questions/Formula'
import { teachesClass, usePlayers, type Player } from './card'
import { syncCards } from './missingCards'
import './leaderboard.css'
import { FrameArt, rankFrame } from '../me/Avatar'
import { BittenApple } from './BittenApple'
import { RankTag } from './RankTag'
import { levelOf, pts } from './rules'

const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? id

/** הנוסחה שעל כל מקום בדוכן, מהראשון לשלישי */
const FORMULAS = ['E=mc²', 'F=m·a', 'Δx=v·t']

/**
 * לוח המובילים: שלושת הראשונים על דוכן, והשאר ברשימה. התמונה של כל אחד בתוך כדור בדולח,
 * ואלקטרונים מקיפים אותו. הדוכן תמיד מלא: מקום שאין בו עדיין תלמיד נראה אותו דבר, רק בלי אדם.
 * מה שמוצג מעבר לשם ולניקוד נבחר בעמוד הסטטיסטיקות של כל אחד.
 */
export function Leaderboard({ classId }: { classId: string }) {
  const { players, error } = usePlayers(classId)
  const { actualRole } = useSession()
  const manages = teachesClass(actualRole, classId)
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
  const [chosen, setChosen] = useState<string | null>(null)
  const open = apples ? undefined : setChosen
  const at = players.findIndex((p) => p.uid === chosen)
  // הניקוד הארוך ביותר ברשימה. כל שורה שומרת לו מקום, כדי שהנקודות יעמדו באמצע אותה עמודה
  const widest = pts(Math.max(0, ...players.filter((_, i) => i >= 3 || i === mine).map((p) => p.points)))
  return (
    <div className="board">
      <ol className="podium">
        {FORMULAS.map((formula, i) => {
          const p = players[i]
          const me = p?.uid === user.uid
          return (
            <li key={p?.uid ?? formula} data-place={i + 1} data-me={me} aria-label={p ? undefined : `מקום ${i + 1} פנוי`}>
              <Orb player={p} />
              {p && open && <Open player={p} onOpen={open} />}
              <span className="rank">{i + 1}</span>
              <div className="block">
                {p && (
                  <>
                    <strong>
                      {p.name}
                      {me && ' (אני)'}
                    </strong>
                    {apples ? (
                      <BittenApple count={p.apples ?? 0} />
                    ) : (
                      <b>{pts(p.points)}</b>
                    )}
                  </>
                )}
                {/* התגית צמודה לנוסחה, בתחתית העמודה */}
                <div className="foot">
                  {p && !apples && <RankTag level={levelOf(p.points)} />}
                  <i aria-hidden="true" dir="ltr">
                    <Formula math={formula} />
                  </i>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {players.length === 0 && <p className="muted">עוד אין כאן תלמידים. מי שמצטרף מופיע אחרי הכניסה הראשונה.</p>}
      {rest.length > 0 && (
        <ol className="ranks" start={4}>
          {rest.map((p, i) => (
            <Row key={p.uid} player={p} place={i + 4} me={p.uid === user.uid} apples={apples} widest={widest} onOpen={open} />
          ))}
        </ol>
      )}
      {/* מי שרחוק למטה רואה את המקום שלו בלי לגלול */}
      {mine >= (pin ? 0 : 7) && (
        <ol className="ranks pinned" aria-hidden="true">
          <Row player={players[mine]!} place={mine + 1} me apples={apples} widest={widest} onOpen={open} copy />
        </ol>
      )}
      {at >= 0 && <PlayerDialog player={players[at]!} place={at + 1} onClose={() => setChosen(null)} />}
    </div>
  )
}

/** כפתור שקוף על כל המקום בדוכן או בשורה. copy: השורה המוצמדת, שכבר יש לה כפתור למעלה */
function Open({ player, onOpen, copy }: { player: Player; onOpen: (uid: string) => void; copy?: boolean }) {
  return <button type="button" className="open-player" aria-label={`הפרטים של ${player.name}`} tabIndex={copy ? -1 : undefined} onClick={() => onOpen(player.uid)} />
}

function Row({ player, place, me, apples, widest, onOpen, copy }: { player: Player & { apples?: number }; place: number; me: boolean; apples?: boolean; widest: string; onOpen?: (uid: string) => void; copy?: boolean }) {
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
      </span>
      <span className="score" data-widest={apples ? undefined : widest}>
        {apples ? <BittenApple count={player.apples ?? 0} /> : <strong>{pts(player.points)}</strong>}
      </span>
      {onOpen && <Open player={player} onOpen={onOpen} copy={copy} />}
    </li>
  )
}

/** כל אלקטרון שמסתובב עולה למעבד גם כשהוא מחוץ למסך, ובכיתה של 60 זה מתקע טלפון חלש. לכן הם זזים רק בשורות שרואים */
let watcher: IntersectionObserver | undefined
function stillWhenAway(orb: HTMLElement) {
  if (typeof IntersectionObserver === 'undefined') return
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) target.toggleAttribute('data-away', !isIntersecting)
    },
    { rootMargin: '100px' },
  )
  watcher.observe(orb)
  return () => watcher?.unobserve(orb)
}

/** כדור בדולח עם התמונה. מי שאין לו תמונה מקבל את האות הראשונה של השם, ובמקום פנוי הכדור ריק. */
function Orb({ player }: { player?: Player }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => stillWhenAway(ref.current!), [])
  return (
    <span ref={ref} className="orb" aria-hidden="true" data-frame={player && rankFrame(player.frame, levelOf(player.points))}>
      <span className="glass">
        {player?.name.slice(0, 1)}
        {player?.photo && <img src={player.photo} alt="" referrerPolicy="no-referrer" />}
      </span>
      {player && <FrameArt id={player.frame} />}
      <svg viewBox="0 0 100 100">
        {[0, 60, 120].map((angle, i) => (
          <g key={angle} transform={`rotate(${angle} 50 50)`}>
            {/* שוליים בהירים מתחת לקו, נראים רק כשיש מסגרת */}
            <ellipse className="halo" cx="50" cy="50" rx="48" ry="17" />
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

/** הכרטיס שנפתח בלחיצה: מי זה, ומה בחר להראות לכיתה */
function PlayerDialog({ player, place, onClose }: { player: Player; place: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const { record, rate, streak, items: owned } = player.stats
  const shown: [string, string][] = []
  if (record) shown.push(['הצלחות', String(record.wins)], ['כישלונות', String(record.losses)])
  if (rate !== undefined) shown.push(['אחוז הצלחות', `${rate}%`])
  if (streak !== undefined) shown.push(['רצף', String(streak)])
  return (
    <dialog ref={dialog} className="player-card" aria-label={player.name} onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div>
        <Orb player={player} />
        <h2>{player.name}</h2>
        <RankTag level={levelOf(player.points)} />
        <p>
          מקום {place} · {pts(player.points)}
        </p>
        {shown.length > 0 && (
          <dl>
            {shown.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {owned && owned.length > 0 && (
          <>
            <h3>סקינים</h3>
            <ul>
              {owned.map((id) => (
                <li key={id}>{itemName(id)}</li>
              ))}
            </ul>
          </>
        )}
        <button type="button" className="button primary" onClick={() => dialog.current?.close()}>
          סגירה
        </button>
      </div>
    </dialog>
  )
}
