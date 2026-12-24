import { useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { activeSkins } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { QuestionCard, type Finish } from '../practice/QuestionCard'
import { clearRound, loadRound, NEW_ATTEMPT, saveRound, type Attempt } from '../practice/round'
import { itemHelp } from '../help/help'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import { PageHead } from '../shared/PageHead'
import { saveWork, useTasks } from './data'
import { isClosed, useNow } from './deadline'
import { gradeOf, pointsOf, rightCount } from './grade'
import { PartContext } from './PartContext'
import { numberOf } from './parts'
import { helpOff, labelOf, questionOf, type Task, type Work } from './tasks'
import './tasks.css'

/** תלמיד עושה מטלה: שאלה אחרי שאלה, ובסוף סיכום. */
export function TaskPage({ taskId }: { taskId: string }) {
  const mine = useTasks()
  if (mine === undefined) return <Loading />
  const task = mine?.tasks.find((t) => t.id === taskId)
  return (
    <>
      <PageHead to="tasks" place="מטלות" title={task?.title ?? 'המטלה לא נמצאה'} />
      {task ? <Questions classId={mine!.classId} task={task} saved={mine!.work[taskId]} /> : <p>ייתכן שהמורה מחק אותה.</p>}
    </>
  )
}

function Questions({ classId, task, saved }: { classId: string; task: Task; saved: Work | undefined }) {
  const { user } = useSession()
  // נקבע בכניסה. מכאן והלאה המסך הוא שכותב
  const [work, setWork] = useState<Work>(() => ({ results: saved?.results ?? [], misses: saved?.misses ?? [] }))
  /** השאלה שמוצגת. נשארת גם אחרי התשובה, עד שממשיכים */
  const [at, setAt] = useState(work.results.length)
  const [error, setError] = useState<string | null>(null)
  const total = task.items.length
  const closed = isClosed(task, useNow(1000))
  const begun = work.results.length > 0 || work.misses.length > 0
  useLeaveWarning(
    !closed && begun && work.results.length < total
      ? {
          title: 'לצאת באמצע המטלה?',
          text: [
            'מה שכבר עניתם נשמר.',
            task.due ? 'שאלות שלא תענו עליהן עד מועד ההגשה יקבלו 0, והציון יהיה בהתאם.' : 'המטלה לא תיחשב כמוגשת עד שתענו על כל השאלות.',
          ],
        }
      : null,
  )

  function save(next: Work, answered: boolean) {
    setWork(next)
    setError(null)
    saveWork(classId, user.uid, task.id, next, answered).catch((e) => setError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`))
  }

  return (
    <>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      {/* שאלה שכבר נענתה נשארת על המסך עם הפתרון, גם אם הזמן נגמר בינתיים */}
      {at >= total ? (
        <Summary task={task} work={work} />
      ) : closed && work.results.length <= at ? (
        <>
          <p className="ask">
            הזמן להגשה נגמר. עניתם על {work.results.length} מתוך {total} שאלות, והמורה רואה אותן.
          </p>
          <a className="button primary" href="#/tasks">
            לכל המטלות
          </a>
        </>
      ) : (
        <>
          <div className="round">
            <small>
              שאלה {at + 1} מתוך {total}
            </small>
            <span className="meter">
              <i style={{ width: `${(work.results.length / total) * 100}%` }} />
            </span>
          </div>
          <PartContext key={`context-${at}`} items={task.items} at={at} />
          <OneQuestion
            key={at}
            task={task}
            at={at}
            work={work}
            roundKey={`task/${user.uid}/${task.id}/${at}`}
            onSave={save}
            onNext={() => {
              setAt(at + 1)
              window.scrollTo(0, 0)
            }}
          />
        </>
      )}
    </>
  )
}

function OneQuestion(props: {
  task: Task
  at: number
  work: Work
  roundKey: string
  onSave: (work: Work, answered: boolean) => void
  onNext: () => void
}) {
  const { task, at, work, roundKey, onSave, onNext } = props
  const { profile } = useSession()
  const skins = useMemo(() => activeSkins(profile), [profile])
  const item = task.items[at]!
  const question = useMemo(() => {
    const full = questionOf(item)
    // שאלה בלי רמז לא מציגה כפתור רמז, וגם לא מציעה לפתוח אחד אחרי טעות
    return full && task.noHints ? { ...full, hint: '' } : full
  }, [item, task.noHints])
  const subtopic = item.kind === 'site' ? findSubtopic(item.subtopicId)?.subtopic : undefined
  // הטעויות מהשרת, כדי שרענון או מכשיר אחר לא יחזירו ניסיונות
  const [attempt, setAttempt] = useState<Attempt>(() => ({
    hint: loadRound(roundKey).open?.hint ?? NEW_ATTEMPT.hint,
    wrong: work.misses.filter((m) => m.question === at).map((m) => m.value),
  }))
  const next = (
    <div className="actions">
      <button className="button primary" onClick={onNext}>
        {at + 1 < task.items.length ? 'לשאלה הבאה' : 'לסיכום'}
      </button>
    </div>
  )
  /** שאלה שהוסרה מהאתר אחרי שהמטלה נשלחה לא נחשבת נגד התלמיד */
  if (!question)
    return (
      <>
        <p>השאלה הזאת כבר לא קיימת באתר, והיא נחשבת לכם כנכונה.</p>
        <button
          className="button primary"
          onClick={() => {
            onSave({ ...work, results: [...work.results, 2] }, false)
            onNext()
          }}
        >
          להמשיך
        </button>
      </>
    )

  function missesOf(tried: Attempt) {
    const before = work.misses.filter((m) => m.question === at)
    return [...work.misses, ...tried.wrong.slice(before.length).map((value) => ({ question: at, value, at: Date.now() }))]
  }

  function change(tried: Attempt) {
    setAttempt(tried)
    saveRound(roundKey, { outcomes: [], open: { templateId: question!.templateId, seed: question!.seed, ...tried } })
    // הטעות השנייה נשמרת יחד עם סיום השאלה
    if (tried.wrong.length === 1 && attempt.wrong.length === 0) onSave({ ...work, misses: missesOf(tried) }, false)
  }

  function finish({ value, correct, half }: Finish) {
    const wrong = !correct && value !== null ? [...attempt.wrong, value] : attempt.wrong
    onSave({ results: [...work.results, correct ? (half ? 1 : 2) : 0], misses: missesOf({ ...attempt, wrong }) }, true)
    clearRound(roundKey)
  }

  return (
    <QuestionCard
      question={question}
      subtopic={subtopic}
      noFormulas={task.noFormulas}
      skins={skins}
      attempt={attempt}
      onAttempt={change}
      onFinish={finish}
      endOnLoss
      stakes={{
        hint: ['אם תפתחו את הרמז, תשובה נכונה תיתן רק חצי מהציון על השאלה.'],
        solution: ['אם תפתחו את הפתרון, לא תקבלו ציון על השאלה הזאת.'],
      }}
      help={itemHelp('task', task.id, at)}
      note={`${helpOff(task) ? `במטלה הזאת עונים ${helpOff(task)}. ` : ''}יש שני ניסיונות. המורה רואה גם תשובות לא נכונות, כדי שיוכל לעזור.`}
      after={next}
    />
  )
}

const RESULTS = ['לא נפתר', 'נכון, עם עזרה', 'נכון']

function Summary({ task, work }: { task: Task; work: Work }) {
  return (
    <section>
      <p className="ask">
        סיימתם את המטלה: {rightCount(task, work)} מתוך {task.items.length} תשובות נכונות. הציון שלכם: <span className="grade">{gradeOf(task, work)}</span>
      </p>
      <p className="muted">את הציון רואים רק אתם והמורה.</p>
      <ol className="list">
        {task.items.map((item, i) => {
          const question = questionOf(item)
          return (
            <li key={i} className="row">
              <span>
                {numberOf(task.items, i)}. {question?.text ?? 'שאלה שהוסרה'}
                {question && <small>התשובה: {labelOf(question, question.answer)}</small>}
              </span>
              <small>{RESULTS[pointsOf(task, work, i)!]}</small>
            </li>
          )
        })}
      </ol>
      <div className="actions">
        <a className="button primary" href="#/tasks">
          לכל המטלות
        </a>
      </div>
    </section>
  )
}
