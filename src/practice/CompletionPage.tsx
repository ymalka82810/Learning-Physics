import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { canPractice, dayOf, playable } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { isWeak, mistakes } from './mastery'

/** ״השלמות״: תתי הנושאים שלפי התשובות האחרונות התלמיד טועה בהם הרבה. הקשה ביותר ראשון */
export function weakSubtopics(progress: Parameters<typeof canPractice>[3], open: (id: string) => boolean) {
  const rate = (id: string) => mistakes(progress[id]).wrong / mistakes(progress[id]).total
  return playable.filter((s) => open(s.id) && isWeak(progress[s.id])).sort((a, b) => rate(b.id) - rate(a.id))
}

export function CompletionPage() {
  const { progress } = useSession().profile
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const weak = weakSubtopics(progress, (id) => canPractice(plan, id, dayOf(), progress))
  return (
    <>
      <PageHead to="practice" place="תרגול" title="השלמות" />
      <p className="muted">הנושאים שלפי התשובות האחרונות שלכם כדאי לחזור עליהם. כשתענו נכון, הם יירדו מהרשימה.</p>
      {weak.length === 0 ? (
        <p className="ask">אין כרגע מה להשלים. נושא יופיע כאן כשיצטברו בו טעויות.</p>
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
    </>
  )
}
