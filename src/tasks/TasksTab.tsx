import { useEffect, useState } from 'react'
import { useSession } from '../account/session'
import { lastSeen } from '../admin/activityText'
import type { ClassInfo, Student } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { seenAt } from '../chat/unread'
import { Loading } from '../nerdy/Loading'
import { Confirm } from '../shared/Confirm'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import { deleteTask, loadClassTasks, markMissesSeen, missesKey, useMisses } from './data'
import { isClosed, showDue } from './deadline'
import { ItemText, NewTask } from './NewTask'
import { countQuestions, helpOff, isDone, labelOf, questionOf, rightCount, type Miss, type Task, type Work } from './tasks'
import './tasks.css'

/** המטלות של כיתה, למורה: רשימה, מטלה חדשה, ומי ענה מה. */
export function TasksTab({ info, item }: { info: ClassInfo; item?: string }) {
  if (item === 'new') return <NewTask info={info} />
  return <Given info={info} taskId={item} />
}

function Given({ info, taskId }: { info: ClassInfo; taskId?: string }) {
  const { data, error } = useLoaded(() => loadClassTasks(info.id))
  const work = useMisses().work[info.id] ?? {}
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const { tasks, students } = data
  if (taskId) {
    const task = tasks.find((t) => t.id === taskId)
    if (task) return <TaskReport info={info} task={task} students={students} work={work} />
    return (
      <>
        <PageHead to={`tasks/class/${info.id}`} place="כל המטלות" title="המטלה לא נמצאה" />
      </>
    )
  }
  return (
    <>
      <p>
        <a className="button primary" href={`#/tasks/class/${info.id}/new`}>
          מטלה חדשה
        </a>
      </p>
      <Misses info={info} tasks={tasks} students={students} work={work} />
      {tasks.length === 0 ? (
        <p className="muted">עוד לא ניתנו מטלות ל{info.name}.</p>
      ) : (
        <>
          <h2>המטלות שניתנו</h2>
          <ul className="list">
            {tasks.map((t) => (
              <li key={t.id}>
                <a className="row" href={`#/tasks/class/${info.id}/${t.id}`}>
                  <span>
                    <strong>{t.title}</strong>
                    <small>
                      {countQuestions(t.items.length)}
                      {t.due && `, ${isClosed(t, Date.now()) ? 'נסגרה' : 'פתוחה עד'} ${showDue(t.due.toDate())}`}
                    </small>
                  </span>
                  <small>
                    סיימו {students.filter((s) => isDone(t, work[s.uid]?.[t.id])).length} מתוך {students.length}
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

/** כמה טעויות מוצגות ברשימה */
const SHOWN = 30

/** ההודעות למורה: כל תשובה שלא התאימה לחישוב, מהחדשה לישנה. */
function Misses({ info, tasks, students, work }: { info: ClassInfo; tasks: Task[]; students: Student[]; work: Record<string, Record<string, Work>> }) {
  const { user, profile } = useSession()
  // מה שהיה חדש בכניסה נשאר מסומן עד שיוצאים
  const [seenBefore] = useState(() => seenAt(profile.chatSeen, missesKey(info.id)))
  const all = students
    .flatMap((student) => tasks.flatMap((task) => (work[student.uid]?.[task.id]?.misses ?? []).map((miss) => ({ student, task, miss }))))
    .sort((a, b) => b.miss.at - a.miss.at)
  // גם טעויות במטלה שנמחקה, כדי שלא יישאר מספר שאי אפשר להעלים
  const latest = Math.max(0, ...Object.values(work).flatMap((tasks) => Object.values(tasks).flatMap((w) => w.misses.map((m) => m.at))))
  useEffect(() => {
    if (latest > seenBefore) markMissesSeen(user.uid, info.id).catch((e) => console.warn('misses', e))
  }, [latest, seenBefore, user.uid, info.id])
  if (all.length === 0) return null
  const fresh = all.filter((m) => m.miss.at > seenBefore).length
  return (
    <details className="misses" open={fresh > 0}>
      <summary className="row">
        <strong>תשובות לא נכונות</strong>
        <small>{fresh > 0 ? fresh === 1 ? 'אחת חדשה' : `${fresh} חדשות` : all.length}</small>
      </summary>
      <ul>
        {all.slice(0, SHOWN).map(({ student, task, miss }) => (
          <li key={`${student.uid}/${task.id}/${miss.question}/${miss.at}`} data-fresh={miss.at > seenBefore || undefined}>
            <a className="row" href={`#/tasks/class/${info.id}/${task.id}`}>
              <span>
                <strong>{student.name}</strong>
                <small>
                  {task.title}, שאלה {miss.question + 1}
                </small>
              </span>
              <MissText task={task} miss={miss} />
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}

function MissText({ task, miss }: { task: Task; miss: Miss }) {
  const item = task.items[miss.question]
  const question = item && questionOf(item)
  if (!question) return null
  return (
    <span className="miss-text">
      <span className="wrong">נענה: {labelOf(question, miss.value)}</span>
      <small>הנכון: {labelOf(question, question.answer)}</small>
    </span>
  )
}

const RESULTS = ['לא נפתר', 'נכון, עם עזרה', 'נכון']

function TaskReport({ info, task, students, work }: { info: ClassInfo; task: Task; students: Student[]; work: Record<string, Record<string, Work>> }) {
  const closed = isClosed(task, Date.now())
  const answered = students.flatMap((s) => work[s.uid]?.[task.id] ?? [])
  return (
    <>
      <PageHead to={`tasks/class/${info.id}`} place="כל המטלות" title={task.title} />
      <p className="muted">
        ניתנה: {lastSeen(task.createdAt)}
        {task.due && `. ${closed ? 'נסגרה' : 'פתוחה עד'}: ${showDue(task.due.toDate())}`}
        {helpOff(task) && `. ${helpOff(task)}`}
      </p>
      <h2>התלמידים</h2>
      {students.length === 0 && <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>}
      <div className="list">
        {students.map((s) => {
          const mine = work[s.uid]?.[task.id]
          if (!mine)
            return (
              <div key={s.uid} className="chapter-fold row">
                <strong>{s.name}</strong>
                <small>{closed ? 'לא הוגשה' : 'עוד אין תשובות'}</small>
              </div>
            )
          const done = isDone(task, mine)
          return (
            <details key={s.uid} className="chapter-fold">
              <summary className="row">
                <strong>{s.name}</strong>
                <small>
                  {done ? `${rightCount(mine)} מתוך ${task.items.length} נכונות` : `${closed ? 'לא הושלמה' : 'באמצע'}, נענו ${mine.results.length} מתוך ${task.items.length}`}
                </small>
              </summary>
              <ul>
                {task.items.map((_, i) => {
                  const result = mine.results[i]
                  return (
                    <li key={i} className="row">
                      <span>
                        שאלה {i + 1}
                        {mine.misses
                          .filter((m) => m.question === i)
                          .map((m) => (
                            <MissText key={m.at} task={task} miss={m} />
                          ))}
                      </span>
                      <small>{result === undefined ? 'עוד לא נענתה' : RESULTS[result]}</small>
                    </li>
                  )
                })}
              </ul>
            </details>
          )
        })}
      </div>
      <h2>השאלות</h2>
      <ol className="list">
        {task.items.map((item, i) => {
          const tried = answered.filter((w) => w.results[i] !== undefined)
          return (
            <li key={i} className="topic">
              <ItemText item={item} number={i + 1} />
              {tried.length > 0 && (
                <small>
                  פתרו נכון {tried.filter((w) => w.results[i]! > 0).length} מתוך {tried.length}
                </small>
              )}
            </li>
          )
        })}
      </ol>
      <Confirm
        label="למחוק את המטלה"
        className="button danger"
        title="למחוק את המטלה?"
        action="כן, למחוק"
        onConfirm={async () => {
          await deleteTask(info.id, task.id)
          go(`tasks/class/${info.id}`)
        }}
      >
        <p>היא תיעלם אצל כל התלמידים, ולא תראו יותר את התשובות שלהם בה.</p>
      </Confirm>
    </>
  )
}
