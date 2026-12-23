import { useState, type CSSProperties } from 'react'
import { chapters } from '../../content/story'
import type { ScientistCard, Trophy } from '../game/awards'
import './awards.css'

/*
 * הגביעים והקלפים שצוירו בבלנדר (art/render_awards.py). כשהם מופיעים הם נכנסים בסיבוב,
 * ונגיעה בהם מסובבת אותם שוב.
 */

const art = (name: string) => `url(awards/${name}.webp)`

/** סיבוב מחדש בכל נגיעה: מפתח חדש מפעיל את האנימציה מההתחלה */
function useReplay() {
  const [turn, setTurn] = useState(0)
  return [turn, () => setTurn(turn + 1)] as const
}

export function TrophyArt({ chapter, trophy, delay = 0 }: { chapter: number; trophy: Trophy; delay?: number }) {
  const [turn, replay] = useReplay()
  const image = art(`trophy-${chapters[chapter]!.land}${trophy === 'gold' ? '-gold' : ''}`)
  const picture = <span key={turn} className="trophy-art" style={{ backgroundImage: image, '--delay': `${turn ? 0 : delay}ms` } as CSSProperties} />
  if (!trophy) return <span className="trophy-art locked" style={{ backgroundImage: image }} />
  return (
    <button type="button" className="award-spin" onClick={replay} aria-label="לסובב את הגביע">
      {picture}
    </button>
  )
}

export function CardView({ card, delay = 0 }: { card: ScientistCard; delay?: number }) {
  const [turn, replay] = useReplay()
  return (
    <div className="scientist-card" onClick={replay}>
      <div key={turn} className="card-turn" style={{ '--delay': `${turn ? 0 : delay}ms` } as CSSProperties}>
        <div className="card-face" style={{ backgroundImage: art(`card-${card.who}`) }}>
          <div className="card-text">
            <strong>{card.name}</strong>
            <small>{card.fact}</small>
          </div>
        </div>
        <div className="card-face card-back" style={{ backgroundImage: art('card-back') }} aria-hidden="true" />
      </div>
    </div>
  )
}

export function HiddenCard() {
  return (
    <div className="scientist-card">
      <div className="card-face card-locked" style={{ backgroundImage: art('card-back') }}>
        <small>עוד לא שלכם</small>
      </div>
    </div>
  )
}
