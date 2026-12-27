import { Empty } from '../shared/Framed'
import { useEffect, useState } from 'react'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { TeacherArea } from '../teacher/TeacherArea'
import { useTasks, type MyTasks } from './data'
import { isClosed, showDue, timeLeft, useNow } from './deadline'
import { TasksTab } from './TasksTab'
import { loadPaper } from './examData'
import { examGrade, examState, itemsFor, type Exam, type Sheet } from './exams'
import { approvedFix, answeredCount, gradeOf, isAsking, isPerfect, rightCount } from './grade'
import { countBoth, describe } from './parts'
import { isDone, type Task, type Work } from './tasks'
import './tasks.css'

/** המסכים שיש להם רשימה. כל השאר הם מטלה או מבחן אחד */
const LISTS = { exams: 'מבחנים', grades: 'ציונים' } as const
const isList = (item?: string): item is keyof typeof LISTS => item !== undefined && item in LISTS

/**
 * אזור המטלות ואזור המבחנים. המורה מכין ורואה תוצאות, והתלמיד עושה.
 * הכתובות: tasks ו־tasks/exams, ואצל המורה tasks/class/<כיתה>, ומתחתיה exams, grades, new או מטלה.
 */
export function TasksPage({ item, path = [] }: { item?: string; path?: string[] }) {
  const { role } = useSession()
  const mine = useTasks()
  if (role) return <Teacher item={item} path={path} mine={mine} />
  const exams = item === 'exams'
  return (
    <>
      <PageHead to="" place="לומדים" title={exams ? 'מבחנים' : 'מטלות'} />
      {mine === null ? <p>{exams ? 'מבחנים' : 'מטלות'} מהמורה יופיעו כאן אחרי שתצטרפו לכיתה.</p> : <Received mine={mine} exams={exams} />}
    </>
  )
}

function Received({ mine, exams }: { mine: MyTasks | undefined; exams: boolean }) {
  if (mine === undefined) return <Loading />
  return exams ? <MyExams exams={mine.exams} sheets={mine.sheets} /> : <Student tasks={mine.tasks} work={mine.work} />
}

function Teacher({ item, path, mine }: { item?: string; path: string[]; mine: MyTasks | null | undefined }) {
  // מטלה חדשה ומטלה שנפתחה הן מסכים משלהן, עם כותרת וחזרה משלהן
  const one = item !== undefined && !isList(item)
  return (
    <TeacherArea title={isList(item) ? LISTS[item] : 'מטלות'} bare={one}>
      {(info) => (
        <>
          <TasksTab key={`${info.id}/${item}`} info={info} item={item} path={path} />
          {/* מורה שלומד גם בכיתה של מורה אחר */}
          {mine && !one && item !== 'grades' && (
            <>
              <h2>מה שקיבלתם</h2>
              <Received mine={mine} exams={item === 'exams'} />
            </>
          )}
        </>
      )}
    </TeacherArea>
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
      {open.length === 0 && <Empty picture="apple">אין מטלות שמחכות לכם.</Empty>}
      {open.map((t) => {
        const answered = answeredCount(t, work[t.id])
        return (
          <section key={t.id} className="card task-card">
            <h2>{t.title}</h2>
            <p>
              {describe(t.items)}
              {answered > 0 && `, עניתם על ${answered}`}
            </p>
            {approvedFix(t, work[t.id]) >= 0 && <p className="feedback right">קיבלתם אישור מהמורה לתקן.</p>}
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
              <li key={t.id}>
                <a className="row" href={`#/tasks/${t.id}`}>
                <span>
                  <strong>{t.title}</strong>
                  <small>נסגרה: {showDue(t.due!.toDate())}. אפשר לראות את הפתרון</small>
                </span>
                <small>
                  נענו {answeredCount(t, work[t.id])} מתוך {t.items.length}, <span className="grade">ציון {gradeOf(t, work[t.id])}</span>
                </small>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {done.length > 0 && (
        <>
          <h2>מטלות שהגשתם</h2>
          <ul className="list">
            {done.map((t) => (
              <li key={t.id}>
                <a className="row" href={`#/tasks/${t.id}`}>
                  <span>
                    <strong>{t.title}</strong>
                    {!isPerfect(t, work[t.id]) && !isClosed(t, now) && <small>{isAsking(work[t.id]) ? 'מחכה לאישור של המורה לתקן' : approvedFix(t, work[t.id]) >= 0 ? 'קיבלתם אישור מהמורה לתקן' : `אפשר עוד לתקן${t.due ? `, עד ${showDue(t.due.toDate())}` : ''}`}</small>}
                  </span>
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
        (paper) => setPapers((old) => ({ ...old, [exam.id]: examGrade(itemsFor(paper, sheets[exam.id]), sheets[exam.id]!, exam) })),
        (e) => console.warn('paper', e),
      )
  }, [classId, done.map((e) => `${e.id}${JSON.stringify(sheets[e.id]?.marks)}`).join()])
  if (exams.length === 0) return <Empty picture="pendulum">אין מבחנים כרגע.</Empty>
  const says = (exam: Exam) => {
    const state = examState(exam, sheets[exam.id], now)
    if (state === 'done') return papers[exam.id] === undefined ? 'הוגש' : `ציון ${papers[exam.id]}`
    if (state === 'waiting') return `ייפתח ${showDue(exam.opens!.toDate())}`
    return state === 'missed' ? 'לא נבחנתם, ציון 0' : state === 'running' ? 'באמצע' : 'אפשר להתחיל'
  }
  return (
    <ul className="list">
      {exams.map((exam) => (
        <li key={exam.id}>
          <a className="row" href={`#/tasks/exam-${exam.id}`}>
            <span>
              <strong>{exam.title}</strong>
              <small>
                {exam.minutes} דקות, {countBoth(exam.questions ?? exam.count, exam.count)}
              </small>
            </span>
            <small>{says(exam)}</small>
          </a>
        </li>
      ))}
    </ul>
  )
}
