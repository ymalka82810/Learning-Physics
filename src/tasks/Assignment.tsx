import { useState } from 'react'
import { usePreview } from '../account/preview'
import { useSessionState } from '../account/session'
import { itemHelp } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import { useInExercise } from '../study/activity'
import { Help } from './chain/ui'
import { isClosed, showDue, useNow } from './deadline'
import { answerSection, approvedFix, canAnswer, gradeOf, isAsking, isPerfect, isStale, mergeWork, missesOf, scoreOf, slotScore, solutionOpen, submitWork, verdictNow } from './grade'
import type { Answers } from './marking'
import { NoteField } from './NoteField'
import { useNotes } from './notes'
import { numberOf, placeName } from './parts'
import { SolutionUpload, SolutionView, useSolution } from './Solution'
import type { SolutionKey } from './solution'
import { SlotFilm } from './AnswerFilm'
import { AnswerFields, Feedback, Given, SectionBody, TopBar, useTyped, type Dot, type Typed } from './Section'
import { slotsOf, type Slot } from './slots'
import { helpOff, type Task, type Work } from './tasks'
import './builder.css'

/** מה התלמיד ענה, גם במטלות מלפני שנשמרו תשובות: שם נשמרו רק הטעויות */
function given(task: Task, work: Work, slot: Slot): number | undefined {
  const own = work.answers?.[slot.id]
  if (own !== undefined) return own
  return slotScore(task, work, slot) === 1 ? slot.value : missesOf(work, slot).at(-1)?.value
}
const answersOf = (task: Task, work: Work): Answers =>
  Object.fromEntries(task.items.flatMap((_, i) => slotsOf(task.items, i).flatMap((slot) => {
    const value = given(task, work, slot)
    return value === undefined ? [] : [[slot.id, value]]
  })))

/** בשדה נעול מוצגת התשובה שנבדקה, גם כשענו עליה במכשיר אחר בזמן שהמסך הזה פתוח */
export function withLocked(task: Task, work: Work, typed: Typed): Typed {
  const next: Typed = { answers: { ...typed.answers }, texts: { ...typed.texts }, other: { ...typed.other } }
  for (const slot of task.items.flatMap((_, i) => slotsOf(task.items, i))) {
    const value = given(task, work, slot)
    if (value === undefined || value === typed.answers[slot.id] || canAnswer(task, work, slot)) continue
    next.answers[slot.id] = value
    next.texts[slot.id] = String(value)
    next.other[slot.id] = false
  }
  return next
}

