import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { CARDS, hasCard, nextTitle, titleOf, trophies } from '../game/awards'
import { gameState } from '../game/rules'
import { storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { CardView, HiddenCard, TrophyArt } from './Award'
import './awards.css'

/** הגביעים של פרקי הסיפור, קלפי המדענים והתואר */
export function AwardsPage() {
  const { progress } = useSession().profile
  const { level } = gameState(progress)
  const next = nextTitle(level)
  const plan = useStudyPlan()
  const story = plan !== undefined && storyShown(plan)
  return (
    <>
      <p>
        התואר שלכם: <strong>{titleOf(level)}</strong>.{next && ` ברמה ${next[0]} תקבלו את התואר ״${next[1]}״.`}
      </p>
      {story && (
        <>
          <h2>גביעי פרקים</h2>
          <p className="muted">תפוח בכל שלבי הפרק נותן גביע, ושלושה תפוחים בכולם הופכים אותו לזהב.</p>
          <ul className="awards">
            {trophies(progress).map((trophy, i) => (
              <li key={chapters[i]!.title} data-trophy={trophy ?? 'none'}>
                <TrophyArt chapter={i} trophy={trophy} delay={i * 120} />
                <strong>{chapters[i]!.title}</strong>
                <small>{trophy === 'gold' ? 'גביע זהב' : trophy === 'done' ? 'גביע' : 'עוד לא שלכם'}</small>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>קלפי מדענים</h2>
      <p className="muted">
        מי שעונה על כל השאלות בנושא ב<a href="#/practice/types">שאלות ההבנה</a> מקבל קלף.
      </p>
      <ul className="awards cards">
        {CARDS.map((card, i) => (
          <li key={card.skillId}>{hasCard(progress, card) ? <CardView card={card} delay={i * 120} /> : <HiddenCard />}</li>
        ))}
      </ul>
    </>
  )
}
