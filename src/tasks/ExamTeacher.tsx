import { Empty, Framed } from '../shared/Framed'
import { useState } from 'react'
import { usePreview } from '../account/preview'
import { SolutionView } from './Solution'
import { lastSeen } from '../admin/activityText'
import type { ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { dayOf } from '../study/plan'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import { onDue } from './deadline'
import { deleteExam, loadClassExams, loadExamReport, markExam, updateExam } from './examData'
import { examGrade, examPoints, examState, examStatus, examVerdict, finalAnswers, itemsFor, MINUTES, slotPoints, type Exam } from './exams'
import { StudentAnswers } from './Report'
import { slotLabel, slotsOf } from './slots'
import { Versions, versionName } from './Versions'
import { insights } from './makeInsights'
import { Overview, QuestionStats } from './Insights'
import { emptyDraft, orderProblem, saveDraft } from './draft'
import { ItemText } from './ItemText'
import { Picker } from '../play/Picker'
import { StartBuilding } from './Builder'
import { countBoth, isPart, numberOf } from './parts'
import { helpOff } from './tasks'
import './tasks.css'
import { FoldArrow } from '../shared/FoldArrow'

const when = (exam: Exam) =>
  [
    `${exam.minutes} דקות`,
    countBoth(exam.questions ?? exam.count, exam.count),
    exam.opens && exam.opens.toMillis() > Date.now() && `נפתח ${onDue(exam.opens.toDate())}`,
    exam.due && `ננעל ${onDue(exam.due.toDate())}`,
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
      {data.exams.length === 0 && <Empty picture="pendulum">עוד לא ניתנו מבחנים ל{info.name}.</Empty>}
      <Framed>
      <ul className="list cards">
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
      </Framed>
    </>
  )
}

export function ExamReport({ info, examId }: { info: ClassInfo; examId: string }) {
  const { data, error, refresh } = useLoaded(async () => {
    const [{ exams, students }, report] = await Promise.all([loadClassExams(info.id), loadExamReport(info.id, examId)])
    return { exam: exams.find((e) => e.id === examId), students, ...report }
  })
  const preview = usePreview()
  const back = `tasks/class/${info.id}/exams`
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const { exam, students, paper, sheets } = data
  const { items } = paper
  if (!exam) return <PageHead to={back} place="כל המבחנים" title="המבחן לא נמצא" />
  const now = Date.now()
  // מי שלא התחיל ומועד הנעילה עבר מקבל 0, ולכן נספר בציונים
  const found = insights(
    students.map((s) => {
      const sheet = sheets[s.uid]
      const state = examState(exam, sheet, now)
      if (!sheet || state !== 'done') return { name: s.name, grade: state === 'missed' ? 0 : null, answers: [] }
      const own = itemsFor(paper, sheet)
      const answers = finalAnswers(sheet)
      return {
        name: s.name,
        grade: examGrade(own, sheet, exam),
        answers: own.map((_, i) => ({
          score: examPoints(own, sheet, i, exam),
          wrong: slotsOf(own, i).flatMap((slot) => {
            const value = answers[slot.id]
            return value === undefined || slotPoints(own, sheet, slot, exam) === 1 ? [] : [`${slot.label && slot.key !== 'words' ? `${slot.label}: ` : ''}${slotLabel(slot, value)}${sheet.version ? ` (גרסה ${sheet.version + 1})` : ''}`]
          }),
        })),
      }
    }),
    items.length,
  )

  function copy() {
    saveDraft(true, { ...emptyDraft(true), title: exam!.title, items, minutes: exam!.minutes, ...(exam!.g !== undefined && { g: exam!.g }), noHints: exam!.noHints, noFormulas: exam!.noFormulas, carried: exam!.carried, tolerance: exam!.tolerance ?? 1, shuffle: exam!.shuffle, versions: exam!.versions ?? 1, allowFix: exam!.lock ? undefined : true })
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
                <small>
                  {exam.versions && `גרסה ${(sheet.version ?? 0) + 1}, `}ציון {examGrade(itemsFor(paper, sheet), sheet, exam)}
                </small>
                <FoldArrow />
              </summary>
              <div className="extras">
                {preview && <SolutionView of={{ classId: info.id, kind: 'exam', work: exam.id, uid: s.uid }} student={s.name} />}
                <StudentAnswers
                  note={preview ? (i) => sheet.notes?.[i] : undefined}
                  items={itemsFor(paper, sheet)}
                  check={(slot) => {
                    const own = itemsFor(paper, sheet)
                    return { value: finalAnswers(sheet)[slot.id], verdict: examVerdict(own, sheet, slot, exam), points: slotPoints(own, sheet, slot, exam), byHand: sheet.marks?.[slot.id] !== undefined }
                  }}
                  onMark={async (slot, points) => {
                    await markExam(info.id, exam.id, s.uid, slot.id, points)
                    await refresh()
                  }}
                />
              </div>
            </details>
          )
        })}
      </div>
      <h2>{paper.versions ? versionName(0) : 'השאלות'}</h2>
      <ol className="list">
        {items.map((_, i) => (
          <li key={i} className="topic" data-part={isPart(items, i) || undefined}>
            <ItemText items={items} at={i} />
            <QuestionStats found={found.questions[i]!} />
          </li>
        ))}
      </ol>
      {paper.versions && (
        <>
          <h2>שאר הגרסאות</h2>
          <Versions items={items} list={paper.versions.map((v) => v.items)} />
        </>
      )}
      <Confirm
        label="למחוק את המבחן"
        className="button delete"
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
    const problem = orderProblem(exam.opens?.toDate() ?? null, due)
    if (problem) return setMessage(problem)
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
        <FoldArrow />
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