/** תלמיד עושה מטלה: בודק כל סעיף, רואה מה לא נכון ולמה, ומתקן בלי הגבלה עד המועד. save חסר בתצוגה למורה */
export function Assignment({ task, saved, save, back, saveExtras, files }: { task: Task; saved: Work | undefined; save?: (work: Work, answered?: { right: boolean }) => Promise<void>; back: { href: string; name: string }; /** ההסבר והקבצים. חסרים בתצוגה למורה */ saveExtras?: (extras: Pick<Work, 'notes' | 'files'>) => Promise<void>; files?: SolutionKey }) {
  // נקבע בכניסה. מכאן והלאה המסך הוא שכותב, ומהמורה מגיעים רק ניקוד ותשובה לבקשה
  const [own, setOwn] = useState<Work>(() => ({ ...saved, results: saved?.results ?? [], misses: saved?.misses ?? [] }))
  const work: Work = save ? { ...mergeWork(own, saved), marks: saved?.marks, reply: saved?.reply } : own
  const [written, set] = useTyped(answersOf(task, work))
  const typed = withLocked(task, work, written)
  const now = useNow(1000)
  const total = task.items.length
  const closed = isClosed(task, now)
  const full = isPerfect(task, work)
  const submitted = !!work.rounds?.length || work.results.length >= total
  const scores = task.items.map((_, i) => scoreOf(task, work, i))
  const firstOpen = scores.findIndex((s) => s === undefined)
  const approved = closed || full ? -1 : approvedFix(task, work)
  /** total: מסך הסיכום */
  const [at, setAt] = useState(() => (approved >= 0 ? approved : closed || full || submitted ? total : firstOpen < 0 ? total : firstOpen))
  const [error, setError] = useState<string | null>(null)
  const [empty, setEmpty] = useState(false)
  const begun = scores.some((s) => s !== undefined)
  useInExercise()
  const preview = usePreview()
  const session = useSessionState()
  const notes = useNotes(saved?.notes, saveExtras && ((patch) => saveExtras({ notes: patch })))
  const solution = useSolution(files, preview && at >= total, (count) => void saveExtras?.({ files: count }).catch(() => {}))
  useLeaveWarning(
    save && !closed && begun && !submitted
      ? {
          title: 'לצאת באמצע המטלה?',
          text: ['מה שכבר בדקתם נשמר.', task.due ? 'סעיפים שלא תענו עליהם עד המועד יקבלו 0.' : 'המטלה לא תיחשב כמוגשת עד שתלחצו ״להגיש״.'],
        }
      : null,
  )

  function write(next: Work, answered?: { right: boolean }) {
    setOwn(next)
    setError(null)
    save?.(next, answered).catch((e) => setError(`זה לא נשמר. ${errorText(e) ?? ''}`))
  }
  function open(i: number) {
    setAt(i)
    setEmpty(false)
    window.scrollTo(0, 0)
  }

  const slots = at < total ? slotsOf(task.items, at) : []
  /** מה שהתלמיד כתב מאז הבדיקה האחרונה */
  const fresh = (slot: Slot) => canAnswer(task, work, slot) && typed.answers[slot.id] !== undefined && typed.answers[slot.id] !== given(task, work, slot)
  const waiting = slots.filter(fresh)

  function check() {
    if (!waiting.length) return setEmpty(true)
    setEmpty(false)
    const time = Date.now()
    let next = answerSection(task, work, Object.fromEntries(waiting.map((s) => [s.id, typed.answers[s.id]!])), time)
    // ציון מלא מסיים את המטלה, גם בלי ללחוץ ״להגיש״
    if (isPerfect(task, next)) next = submitWork(task, next, time)
    write(next, { right: waiting.every((s) => slotScore(task, next, s) === 1) })
  }
  const ask = () => write({ ...work, asked: (work.asked ?? 0) + 1, askedAt: Date.now() })

  const dots = task.items.map((_, i): Dot => {
    const score = scores[i]
    const part = slotsOf(task.items, i).some((s) => slotScore(task, work, s) === undefined)
    const state = score === undefined ? 'empty' : score === 1 ? 'full' : part ? 'partial' : 'wrong'
    return { name: numberOf(task.items, i), state, ...{ empty: { sign: '', says: 'עוד לא עניתם' }, full: { sign: '✓', says: 'נכון' }, partial: { sign: '½', says: 'חסרה תשובה' }, wrong: { sign: '✗', says: 'יש מה לתקן' } }[state] }
  })
  const solutions = solutionOpen(task, work, now)
  const asking = isAsking(work)
  const declined = !asking && !!work.asked && work.reply?.ok === false
  /** טעויות שאי אפשר לתקן בלי אישור */
  const stuck = !closed && task.items.some((_, i) => slotsOf(task.items, i).some((s) => (slotScore(task, work, s) ?? 1) < 1 && !canAnswer(task, work, s)))
  const permission = stuck && (
    <div className="card">
      <p>{asking ? 'שלחתם למורה בקשה לתקן. כשהיא תאושר אפשר יהיה לשנות את התשובות הלא נכונות.' : declined ? 'המורה לא אישר לתקן הפעם. אפשר לבקש שוב.' : 'במטלה הזאת צריך אישור של המורה כדי לתקן תשובה שכבר נבדקה.'}</p>
      {!asking && (
        <button type="button" className="button" onClick={ask}>
          לבקש מהמורה לתקן
        </button>
      )}
    </div>
  )
  const alert = error && (
    <p className="feedback wrong" role="alert">
      {error}
    </p>
  )
  const top = <TopBar dots={dots} at={at} onOpen={open} />

  if (at >= total) {
    const missing = scores.flatMap((s, i) => (s === undefined ? [placeName(task.items, i)] : []))
    return (
      <>
        {top}
        {alert}
        <p className="ask">
          {submitted || closed ? 'הציון שלכם' : 'הציון עד עכשיו'}: <span className="grade">{gradeOf(task, work)}</span>
        </p>
        <p className="muted">את הציון רואים רק אתם והמורה.</p>
        {full ? (
          <p className="feedback right">קיבלתם ציון מלא, ולכן המטלה הסתיימה ואין מה לתקן. הפתרון המלא פתוח בכל סעיף.</p>
        ) : closed ? (
          <p className="feedback hint">הזמן נגמר, ואי אפשר לשנות. בכל סעיף אפשר לראות מה לא היה נכון, למה, ומה היה צריך לעשות.</p>
        ) : submitted ? (
          <p className="feedback hint">המטלה הוגשה. אפשר להמשיך לתקן{task.due ? ` עד ${showDue(task.due.toDate())}` : ''}, והציון יתעדכן רק כלפי מעלה.</p>
        ) : (
          <Help>{missing.length ? `עוד לא עניתם על: ${missing.join('; ')}.` : 'עניתם על הכול.'} אחרי ההגשה עדיין אפשר לתקן{task.due ? ', עד המועד' : ''}.</Help>
        )}
        {(work.rounds?.length ?? 0) > 1 && (
          <p>
            הדרך שלכם: <bdi dir="rtl">{work.rounds!.map((r) => r.grade).join(' ← ')}</bdi>
          </p>
        )}
        {permission}
        {preview && !closed && <SolutionUpload solution={files && solution} student={session.status === 'in' ? session.profile.name : ''} kind="task" />}
        {preview && closed && files && <SolutionView of={files} student={session.status === 'in' ? session.profile.name : ''} />}
        <ul className="list">
          {task.items.map((_, i) => (
            <li key={i}>
              <button type="button" className="row plain" onClick={() => open(i)}>
                <span>
                  {placeName(task.items, i)}
                  <small>
                    {slotsOf(task.items, i).map((s, k) => (
                      <span key={s.id}>
                        {k > 0 && ' · '}
                        <Given slot={s} value={given(task, work, s)} />
                      </span>
                    ))}
                  </small>
                </span>
                <small>{dots[i]!.sign} {dots[i]!.says}</small>
              </button>
            </li>
          ))}
        </ul>
        <div className="exam-foot">
          {!submitted && !closed ? (
            <>
              {missing.length > 0 && (
                <button type="button" className="button" onClick={() => open(firstOpen)}>
                  להמשיך לענות
                </button>
              )}
              <button type="button" className="button primary" disabled={!begun} onClick={() => write(submitWork(task, work, Date.now()))}>
                להגיש
              </button>
            </>
          ) : (
            <a className="button primary" href={back.href}>
              {back.name}
            </a>
          )}
        </div>
      </>
    )
  }

  const done = scores[at] === 1
  const stale = !closed && !full ? slots.filter((s) => isStale(task, work, s)) : []
  return (
    <>
      {top}
      {alert}
      <h2>{placeName(task.items, at)}</h2>
      {approved === at && <p className="feedback right">קיבלתם אישור מהמורה לתקן. משנים את התשובה ולוחצים ״לבדוק״.</p>}
      {closed && <p className="feedback hint">הזמן נגמר. אפשר לראות, ואי אפשר לשנות.</p>}
      <SectionBody
        key={at}
        items={task.items}
        at={at}
        answers={typed.answers}
        sign={(slot) => ({ 1: '✓', 0: '✗' })[slotScore(task, work, slot) ?? -1] ?? ''}
        noHints={task.noHints}
        noFormulas={task.noFormulas}
        revealed={done || solutions}
      >
        <AnswerFields
          items={task.items}
          at={at}
          typed={typed}
          set={set}
          locked={(slot) => closed || full || !canAnswer(task, work, slot)}
          after={(slot) => {
            const score = slotScore(task, work, slot)
            if (score === undefined) return closed && <Feedback slot={slot} value={undefined} verdict={undefined} points={0} open />
            if (fresh(slot)) return <p className="muted">שיניתם את התשובה. לחצו ״לבדוק״.</p>
            const value = given(task, work, slot)
            const verdict = value === undefined ? undefined : verdictNow(task, work, slot, { ...answersOf(task, work), [slot.id]: value })
            return (
              <>
                <Feedback slot={slot} value={value ?? NaN} verdict={verdict} points={score} open={solutions} byHand={work.marks?.[slot.id] !== undefined} />
                {solutions && (submitted || closed) && value !== undefined && <SlotFilm items={task.items} at={at} slot={slot} value={value} />}
                {stale.includes(slot) && <p className="muted">אפשר לחשב שוב, לשנות וללחוץ ״לבדוק״.</p>}
              </>
            )
          }}
        />
        {preview && <NoteField key={at} id={`note-${at}`} value={notes.of(at)} onChange={(text) => notes.set(at, text)} locked={closed} />}
        {notes.error && <p className="feedback wrong">{notes.error}</p>}
        {save && slots[0] && <HelpButton question={itemHelp('task', task.id, at)} />}
      </SectionBody>
      {empty && (
        <p className="feedback wrong" role="alert">
          {slots.some((s) => scores[at] !== undefined && slotScore(task, work, s) !== 1) ? 'קודם משנים את התשובה, ואז בודקים שוב.' : 'קודם כותבים תשובה, ואז בודקים.'}
        </p>
      )}
      {permission}
      {helpOff(task) && <p className="muted">במטלה הזאת עונים {helpOff(task)}.</p>}
      {!done && !closed && <p className="muted">אפשר לבדוק ולתקן {task.askFirst ? 'באישור המורה' : 'כמה פעמים שרוצים'}. המורה רואה גם תשובות לא נכונות, כדי שיוכל לעזור.</p>}
      <div className="exam-foot">
        {(done && !stale.length) || closed || slots.every((s) => !canAnswer(task, work, s)) ? (
          at > 0 && (
            <button type="button" className="button" onClick={() => open(at - 1)}>
              הקודם
            </button>
          )
        ) : (
          <button type="button" className="button primary" onClick={check}>
            לבדוק
          </button>
        )}
        <button type="button" className={(done && !stale.length) || closed ? 'button primary' : 'button'} onClick={() => open(at + 1)}>
          {at + 1 < total ? 'לסעיף הבא' : 'לסיכום'}
        </button>
      </div>
    </>
  )
}
