import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { WORLDS } from '../../content/worlds'
import { allCards, guests, scientists, type ScientistCard } from '../../content/scientists'
import { cardKey, hasMet, nextTitle, RANKS_PER_CARD, ownedTrophy, ownsCard, titleOf, trophyKey, worldKey } from '../game/awards'
import { gameState } from '../game/rules'
import { storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { CardView, HiddenCard, TrophyArt, WorldTrophyArt } from './Award'
import './awards.css'
import { useGifts } from './Gift'

/** הגביעים של פרקי הסיפור, קלפי המדענים והדרגה */
export function AwardsPage() {
  const { progress, awards } = useSession().profile
  const gifts = useGifts()
  const { level } = gameState(progress)
  const next = nextTitle(level)
  const plan = useStudyPlan()
  const story = plan !== undefined && storyShown(plan)
  const met = scientists.filter((s) => hasMet(progress, s) || s.cards.some((card) => ownsCard(progress, awards, card)))
  const ahead = scientists.length - met.length
  const world = !!awards && worldKey in awards
  const slot = (card: ScientistCard) => (
    <li key={card.id}>
      {gifts.waiting(cardKey(card)) ? gifts.box(cardKey(card)) : ownsCard(progress, awards, card) ? <CardView card={card} /> : <HiddenCard rare={card.kind === 'rare'} />}
    </li>
  )
  const count = (cards: readonly ScientistCard[]) => cards.filter((card) => ownsCard(progress, awards, card)).length
  return (
    <>
      <p>
        הדרגה שלכם: <strong>{titleOf(level)}</strong>.{next && ` בדרגה ${next[0]} תקבלו את השם ״${next[1]}״ ומסגרת חדשה.`}
      </p>
      <h2>{WORLDS[0]}</h2>
      {story && (
        <>
          <h3>גביע העולם</h3>
          <div className="world-trophy">
            {gifts.waiting(worldKey) ? gifts.box(worldKey) : <WorldTrophyArt owned={world} />}
            {!world && <small>מחכה למי שיש לו גביע בכל הפרקים</small>}
          </div>
          <h3>גביעי פרקים</h3>
          <p className="muted">תפוח בכל שלבי הפרק נותן גביע, ושלושה תפוחים בכולם הופכים אותו לזהב.</p>
          <ul className="awards">
            {chapters.map((chapter, i) => {
              const trophy = ownedTrophy(progress, awards, i)
              // מתנת הזהב קודמת, כי היא הגביע שמוצג אחר כך
              const gift = [trophyKey(i, 'gold'), trophyKey(i, 'done')].find(gifts.waiting)
              return (
                <li key={chapter.title} data-trophy={trophy ?? 'none'}>
                  {gift ? gifts.box(gift) : <TrophyArt chapter={i} trophy={trophy} />}
                  <strong>{chapter.title}</strong>
                  {!gift && <small>{trophy === 'gold' ? 'גביע זהב' : trophy === 'done' ? 'גביע' : 'עוד לא שלכם'}</small>}
                </li>
              )
            })}
          </ul>
        </>
      )}
      <h3>
        קלפי מדענים <small>{count(allCards)} מתוך {allCards.length}</small>
      </h3>
      <p className="muted">
        מדען מצטרף כשמגיעים לנושא שלו. עוד קלפים מקבלים על שלבי בונוס, על כל {RANKS_PER_CARD === 2 ? 'דרגה שנייה' : `${RANKS_PER_CARD} דרגות`}, ועל{' '}
        <a href="#/practice/types">שאלות ההבנה</a>.
      </p>
      {gifts.tickets.length > 0 && (
        <button type="button" className="button primary" onClick={() => gifts.open(gifts.tickets[0]!)}>
          {gifts.tickets.length === 1 ? 'קלף אחד מחכה שתבחרו אותו' : `${gifts.tickets.length} קלפים מחכים שתבחרו אותם`}
        </button>
      )}
      {met.map(({ id, name, cards }) => (
        <section key={id} className="card-set" data-full={count(cards) === cards.length}>
          <h4>
            {name} <small>{count(cards) === cards.length ? 'סט שלם' : `${count(cards)} מתוך ${cards.length}`}</small>
          </h4>
          <ul className="card-strip" tabIndex={0} aria-label={`הקלפים של ${name}`}>{cards.map(slot)}</ul>
        </section>
      ))}
      {ahead > 0 && <p className="muted">{ahead === 1 ? 'עוד מדען אחד מחכה' : `עוד ${ahead} מדענים מחכים`} לכם בהמשך הדרך.</p>}
      <section className="card-set">
        <h4>מהעולמות הבאים</h4>
        <p className="muted">קלף על כל נושא בשאלות ההבנה שעונים בו נכון על הכול.</p>
        <ul className="card-strip" tabIndex={0} aria-label="קלפים מהעולמות הבאים">{guests.map(slot)}</ul>
      </section>
      {gifts.dialog}
    </>
  )
}
