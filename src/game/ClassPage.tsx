import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { items, KIND_NAMES, type Item } from '../../content/items'
import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import { STAT_KEYS, usePlayers, type MyCard, type Player, type StatKey } from './card'
import { formatPoints, gameState, ITEM_POINTS, levelOf, WINS_FOR_ITEM, type GameState } from './rules'

const STAT_NAMES: Record<StatKey, string> = {
  record: 'ניצחונות והפסדים',
  rate: 'אחוז ניצחונות',
  streak: 'הרצף הארוך ביותר',
  items: 'סקינים',
}

const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? id

export function ClassPage({ card }: { card: MyCard }) {
  const { profile } = useSession()
  const game = gameState(profile.progress)
  return (
    <>
      <h1>הנקודות והכיתה</h1>
      <LevelCard game={game} />
      <MyItems game={game} />
      <Classmates />
      <MyStats game={game} card={card} />
    </>
  )
}

export function LevelCard({ game }: { game: GameState }) {
  return (
    <div className="card">
      <div className="row">
        <strong>רמה {game.level}</strong>
        <strong>{formatPoints(game.points)} נקודות</strong>
      </div>
      <span className="meter">
        <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
      </span>
      <small>
        עוד {formatPoints(game.levelSize - game.intoLevel)} נקודות לרמה {game.level + 1}
      </small>
    </div>
  )
}

function Classmates() {
  const { user, profile } = useSession()
  const className = useClassName(profile.classId)
  const { players, error } = usePlayers(profile.classId)
  return (
    <section>
      <h2>{className ?? 'הכיתה שלי'}</h2>
      {!profile.classId && (
        <p>
          כדי לראות את הכיתה ולהופיע בה, <a href="#/account">מצטרפים עם קוד כיתה</a>.
        </p>
      )}
      {error && <p className="feedback wrong">{error}</p>}
      {profile.classId && !error && !players && <p className="muted">טוען…</p>}
      {players && (
        <ul className="list">
          {players.map((p) => (
            <li key={p.uid} className="row">
              <span>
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
        </ul>
      )}
    </section>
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

function MyStats({ game, card }: { game: GameState; card: MyCard }) {
  const { profile } = useSession()
  const values: Record<StatKey, string> = {
    record: `ניצחונות: ${game.wins}, הפסדים: ${game.losses}`,
    rate: game.rate === null ? 'עוד אין' : `${game.rate}%`,
    streak: String(game.streak),
    items: String(game.items.length),
  }
  return (
    <section>
      <h2>הסטטיסטיקות שלי</h2>
      <p className="muted">
        ניצחון הוא תשובה נכונה בניסיון הראשון או השני. השם והנקודות תמיד גלויים לכיתה, וכאן בוחרים מה עוד להראות. מנהל הכיתה רואה
        את כל התשובות.
      </p>
      {card.error && <p className="feedback wrong">{card.error}</p>}
      <ul className="list">
        {STAT_KEYS.map((key) => (
          <li key={key} className="row">
            <span>
              <strong>{STAT_NAMES[key]}</strong>
              <small>{values[key]}</small>
            </span>
            {profile.classId && (
              <label className="check">
                <input
                  type="checkbox"
                  disabled={!card.ready}
                  checked={card.shown.includes(key)}
                  onChange={(e) => card.setShown(key, e.target.checked)}
                />
                להראות לכיתה<span className="sr">: {STAT_NAMES[key]}</span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function MyItems({ game }: { game: GameState }) {
  const { user, profile } = useSession()
  const [error, setError] = useState<string | null>(null)

  function choose(item: Item, on: boolean) {
    setError(null)
    updateDoc(doc(db, 'users', user.uid), { [`skins.${item.kind}`]: on ? item.id : deleteField() }).catch((e) =>
      setError(errorText(e)),
    )
  }

  return (
    <section>
      <h2>הסקינים שלי</h2>
      <p className="muted">
        סקין משנה איך הכלי נראה בשאלות. כל סקין מוסיף גם {formatPoints(ITEM_POINTS)} נקודות.
      </p>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="list">
        {items.map((item) => (
          <li key={item.id} className="row">
            <span>
              <strong>{item.name}</strong>
              <small>{KIND_NAMES[item.kind]}</small>
            </span>
            {game.items.includes(item) ? (
              <label className="check">
                <input
                  type="checkbox"
                  checked={profile.skins?.[item.kind] === item.id}
                  onChange={(e) => choose(item, e.target.checked)}
                />
                להציג בשאלות<span className="sr">: {item.name}</span>
              </label>
            ) : (
              <HowToGet item={item} />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function HowToGet({ item }: { item: Item }) {
  const { profile } = useSession()
  const subtopic = item.subtopicId ? findSubtopic(item.subtopicId)?.subtopic : undefined
  if (!subtopic?.templates.length) return <small>בקרוב, עם הנושא {subtopic?.title ?? item.comingWith}</small>
  return (
    <a href={`#/practice/${subtopic.id}`}>
      <small>
        {profile.progress[subtopic.id]?.correct ?? 0} מתוך {WINS_FOR_ITEM} ניצחונות ב״{subtopic.title}״
      </small>
    </a>
  )
}
