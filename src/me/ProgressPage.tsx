import { chapters } from '../../content/story'
import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { LevelCard } from '../game/LevelCard'
import { gameState } from '../game/rules'
import { mastery } from '../practice/mastery'
import { MAX_STARS, starsOf } from '../story/story'

/** איפה עומדים: רמה, כוכבים בכל פרק, ומה כדאי לחזק. */
export function ProgressPage() {
  const { progress } = useSession().profile
  const weak = topics
    .flatMap((t) => t.subtopics)
    .filter((s) => {
      const { recent } = progress[s.id] ?? { recent: '' }
      return recent.length > 0 && mastery(progress[s.id]).ratio < 0.5
    })
  return (
    <>
      <LevelCard game={gameState(progress)} />
      <h2>כוכבים בסיפור</h2>
      <ul className="list">
        {chapters
          .filter((c) => c.missions.length > 0)
          .map((c) => {
            const stars = c.missions.reduce((sum, m) => sum + starsOf(progress, m.subtopicId), 0)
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
    </>
  )
}
