import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { Empty, Framed } from '../shared/Framed'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { mistakes } from './mastery'
import { weakSubtopics } from './weak'

export function CompletionPage() {
  const { progress } = useSession().profile
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const weak = weakSubtopics(progress, (id) => isStudied(plan, id, dayOf()))
  return (
    <>
      <PageHead to="practice" place="תרגול" title="השלמות" />
      <Framed>
      {weak.length === 0 ? (
        <Empty picture="spring">אין כרגע מה להשלים.</Empty>
      ) : (
        <ul className="list">
          {weak.map((s) => {
            const { wrong, total } = mistakes(progress[s.id])
            return (
              <li key={s.id}>
                <a className="row" href={`#/practice/${s.id}/learn`}>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{topics.find((t) => t.subtopics.includes(s))!.title}</small>
                  </span>
                  <small className="count">
                    {wrong} טעויות מתוך {total}
                  </small>
                </a>
              </li>
            )
          })}
        </ul>
      )}
      </Framed>
    </>
  )
}
