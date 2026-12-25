import { useState } from 'react'
import { chapters } from '../../content/story'
import type { ScientistCard, Trophy } from '../game/awards'
import './awards.css'

/*
 * הגביעים והקלפים שצוירו בבלנדר (art/render_awards.py). באוסף הם עומדים במקום, ונגיעה בהם
 * מסובבת אותם. כשפותחים אותם ממתנה (intro) הם נכנסים בסיבוב.
 */

const art = (name: string) => `url(awards/${name}.webp)`

/** סיבוב מחדש בכל נגיעה: מפתח חדש מפעיל את האנימציה מההתחלה */
function useReplay() {
  const [turn, setTurn] = useState(0)
  return [turn, () => setTurn(turn + 1)] as const
}

export function TrophyArt({ chapter, trophy, intro }: { chapter: number; trophy: Trophy; intro?: boolean }) {
  const [turn, replay] = useReplay()
  const image = art(`trophy-${chapters[chapter]!.land}${trophy === 'gold' ? '-gold' : ''}`)
  const picture = <span key={turn} className={intro || turn ? 'trophy-art turning' : 'trophy-art'} style={{ backgroundImage: image }} />
  if (!trophy) return <span className="trophy-art locked" style={{ backgroundImage: image }} />
  return (
    <button type="button" className="award-spin" onClick={replay} aria-label="לסובב את הגביע">
      {picture}
    </button>
  )
}

export function CardView({ card, intro }: { card: ScientistCard; intro?: boolean }) {
  const [turn, replay] = useReplay()
  return (
    <div className="scientist-card" onClick={replay}>
      <div key={turn} className={intro || turn ? 'card-turn turning' : 'card-turn'}>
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
