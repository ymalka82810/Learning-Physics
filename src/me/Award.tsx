import { useState } from 'react'
import { chapters } from '../../content/story'
import type { ScientistCard } from '../../content/scientists'
import { hiddenAchievements, MEDAL_ART, type Medal } from '../../content/achievements'
import { WORLD_KEY } from '../../content/worlds'
import type { Trophy } from '../game/awards'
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

export const TrophyArt = ({ chapter, trophy, intro }: { chapter: number; trophy: Trophy; intro?: boolean }) => (
  <Cup name={`trophy-${chapters[chapter]!.land}${trophy === 'gold' ? '-gold' : ''}`} owned={!!trophy} intro={intro} />
)

export const WorldTrophyArt = ({ owned, intro }: { owned: boolean; intro?: boolean }) => <Cup name={`world-${WORLD_KEY}`} owned={owned} intro={intro} />

function Cup({ name, owned, intro }: { name: string; owned: boolean; intro?: boolean }) {
  const [turn, replay] = useReplay()
  const image = art(name)
  const picture = <span key={turn} className={intro || turn ? 'trophy-art turning' : 'trophy-art'} style={{ backgroundImage: image }} />
  if (!owned) return <span className="trophy-art locked" style={{ backgroundImage: image }} />
  return (
    <button type="button" className="award-spin" onClick={replay} aria-label="לסובב את הגביע">
      {picture}
    </button>
  )
}

/** מדליה של הישג. בלי medal היא עוד לא הושגה, ומוצגת חיוורת. להישג נסתר יש ציור אחד */
export function MedalArt({ id, medal, hidden, intro }: { id: string; medal?: Medal; hidden?: boolean; intro?: boolean }) {
  const secret = hidden || hiddenAchievements.some((a) => a.id === id)
  const image = art(secret ? `medal-${id}` : `medal-${id}-${MEDAL_ART[(medal ?? 1) - 1]}`)
  const owned = secret ? id !== 'secret' : !!medal
  return <span className={`medal-art${intro ? ' turning' : ''}${owned ? '' : ' locked'}`} data-gold={medal === 3} style={{ backgroundImage: image }} aria-hidden="true" />
}

export function CardView({ card, intro }: { card: ScientistCard; intro?: boolean }) {
  const [turn, replay] = useReplay()
  return (
    <div className="scientist-card" data-kind={card.kind} onClick={replay}>
      <div key={turn} className={intro || turn ? 'card-turn turning' : 'card-turn'}>
        <div className="card-face" style={{ backgroundImage: art(`card-${card.art}`) }}>
          <div className="card-text">
            <strong>{card.name}</strong>
            <small>{card.fact}</small>
          </div>
          {card.kind === 'rare' && <b className="card-rare">נדיר</b>}
        </div>
        <div className="card-face card-back" style={{ backgroundImage: art('card-back') }} aria-hidden="true" />
      </div>
    </div>
  )
}

export function HiddenCard({ rare }: { rare?: boolean }) {
  return (
    <div className="scientist-card">
      <div className="card-face card-locked" style={{ backgroundImage: art('card-back') }}>
        <small>{rare ? 'קלף נדיר' : 'עוד לא שלכם'}</small>
      </div>
    </div>
  )
}

/** קלף הפוך שאפשר לבחור */
export const FaceDown = ({ onClick, label, rare }: { onClick: () => void; label: string; rare?: boolean }) => (
  <button type="button" className="scientist-card face-down" data-kind={rare ? 'rare' : undefined} onClick={onClick} aria-label={label}>
    <span className="card-face" style={{ backgroundImage: art('card-back') }} />
  </button>
)
