import { useSession } from '../account/session'
import { loadClasses } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import type { Role } from '../shared/types'
import { useMisses, useTasks } from './data'
import { isClosed, showDue, timeLeft, useNow } from './deadline'
import { countQuestions, isDone, rightCount, type Task, type Work } from './tasks'
import './tasks.css'

/** אזור המטלות: תלמיד רואה את מה שקיבל, ומורה בוחר כיתה לתת לה מטלה. */
export function TasksPage() {
  const { role } = useSession()
  const mine = useTasks()
  return (
    <>
      <PageHead to="" place="לומדים" title="מטלות" />
      {role && <Teacher role={role} />}
      {mine === undefined ? <Loading /> : mine && <Student tasks={mine.tasks} work={mine.work} />}
    </>
  )
}

function Teacher({ role }: { role: Role }) {
  const { data: classes, error } = useLoaded(() => loadClasses(role))
  const { fresh } = useMisses()
  if (error) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  if (classes.length === 0) return <p>כדי לתת מטלה צריך קודם לפתוח כיתה, באזור הניהול.</p>
  return (
    <>
      <p>בוחרים כיתה, ורואים את המטלות שלה או נותנים מטלה חדשה.</p>
      <ul className="list">
        {classes.map((c) => (
          <li key={c.id}>
            <a className="row" href={`#/admin/${c.id}/tasks`}>
              <span>
                <strong>{c.name}</strong>
                {fresh[c.id]! > 0 && <small>תשובות לא נכונות חדשות: {fresh[c.id]}</small>}
              </span>
              <span aria-hidden="true">‹</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

function Student({ tasks, work }: { tasks: Task[]; work: Record<string, Work> }) {
  const now = useNow()
  const dueOf = (t: Task) => t.due?.toMillis() ?? Infinity
  // קודם מה שצריך להגיש ראשון
  const open = tasks.filter((t) => !isDone(t, work[t.id]) && !isClosed(t, now)).sort((a, b) => (dueOf(a) === dueOf(b) ? 0 : dueOf(a) - dueOf(b)))
  const missed = tasks.filter((t) => !isDone(t, work[t.id]) && isClosed(t, now))
  const done = tasks.filter((t) => isDone(t, work[t.id]))
  return (
    <>
      {open.length === 0 && <p>אין מטלות שמחכות לכם. מטלה חדשה מהמורה תופיע כאן.</p>}
      {open.map((t) => {
        const answered = work[t.id]?.results.length ?? 0
        return (
          <section key={t.id} className="card task-card">
            <h2>{t.title}</h2>
            <p>
              {countQuestions(t.items.length)}
              {answered > 0 && `, עניתם על ${answered}`}
            </p>
            {t.due && (
              <p>
                להגיש עד {showDue(t.due.toDate())} (נשארו {timeLeft(dueOf(t), now)})
              </p>
            )}
            <a className="button primary" href={`#/tasks/${t.id}`}>
              {answered > 0 ? 'להמשיך' : 'מתחילים'}
            </a>
          </section>
        )
      })}
      {missed.length > 0 && (
        <>
          <h2>הזמן נגמר</h2>
          <ul className="list">
            {missed.map((t) => (
              <li key={t.id} className="row">
                <span>
                  <strong>{t.title}</strong>
                  <small>נסגרה: {showDue(t.due!.toDate())}</small>
                </span>
                <small>
                  נענו {work[t.id]?.results.length ?? 0} מתוך {t.items.length}
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
      {done.length > 0 && (
        <>
          <h2>מטלות שסיימתם</h2>
          <ul className="list">
            {done.map((t) => (
              <li key={t.id}>
                <a className="row" href={`#/tasks/${t.id}`}>
                  <strong>{t.title}</strong>
                  <small>
                    {rightCount(work[t.id])} מתוך {t.items.length} נכונות
                  </small>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
