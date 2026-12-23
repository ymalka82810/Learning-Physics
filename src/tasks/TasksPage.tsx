import { useEffect, useState } from 'react'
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
import { loadPaper } from './examData'
import { examGrade, examState, type Exam, type Sheet } from './exams'
import { gradeOf, rightCount } from './grade'
import { countQuestions, isDone, type Task, type Work } from './tasks'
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
      <PageHead to="" place="לומדים" title="מטלות ומבחנים" />
      <Received mine={mine} />
    </>
  )
}

/** מה שקיבלתי. מורה שלומד גם בכיתה של מורה אחר רואה את זה מתחת לשלו */
function Received({ mine }: { mine: MyTasks | null | undefined }) {
  if (mine === undefined) return <Loading />
  return (
    mine && (
      <>
        <Student tasks={mine.tasks} work={mine.work} />
        <MyExams exams={mine.exams} sheets={mine.sheets} />
      </>
    )
  )
}

function Teacher({ role, classId, item, mine }: { role: Role; classId?: string; item?: string; mine: MyTasks | null | undefined }) {
  const { data: classes, error } = useLoaded(() => loadClasses(role))
  const { fresh } = useMisses()
  const info = classes && (classes.find((c) => c.id === classId) ?? classes[0])
  // מטלה חדשה ומטלה שנפתחה הן מסכים משלהן, עם כותרת וחזרה משלהן
  if (info && item && item !== 'exams' && item !== 'grades') return <TasksTab key={`${info.id}/${item}`} info={info} classes={classes} item={item} />
  return (
    <>
      <PageHead to="" place="לומדים" title="מטלות ומבחנים" />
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
          <TasksTab key={`${info.id}/${item}`} info={info} classes={classes} item={item} />
        </>
      )}
      {mine && (
        <>
          <h2>מה שקיבלתם</h2>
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
      {open.length === 0 && <p>אין מטלות שמחכות לכם. מטלה או מבחן חדשים מהמורה יופיעו כאן.</p>}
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
                  , <span className="grade">ציון {gradeOf(t, work[t.id])}</span>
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
                    <span className="grade">ציון {gradeOf(t, work[t.id])}</span>, {rightCount(t, work[t.id])} מתוך {t.items.length} נכונות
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

/** המבחנים שלי, ועל כל אחד מה מצבו והציון שלי */
function MyExams({ exams, sheets }: { exams: Exam[]; sheets: Record<string, Sheet> }) {
  const now = useNow()
  const [papers, setPapers] = useState<Record<string, number>>({})
  const { classId } = useSession().profile
  const done = exams.filter((e) => examState(e, sheets[e.id], now) === 'done')
  useEffect(() => {
    if (!classId) return
    for (const exam of done)
      loadPaper(classId, exam.id).then(
        (items) => setPapers((old) => ({ ...old, [exam.id]: examGrade(items, sheets[exam.id]!) })),
        (e) => console.warn('paper', e),
      )
  }, [classId, done.map((e) => e.id).join()])
  if (exams.length === 0) return null
  const says = (exam: Exam) => {
    const state = examState(exam, sheets[exam.id], now)
    if (state === 'done') return papers[exam.id] === undefined ? 'הוגש' : `ציון ${papers[exam.id]}`
    if (state === 'waiting') return `ייפתח ${showDue(exam.opens!.toDate())}`
    return state === 'missed' ? 'לא נבחנתם, ציון 0' : state === 'running' ? 'באמצע' : 'אפשר להתחיל'
  }
  return (
    <>
      <h2>מבחנים</h2>
      <ul className="list">
        {exams.map((exam) => (
          <li key={exam.id}>
            <a className="row" href={`#/tasks/exam-${exam.id}`}>
              <span>
                <strong>{exam.title}</strong>
                <small>
                  {exam.minutes} דקות, {countQuestions(exam.count)}
                </small>
              </span>
              <small>{says(exam)}</small>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
