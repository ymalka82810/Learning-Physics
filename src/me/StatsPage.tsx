import type { CSSProperties, ReactNode } from 'react'
import { useSession } from '../account/session'
import { STAT_KEYS, type MyCard, type StatKey } from '../game/card'
import { gameState } from '../game/rules'
import { Icon } from './Rows'

const STAT_NAMES: Record<StatKey, string> = {
  record: 'הצלחות וכישלונות',
  rate: 'אחוז הצלחות',
  streak: 'הרצף הארוך ביותר',
  items: 'סקינים',
}

export function StatsPage({ card }: { card: MyCard }) {
  const { profile } = useSession()
  const game = gameState(profile.progress)
  const pictures: Record<StatKey, ReactNode> = {
    record: (
      <span className="stat-record">
        <span>
          <b>{game.wins}</b>
          <small>הצלחות</small>
        </span>
        <span>
          <b>{game.losses}</b>
          <small>כישלונות</small>
        </span>
      </span>
    ),
    // טבעת שמתמלאת לפי האחוז
    rate: (
      <b className="stat-ring" style={{ '--part': `${game.rate ?? 0}%` } as CSSProperties}>
        <span>{game.rate === null ? 'עוד אין' : `${game.rate}%`}</span>
      </b>
    ),
    streak: <b className="stat-number">{game.streak}</b>,
    items: <b className="stat-number">{game.items.length}</b>,
  }
  return (
    <>
      {card.error && <p className="feedback wrong">{card.error}</p>}
      <ul className="stat-grid">
        {STAT_KEYS.map((key) => {
          const shown = card.shown.includes(key)
          return (
            <li key={key}>
              <strong>{STAT_NAMES[key]}</strong>
              <div>{pictures[key]}</div>
              {profile.classId && (
                <button type="button" className="stat-share" aria-pressed={shown} disabled={!card.ready} onClick={() => card.setShown(key, !shown)}>
                  <Icon name="eye" />
                  {shown ? 'הכיתה רואה' : 'להראות לכיתה'}
                  <span className="sr">: {STAT_NAMES[key]}</span>
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
