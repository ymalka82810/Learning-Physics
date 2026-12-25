import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { WORLDS } from '../../content/worlds'
import { cardKey, CARDS, nextTitle, ownedTrophy, ownsCard, titleOf, trophyKey } from '../game/awards'
import { gameState } from '../game/rules'
import { storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { CardView, HiddenCard, TrophyArt } from './Award'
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
  return (
    <>
      <p>
        הדרגה שלכם: <strong>{titleOf(level)}</strong>.{next && ` בדרגה ${next[0]} תקבלו את השם ״${next[1]}״ ומסגרת חדשה.`}
      </p>
      <h2>{WORLDS[0]}</h2>
      {story && (
        <>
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
      <h3>קלפי מדענים</h3>
      <p className="muted">
        מי שעונה נכון על כל השאלות בנושא ב<a href="#/practice/types">שאלות ההבנה</a> מקבל קלף.
      </p>
      <ul className="awards cards">
        {CARDS.map((card) => (
          <li key={card.skillId}>
            {gifts.waiting(cardKey(card)) ? gifts.box(cardKey(card)) : ownsCard(progress, awards, card) ? <CardView card={card} /> : <HiddenCard />}
          </li>
        ))}
      </ul>
      {gifts.dialog}
    </>
  )
}
