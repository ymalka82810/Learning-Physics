import { useState } from 'react'
import { lastSeen } from '../admin/activityText'
import type { ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { dayOf } from '../study/plan'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import { showDue } from './deadline'
import { deleteExam, loadClassExams, loadExamReport, updateExam } from './examData'
import { examGrade, examState, examStatus, isExamRight, MINUTES, type Exam } from './exams'
import { givenLabel } from './grade'
import { insights } from './insights'
import { Overview, QuestionStats } from './Insights'
import { emptyDraft, saveDraft } from './draft'
import { ItemText } from './ItemText'
import { Picker } from '../play/Picker'
import { StartBuilding } from './Builder'
import { countBoth, isCarried, numberOf } from './parts'
import { helpOff } from './tasks'
import './tasks.css'

const when = (exam: Exam) =>
  [
    `${exam.minutes} דקות`,
    countBoth(exam.questions ?? exam.count, exam.count),
    exam.opens && exam.opens.toMillis() > Date.now() && `נפתח ${showDue(exam.opens.toDate())}`,
    exam.due && `${exam.due.toMillis() > Date.now() ? 'ננעל' : 'ננעל ב־'} ${showDue(exam.due.toDate())}`,
  ]
    .filter(Boolean)
    .join(', ')

export function ExamsList({ info }: { info: ClassInfo }) {
  const { data, error } = useLoaded(() => loadClassExams(info.id))
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  return (
    <>
      <StartBuilding info={info} exam />
      {data.exams.length === 0 && <p className="muted">עוד לא ניתנו מבחנים ל{info.name}.</p>}
      <ul className="list">
        {data.exams.map((exam) => (
          <li key={exam.id}>
            <a className="row" href={`#/tasks/class/${info.id}/exam-${exam.id}`}>
              <span>
                <strong>{exam.title}</strong>
                <small>{when(exam)}</small>
              </span>
              <small>{examStatus(exam, Date.now())}</small>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

export function ExamReport({ info, examId }: { info: ClassInfo; examId: string }) {
  const { data, error, refresh } = useLoaded(async () => {
    const [{ exams, students }, report] = await Promise.all([loadClassExams(info.id), loadExamReport(info.id, examId)])
    return { exam: exams.find((e) => e.id === examId), students, ...report }
  })
  const back = `tasks/class/${info.id}/exams`
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const { exam, students, items, sheets } = data
  if (!exam) return <PageHead to={back} place="כל המבחנים" title="המבחן לא נמצא" />
  const now = Date.now()
  // מי שלא התחיל ומועד הנעילה עבר מקבל 0, ולכן נספר בציונים
  const found = insights(
    students.map((s) => {
      const sheet = sheets[s.uid]
      const state = examState(exam, sheet, now)
      if (!sheet || state !== 'done') return { name: s.name, grade: state === 'missed' ? 0 : null, answers: [] }
      return {
        name: s.name,
        grade: examGrade(items, sheet),
        answers: items.map((item, i) => {
          const value = sheet.answers[i]
          const right = isExamRight(items, sheet, i)
          return { score: right ? 1 : 0, wrong: right || value === undefined ? [] : [givenLabel(item, value, sheet.startedAt?.toMillis() ?? 0)] }
        }),
      }
    }),
    items.length,
  )

  function copy() {
    saveDraft(true, { ...emptyDraft(true), title: exam!.title, items, minutes: exam!.minutes, ...(exam!.g !== undefined && { g: exam!.g }), noHints: exam!.noHints, noFormulas: exam!.noFormulas })
    go(`tasks/class/${info.id}/exam-new`)
  }

  return (
    <>
      <PageHead to={back} place="כל המבחנים" title={exam.title} />
      <p className="muted">
        ניתן: {lastSeen(exam.createdAt)}. {when(exam)}
        {helpOff(exam) && `. ${helpOff(exam)}`}
        {exam.g !== undefined && (
          <>
            . <bdi>g = {exam.g}</bdi>
          </>
        )}
      </p>
      <div className="actions">
        <button className="button small" onClick={copy}>
          לשכפל
        </button>
        <button className="button small" onClick={() => void refresh()}>
          לרענן
        </button>
      </div>
      <Extend info={info} exam={exam} onSaved={refresh} />
      <Overview found={found} total={students.length} numberOf={(i) => numberOf(items, i)} />
      <h2>התלמידים</h2>
      {students.length === 0 && <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>}
      <div className="list">
        {students.map((s) => {
          const sheet = sheets[s.uid]
          const state = examState(exam, sheet, now)
          if (!sheet || state !== 'done')
            return (
              <div key={s.uid} className="chapter-fold row">
                <strong>{s.name}</strong>
                <small>{state === 'running' ? 'באמצע המבחן' : state === 'missed' ? 'לא נבחן, ציון 0' : 'עוד לא התחיל'}</small>
              </div>
            )
          return (
            <details key={s.uid} className="chapter-fold">
              <summary className="row">
                <strong>{s.name}</strong>
                <small>ציון {examGrade(items, sheet)}</small>
              </summary>
              <ul>
                {items.map((item, i) => (
                  <li key={i} className="row">
                    <span>
                      שאלה {numberOf(items, i)}
                      <small>{sheet.answers[i] === undefined ? 'בלי תשובה' : `נענה: ${givenLabel(item, sheet.answers[i], sheet.startedAt?.toMillis() ?? 0)}`}</small>
                    </span>
                    <small>{isCarried(items, sheet.answers, i) ? '✓ טעות נגררת, התקבל' : isExamRight(items, sheet, i) ? '✓ נכון' : '✗ לא נכון'}</small>
                  </li>
                ))}
              </ul>
            </details>
          )
        })}
      </div>
      <h2>השאלות</h2>
      <ol className="list">
        {items.map((_, i) => (
          <li key={i} className="topic">
            <ItemText items={items} at={i} />
            <QuestionStats found={found.questions[i]!} />
          </li>
        ))}
      </ol>
      <Confirm
        label="למחוק את המבחן"
        className="button danger"
        title="למחוק את המבחן?"
        action="כן, למחוק"
        onConfirm={async () => {
          await deleteExam(info.id, exam.id)
          go(back)
        }}
      >
        <p>הוא ייעלם אצל כל תלמידי {info.name}, יחד עם התשובות והציונים שלהם בו.</p>
        <p>הציונים יוסרו מטבלת הציונים, והממוצע של התלמידים ישתנה. אי אפשר לשחזר.</p>
      </Confirm>
    </>
  )
}

/** הארכת מועד או זמן */
function Extend({ info, exam, onSaved }: { info: ClassInfo; exam: Exam; onSaved: () => Promise<void> }) {
  const old = exam.due?.toDate()
  const [day, setDay] = useState(old ? dayOf(old) : '')
  const [time, setTime] = useState(old ? old.toTimeString().slice(0, 5) : '20:00')
  const [minutes, setMinutes] = useState(String(exam.minutes))
  const [message, setMessage] = useState<string | null>(null)

  async function save() {
    const due = day ? new Date(`${day}T${time || '23:59'}`) : null
    setMessage(null)
    try {
      await updateExam(info.id, exam.id, { title: exam.title, due, minutes: Number(minutes) })
      await onSaved()
      setMessage('נשמר.')
    } catch (e) {
      setMessage(`לא נשמר. ${errorText(e) ?? ''}`)
    }
  }

  return (
    <details className="chapter-fold">
      <summary className="row">
        <strong>להאריך זמן או מועד</strong>
      </summary>
      <section className="card">
        <Picker label="כמה זמן למבחן" value={minutes} options={MINUTES.map((m) => ({ value: String(m), name: `${m} דקות` }))} onChange={setMinutes} />
        <div className="due">
          <label>
            ננעל ביום
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
          <label>
            בשעה
            <input type="time" disabled={!day} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        <Confirm label="לשמור" className="button primary" title="לשנות את המבחן?" action="כן, לשנות" onConfirm={save}>
          <p>השינוי חל מיד, גם על מי שבאמצע המבחן. תשובות שנשמרו לא נמחקות, ומי שכבר הגיש לא מושפע.</p>
          <p>אם קיצרתם את הזמן או הקדמתם את הנעילה, מבחן של מי שעוד כותב יכול להיסגר מיד. אם הארכתם, מי שהזמן שלו נגמר בלי שהגיש יוכל להמשיך.</p>
        </Confirm>
        {message && <p role="status">{message}</p>}
      </section>
    </details>
  )
}
