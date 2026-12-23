import { useSession } from '../account/session'
import { loadClasses } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import type { Role } from '../shared/types'
import { useMisses, useTasks, type MyTasks } from './data'
import { isClosed, showDue, timeLeft, useNow } from './deadline'
import { TasksTab } from './TasksTab'
import { countQuestions, isDone, rightCount, type Task, type Work } from './tasks'
import './tasks.css'

/**
 * אזור המטלות, לגמרי בנפרד מאזור הניהול. תלמיד רואה את מה שקיבל.
 * מורה רואה את המטלות של הכיתה שלו, ומי שמנהל כמה כיתות מחליף ביניהן בראש הרשימה.
 * הכתובות: tasks, tasks/class/<כיתה>, ומתחתיה new או מטלה.
 */
export function TasksPage({ classId, item }: { classId?: string; item?: string }) {
  const { role } = useSession()
  const mine = useTasks()
  if (role) return <Teacher role={role} classId={classId} item={item} mine={mine} />
  return (
    <>
      <PageHead to="" place="לומדים" title="מטלות" />
      <Received mine={mine} />
    </>
  )
}

/** מה שקיבלתי. מורה שלומד גם בכיתה של מורה אחר רואה את זה מתחת לשלו */
function Received({ mine }: { mine: MyTasks | null | undefined }) {
  if (mine === undefined) return <Loading />
  return mine && <Student tasks={mine.tasks} work={mine.work} />
}

function Teacher({ role, classId, item, mine }: { role: Role; classId?: string; item?: string; mine: MyTasks | null | undefined }) {
  const { data: classes, error } = useLoaded(() => loadClasses(role))
  const { fresh } = useMisses()
  const info = classes && (classes.find((c) => c.id === classId) ?? classes[0])
  // מטלה חדשה ומטלה שנפתחה הן מסכים משלהן, עם כותרת וחזרה משלהן
  if (info && item) return <TasksTab key={`${info.id}/${item}`} info={info} item={item} />
  return (
    <>
      <PageHead to="" place="לומדים" title="מטלות" />
      {error && <p className="feedback wrong">{error}</p>}
      {!classes && !error && <Loading />}
      {classes && !info && <p>כדי לתת מטלה צריך קודם לפתוח כיתה, באזור הניהול.</p>}
      {info && (
        <>
          {classes.length > 1 && (
            <Picker
              label="כיתה"
              value={info.id}
              options={classes.map((c) => ({ value: c.id, name: fresh[c.id] ? `${c.name} (${fresh[c.id]})` : c.name }))}
              onChange={(id) => id !== info.id && go(`tasks/class/${id}`)}
            />
          )}
          <TasksTab key={info.id} info={info} />
        </>
      )}
      {mine && (
        <>
          <h2>מטלות שקיבלתם</h2>
          <Received mine={mine} />
        </>
      )}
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
