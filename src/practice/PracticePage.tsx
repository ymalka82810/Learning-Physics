import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { DAILY_POINTS, dailyPoints, pts } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { dayOf, isStudied, storyShown, type StudyPlan } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { PageHead } from '../shared/PageHead'
import type { Subtopic } from '../questions/types'
import { currentMission, stageNumber } from '../story/story'
import './practice.css'
import { useNow } from '../tasks/deadline'
import { weakSubtopics } from './weak'
import { dailyState } from './daily'
import { mastery } from './mastery'
import { FoldArrow } from '../shared/FoldArrow'

/** אילו פרקים פתוחים ברשימה. נשמר כל עוד האתר פתוח, כדי שחזרה מנושא לא תסגור אותם */
const unfolded = new Set<string>()

/** למעלה מה שמתאים עכשיו, ומתחתיו כל הנושאים, מקופלים לפי פרקים. */
export function PracticePage() {
  const { profile } = useSession()
  const plan = useStudyPlan()
  // מסך שנשאר פתוח מתעדכן כשעובר יום
  const day = dayOf(new Date(useNow()))
  if (plan === undefined) return <Loading />
  const { progress } = profile
  const open = (s: Subtopic) => s.templates.length > 0 && isStudied(plan, s.id, day)
  const all = topics.flatMap((t) => t.subtopics)
  const mission = currentMission(progress)
  const here = storyShown(plan) && all.find((s) => s.id === mission?.subtopicId && open(s))
  const weak = weakSubtopics(progress, (id) => isStudied(plan, id, day)).length
  const suggested = here ? [{ subtopic: here, why: `כאן אתם בסיפור, שלב ${stageNumber(mission!)}` }] : []
  return (
    <>
      <PageHead to="" place="לומדים" title="תרגול" />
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
      {!all.some(open) && <p>עוד לא נפתחו נושאים בכיתה.</p>}
      <div className="list">
        {topics.map((topic) => {
          // מה שהמורה לא פתח לא מוזכר בכלל, וגם לא מה שהאתר עוד מכין
          const ready = topic.subtopics.filter(open)
          if (ready.length === 0) return null
          const soon = plan?.on ? [] : topic.subtopics.filter((s) => s.templates.length === 0)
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
                <FoldArrow />
              </summary>
              <ul>
                {ready.map((s) => {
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
          ? `קיבלתם ${pts(dailyPoints(today!.results.reduce((a, b) => a + b, 0)))}. מחר מחכות שאלות חדשות.`
          : `שלוש שאלות קצרות, ${pts(DAILY_POINTS)} לכל אחת.`}
      </p>
      {!finished && (
        <a className="button primary" href="#/practice/daily">
          {done > 0 ? 'להמשיך' : 'מתחילים'}
        </a>
      )}
    </section>
  )
}
