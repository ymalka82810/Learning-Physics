import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { mastery } from './mastery'

/** רשימת הנושאים. לחיצה אחת פותחת נושא, ובתוכו עוברים בין ההסבר לרמות. */
export function PracticePage() {
  const { profile } = useSession()
  return (
    <>
      <h1>תרגול</h1>
      <p className="muted">נתקעתם במשימה? בוחרים נושא ומתחזקים.</p>
      {topics.map((topic) => {
        const open = topic.subtopics.filter((s) => s.templates.length > 0)
        const soon = topic.subtopics.filter((s) => s.templates.length === 0)
        return (
          <section key={topic.id}>
            <h2>{topic.title}</h2>
            <ul className="list">
              {open.map((s) => {
                const m = mastery(profile.progress[s.id])
                return (
                  <li key={s.id}>
                    <a className="row" href={`#/practice/${s.id}`}>
                      <strong>{s.title}</strong>
                      {m.level !== 'none' && (
                        <span className="mastery">
                          <small>{m.label}</small>
                          <span className="meter" data-level={m.level}>
                            <i style={{ width: `${m.ratio * 100}%` }} />
                          </span>
                        </span>
                      )}
                    </a>
                  </li>
                )
              })}
            </ul>
            {soon.length > 0 && <p className="muted">בקרוב: {soon.map((s) => s.title).join(', ')}.</p>}
          </section>
        )
      })}
    </>
  )
}
