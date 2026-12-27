import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { Framed } from '../shared/Framed'
import { LevelCard } from '../game/LevelCard'
import { gameState } from '../game/rules'
import { weakSubtopics } from '../practice/weak'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { MAX_STARS, starsOf } from '../story/story'

/** איפה עומדים: רמה, תפוחים בכל פרק, ומה כדאי לחזק. */
export function ProgressPage() {
  const { progress } = useSession().profile
  const plan = useStudyPlan()
  const day = dayOf()
  const weak = plan === undefined ? [] : weakSubtopics(progress, (id) => isStudied(plan, id, day))
  return (
    <Framed>
      <LevelCard game={gameState(progress)} />
      <h2>תפוחים בסיפור</h2>
      <ul className="list">
        {chapters.map((c) => {
            const stars = c.missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
            const max = c.missions.length * MAX_STARS
            return (
              <li key={c.title} className="topic">
                <div className="row">
                  <span>{c.title}</span>
                  <strong>
                    {stars} מתוך {max}
                  </strong>
                </div>
                <span className="meter">
                  <i style={{ width: `${(stars / max) * 100}%` }} />
                </span>
              </li>
            )
          })}
      </ul>
      {weak.length > 0 && (
        <>
          <h2>כדאי לחזק</h2>
          <ul className="list">
            {weak.map((s) => (
              <li key={s.id}>
                <a className="row" href={`#/practice/${s.id}/learn`}>
                  <span>{s.title}</span>
                  <small>לתרגול</small>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </Framed>
  )
}
