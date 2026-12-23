import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { CARDS, hasCard, nextTitle, titleOf, trophies, type ScientistCard } from '../game/awards'
import { gameState } from '../game/rules'
import { storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { Figure } from '../play/Scientists'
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
                <Cup />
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
      <ul className="awards">
        {CARDS.map((card) => (
          <li key={card.skillId}>{hasCard(progress, card) ? <CardView card={card} /> : <HiddenCard />}</li>
        ))}
      </ul>
    </>
  )
}

export function CardView({ card }: { card: ScientistCard }) {
  return (
    <div className="scientist-card">
      <Figure who={card.who} />
      <strong>{card.name}</strong>
      <small>{card.fact}</small>
    </div>
  )
}

function HiddenCard() {
  return (
    <div className="scientist-card hidden-card">
      <span aria-hidden="true">?</span>
      <small>עוד לא שלכם</small>
    </div>
  )
}

function Cup() {
  return (
    <svg className="cup" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M13 6h22v12a11 11 0 0 1-22 0zM13 10H5c0 8 4 11 9 11M35 10h8c0 8-4 11-9 11M21 29v8h-6v5h18v-5h-6v-8" />
    </svg>
  )
}
