import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { DIFFICULTIES, DIFFICULTY_NAMES } from '../questions/types'
import { mastery } from './mastery'

export function PracticePage() {
  const { profile } = useSession()
  return (
    <>
      <h1>תרגול</h1>
      <p className="muted">נתקעתם במשימה? כאן מתחזקים. לוחצים על נושא, ובוחרים הסבר או רמת קושי.</p>
      {topics.map((topic) => (
        <section key={topic.id}>
          <h2>{topic.title}</h2>
          <ul className="list">
            {topic.subtopics.map((s, i) => {
              const name = `${i + 1}. ${s.title}`
              if (s.templates.length === 0)
                return (
                  <li key={s.id} className="topic closed">
                    <div className="row">
                      <strong>{name}</strong>
                      <small className="tag">בקרוב</small>
                    </div>
                  </li>
                )
              const levels = DIFFICULTIES.filter((d) => s.templates.some((t) => t.difficulty === d))
              const m = mastery(profile.progress[s.id])
              return (
                <li key={s.id}>
                  {/* name משותף: פתיחת נושא סוגרת את הקודם */}
                  <details name="subtopic" open={s.id === profile.lastPractice?.subtopicId}>
                    <summary className="row">
                      <strong>{name}</strong>
                      {m.level !== 'none' && (
                        <span className="mastery">
                          <small>{m.label}</small>
                          <span className="meter" data-level={m.level}>
                            <i style={{ width: `${m.ratio * 100}%` }} />
                          </span>
                        </span>
                      )}
                    </summary>
                    <div className="levels">
                      <a className="button small" href={`#/practice/${s.id}/learn`}>
                        הסבר
                      </a>
                      {levels.map((d) => (
                        <a className="button small" key={d} href={`#/practice/${s.id}/${d}`}>
                          {DIFFICULTY_NAMES[d]}
                        </a>
                      ))}
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
