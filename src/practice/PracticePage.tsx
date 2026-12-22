import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { DIFFICULTIES, DIFFICULTY_NAMES } from '../questions/types'
import { mastery } from './mastery'

export function PracticePage() {
  const { profile } = useSession()
  return (
    <>
      <h1>תרגול חופשי</h1>
      <p className="muted">מתחילים מההסבר, או קופצים ישר לשאלות. אחרי כל שאלה רואים איך פותרים אותה.</p>
      {topics.map((topic) => (
        <section key={topic.id}>
          <h2>{topic.title}</h2>
          <ul className="list">
            {topic.subtopics.map((s, i) => {
              const open = s.templates.length > 0
              const levels = DIFFICULTIES.filter((d) => s.templates.some((t) => t.difficulty === d))
              const m = mastery(profile.progress[s.id])
              return (
                <li key={s.id} className={open ? 'topic' : 'topic closed'}>
                  <div className="row">
                    <strong>
                      {i + 1}. {s.title}
                    </strong>
                    {open ? <small>{m.label}</small> : <small className="tag">בקרוב</small>}
                  </div>
                  {open && (
                    <div className="levels">
                      <a className="button small quiet" href={`#/practice/${s.id}/learn`}>
                        הסבר
                      </a>
                      {levels.map((d) => (
                        <a className="button small" key={d} href={`#/practice/${s.id}/${d}`}>
                          {DIFFICULTY_NAMES[d]}
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
