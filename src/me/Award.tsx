import { useSpin } from './spin'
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

// big: לפתיחת מתנה ולכרטיס הצף. הציור הקטן נשאר מתחתיו, ולכן רואים משהו גם לפני שהגדול נטען
const art = (name: string, big?: boolean) => (big ? `url(awards/big/${name}.webp), url(awards/${name}.webp)` : `url(awards/${name}.webp)`)

export const TrophyArt = ({ chapter, trophy, turn, big }: { chapter: number; trophy: Trophy; turn?: boolean; big?: boolean }) => (
  <Cup name={`trophy-${chapters[chapter]!.land}${trophy === 'gold' ? '-gold' : ''}`} owned={!!trophy} turn={turn} big={big} />
)

export const WorldTrophyArt = ({ owned, turn, big }: { owned: boolean; turn?: boolean; big?: boolean }) => <Cup name={`world-${WORLD_KEY}`} owned={owned} turn={turn} big={big} />

export const ClassCupArt = ({ owned, turn, big }: { owned: boolean; turn?: boolean; big?: boolean }) => <Cup name="class-cup" owned={owned} turn={turn} big={big} />

// עומד: תמונה אחת קטנה (still), שנטענת מהר. מסתובב: סיבוב אחד חלק וחד, ובסופו התמונה העומדת
function Cup({ name, owned, turn, big }: { name: string; owned: boolean; turn?: boolean; big?: boolean }) {
  const spin = useSpin(turn ? name : null)
  const image = big ? `url(awards/big/${name}.webp), url(awards/still/${name}.webp)` : `url(awards/still/${name}.webp)`
  if (spin) return <img className="trophy-art turning" src={spin} alt="" />
  return <span className={owned ? 'trophy-art still' : 'trophy-art still locked'} style={{ backgroundImage: image }} />
}


/** מדליה של הישג. בלי medal היא עוד לא הושגה, ומוצגת חיוורת. להישג נסתר יש ציור אחד */
export function MedalArt({ id, medal, hidden, big }: { id: string; medal?: Medal; hidden?: boolean; big?: boolean }) {
  const secret = hidden || hiddenAchievements.some((a) => a.id === id)
  const image = art(secret ? `medal-${id}` : `medal-${id}-${MEDAL_ART[(medal ?? 1) - 1]}`, big)
  const owned = secret ? id !== 'secret' : !!medal
  return <span className={`medal-art${owned ? '' : ' locked'}`} data-gold={medal === 3} style={{ backgroundImage: image }} aria-hidden="true" />
}

// קלף נדיר נראה אחרת לגמרי, גם מאחור: כתר, מסגרת זהב ואבני חן. לא כתוב עליו שום דבר
const backOf = (rare?: boolean) => (rare ? 'card-back-rare' : 'card-back')

export function CardView({ card, big }: { card: ScientistCard; big?: boolean }) {
  return (
    <div className="scientist-card" data-kind={card.kind}>
      <div className="card-turn">
        <div className="card-face">
          {/* תמונות אמיתיות ולא רקע: באנדרואיד רקע של קלף יצא לפעמים לבן. sync כדי שלא יצויר בלעדיהן */}
          <img className="card-art" src={`awards/card-${card.art}.webp`} alt="" decoding="sync" />
          {big && <img className="card-art" src={`awards/big/card-${card.art}.webp`} alt="" />}
          <div className="card-text">
            <strong>{card.name}</strong>
            <small>{card.fact}</small>
          </div>
        </div>
        <div className="card-face card-back" style={{ backgroundImage: art(backOf(card.kind === 'rare')) }} aria-hidden="true" />
      </div>
    </div>
  )
}

export function HiddenCard({ rare }: { rare?: boolean }) {
  return (
    <div className="scientist-card" data-kind={rare ? 'rare' : undefined}>
      <div className="card-face card-locked" style={{ backgroundImage: art(backOf(rare)) }}>
        <small>עוד לא שלכם</small>
      </div>
    </div>
  )
}

/** קלף הפוך שאפשר לבחור */
export const FaceDown = ({ onClick, label, rare }: { onClick: () => void; label: string; rare?: boolean }) => (
  <button type="button" className="scientist-card face-down" data-kind={rare ? 'rare' : undefined} onClick={onClick} aria-label={label}>
    <span className="card-face" style={{ backgroundImage: art(backOf(rare)) }} />
  </button>
)
