import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { DAILY_POINTS, dailyPoints, formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { canPractice, dayOf, isStudied, playable, showDay, type StudyPlan } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { DAILY_LENGTH } from './daily'
import { mastery } from './mastery'

/** רשימת הנושאים. לחיצה אחת פותחת נושא, ובתוכו עוברים בין ההסבר לרמות. */
export function PracticePage() {
  const { profile } = useSession()
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const day = dayOf()
  return (
    <>
      <h1>תרגול</h1>
      <DailyCard plan={plan} day={day} />
      <p className="muted">נתקעתם בשלב? בוחרים נושא ומתחזקים.</p>
      {topics.map((topic) => {
        const ready = topic.subtopics.filter((s) => s.templates.length > 0)
        const soon = topic.subtopics.filter((s) => s.templates.length === 0)
        return (
          <section key={topic.id}>
            <h2>{topic.title}</h2>
            <ul className="list">
              {ready.map((s) => {
                if (!canPractice(plan, s.id, day, profile.progress))
                  return (
                    <li key={s.id} className="row">
                      <span className="muted">{s.title}</span>
                      <small>{plan?.opens[s.id] ? `ייפתח ב־${showDay(plan.opens[s.id]!)}` : 'עוד לא נלמד'}</small>
                    </li>
                  )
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

function DailyCard({ plan, day }: { plan: StudyPlan | null; day: string }) {
  const { daily } = useSession().profile
  const today = daily?.day === day ? daily : null
  const done = today?.results.length ?? 0
  const all = today?.questions.length ?? DAILY_LENGTH
  const finished = today !== null && done >= all
  // אין ממה להגריל כשעוד לא נפתח אף נושא
  if (!today && !playable.some((s) => isStudied(plan, s.id, day))) return null
  return (
    <section className="card">
      <div className="row">
        <strong>החזרה היומית</strong>
        <small>{finished ? 'בוצע להיום' : `${done} מתוך ${all}`}</small>
      </div>
      <p>
        {finished
          ? `קיבלתם ${formatPoints(dailyPoints(today.results.reduce((a, b) => a + b, 0)))} נקודות. מחר מחכות שאלות חדשות.`
          : `שלוש שאלות ממה שכבר למדתם. כל תשובה נכונה שווה ${formatPoints(DAILY_POINTS)} נקודות.`}
      </p>
      {!finished && (
        <a className="button primary" href="#/practice/daily">
          {done > 0 ? 'להמשיך' : 'מתחילים'}
        </a>
      )}
    </section>
  )
}
