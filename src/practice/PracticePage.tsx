import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { DAILY_POINTS, dailyPoints, formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { canPractice, dayOf, showDay, type StudyPlan } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import type { Subtopic } from '../questions/types'
import { currentMission, missions } from '../story/story'
import './practice.css'
import { weakSubtopics } from './weak'
import { dailyState } from './daily'
import { mastery } from './mastery'

/** אילו פרקים פתוחים ברשימה. נשמר כל עוד האתר פתוח, כדי שחזרה מנושא לא תסגור אותם */
const unfolded = new Set<string>()

/** למעלה מה שמתאים עכשיו, ומתחתיו כל הנושאים, מקופלים לפי פרקים. */
export function PracticePage() {
  const { profile } = useSession()
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const day = dayOf()
  const { progress } = profile
  const open = (s: Subtopic) => s.templates.length > 0 && canPractice(plan, s.id, day, progress)
  const all = topics.flatMap((t) => t.subtopics)
  const mission = currentMission(progress)
  const here = all.find((s) => s.id === mission?.subtopicId && open(s))
  const weak = weakSubtopics(progress, (id) => canPractice(plan, id, dayOf(), progress)).length
  const suggested = here ? [{ subtopic: here, why: `כאן אתם בסיפור, שלב ${missions.indexOf(mission!) + 1}` }] : []
  return (
    <>
      <h1>תרגול</h1>
      <DailyCard plan={plan} day={day} />
      <ul className="list">
        {[
          ['exam', 'הכנה למבחן', 'כמה נושאים, מול השעון, בלי עזרה'],
          ['mistakes', 'הטעויות שלי', 'מה עניתם, למה זה לא נכון, ואיך פותרים'],
          ['formulas', 'דף נוסחאות', 'כל החומר במקום אחד'],
        ].map(([path, name, about]) => (
          <li key={path}>
            <a className="row" href={`#/practice/${path}`}>
              <span>
                <strong>{name}</strong>
                <small>{about}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <ul className="list">
        <li>
          <a className="row" href="#/practice/extra">
            <span>
              <strong>השלמות</strong>
              <small>{weak > 0 ? 'הנושאים שיש בהם הכי הרבה טעויות' : 'אין כרגע מה להשלים'}</small>
            </span>
            {weak > 0 && <small className="count">{weak === 1 ? 'נושא אחד' : `${weak} נושאים`}</small>}
          </a>
        </li>
        <li>
          <a className="row" href="#/practice/types">
            <span>
              <strong>שאלות הבנה לפי סוג</strong>
              <small>מה יקרה ולמה, תרשימי כוחות, גרפים ועוד</small>
            </span>
          </a>
        </li>
      </ul>
      {suggested.length > 0 && (
        <>
          <h2>מתאים לך עכשיו</h2>
          <ul className="list">
            {suggested.map(({ subtopic, why }) => (
              <li key={subtopic.id}>
                <a className="row" href={`#/practice/${subtopic.id}`}>
                  <span>
                    <strong>{subtopic.title}</strong>
                    <small>{why}</small>
                  </span>
                  <span aria-hidden="true">‹</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>כל הנושאים</h2>
      <div className="list">
        {topics.map((topic) => {
          const ready = topic.subtopics.filter((s) => s.templates.length > 0)
          const soon = topic.subtopics.filter((s) => s.templates.length === 0)
          return (
            <details
              key={topic.id}
              className="chapter-fold"
              open={unfolded.has(topic.id)}
              onToggle={(e) => (e.currentTarget.open ? unfolded.add(topic.id) : unfolded.delete(topic.id))}
            >
              <summary className="row">
                <strong>{topic.title}</strong>
                <small>{ready.length === 1 ? 'נושא אחד' : `${ready.length} נושאים`}</small>
              </summary>
              <ul>
                {ready.map((s) => {
                  if (!canPractice(plan, s.id, day, progress))
                    return (
                      <li key={s.id} className="row">
                        <span className="muted">{s.title}</span>
                        <small>{plan?.opens[s.id] ? `ייפתח ב־${showDay(plan.opens[s.id]!)}` : 'עוד לא נלמד'}</small>
                      </li>
                    )
                  const m = mastery(progress[s.id])
                  return (
                    <li key={s.id}>
                      <a className="row" href={`#/practice/${s.id}`}>
                        <span>{s.title}</span>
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
            </details>
          )
        })}
      </div>
    </>
  )
}

function DailyCard({ plan, day }: { plan: StudyPlan | null; day: string }) {
  const { daily } = useSession().profile
  const state = dailyState(daily, plan, day)
  if (!state) return null
  const { today, done, all, finished } = state
  return (
    <section className="card">
      <div className="row">
        <strong>החזרה היומית</strong>
        <small>{finished ? 'בוצע להיום' : `${done} מתוך ${all}`}</small>
      </div>
      <p>
        {finished
          ? `קיבלתם ${formatPoints(dailyPoints(today!.results.reduce((a, b) => a + b, 0)))} נקודות. מחר מחכות שאלות חדשות.`
          : `שלוש שאלות קצרות, ${formatPoints(DAILY_POINTS)} נקודות לכל אחת.`}
      </p>
      {!finished && (
        <a className="button primary" href="#/practice/daily">
          {done > 0 ? 'להמשיך' : 'מתחילים'}
        </a>
      )}
    </section>
  )
}
