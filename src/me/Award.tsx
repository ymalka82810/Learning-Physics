import { chapters } from '../../content/story'
import type { ScientistCard } from '../../content/scientists'
import { hiddenAchievements, MEDAL_ART, type Medal } from '../../content/achievements'
import { WORLD_KEY } from '../../content/worlds'
import type { Trophy } from '../game/awards'
import './awards.css'

/*
 * הגביעים והקלפים שצוירו בבלנדר (art/render_awards.py). באוסף הם פשוט עומדים במקום, ונגיעה פותחת אותם
 * בכרטיס צף (Showcase). הגביע מסתובב (turn) רק שם ובפתיחת מתנה.
 */

const art = (name: string) => `url(awards/${name}.webp)`

export const TrophyArt = ({ chapter, trophy, turn }: { chapter: number; trophy: Trophy; turn?: boolean }) => (
  <Cup name={`trophy-${chapters[chapter]!.land}${trophy === 'gold' ? '-gold' : ''}`} owned={!!trophy} turn={turn} />
)

export const WorldTrophyArt = ({ owned, turn }: { owned: boolean; turn?: boolean }) => <Cup name={`world-${WORLD_KEY}`} owned={owned} turn={turn} />

// עומד: תמונה אחת קטנה (still), שנטענת מהר. מסתובב: הרצועה המלאה
function Cup({ name, owned, turn }: { name: string; owned: boolean; turn?: boolean }) {
  if (turn) return <span className="trophy-art turning" style={{ backgroundImage: art(name) }} />
  return <span className={owned ? 'trophy-art still' : 'trophy-art still locked'} style={{ backgroundImage: art(`still/${name}`) }} />
}

/** מדליה של הישג. בלי medal היא עוד לא הושגה, ומוצגת חיוורת. להישג נסתר יש ציור אחד */
export function MedalArt({ id, medal, hidden }: { id: string; medal?: Medal; hidden?: boolean }) {
  const secret = hidden || hiddenAchievements.some((a) => a.id === id)
  const image = art(secret ? `medal-${id}` : `medal-${id}-${MEDAL_ART[(medal ?? 1) - 1]}`)
  const owned = secret ? id !== 'secret' : !!medal
  return <span className={`medal-art${owned ? '' : ' locked'}`} data-gold={medal === 3} style={{ backgroundImage: image }} aria-hidden="true" />
}

export function CardView({ card }: { card: ScientistCard }) {
  return (
    <div className="scientist-card" data-kind={card.kind}>
      <div className="card-turn">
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
