import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePreview } from '../account/preview'
import { useSession, useSessionState } from '../account/session'
import { itemHelp } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { Loading } from '../nerdy/Loading'
import { G } from '../physics/dynamics'
import { Warning } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import { PageHead } from '../shared/PageHead'
import { useInExercise } from '../study/activity'
import { Help, Say, StoryView } from './chain/ui'
import { useTasks } from './data'
import { onDue, useNow } from './deadline'
import { loadPaper, saveAnswers, saveExamNotes, startExam, submitExam } from './examData'
import { answersOpen, endsAt, examGrade, examState, examVerdict, finalAnswers, itemsFor, slotPoints, withSheet, type Change, type Exam, type Paper, type Sheet } from './exams'
import { NoteField, NoteText } from './NoteField'
import { useNotes } from './notes'
import { SolutionUpload, SolutionView, useSolution } from './Solution'
import type { SolutionKey } from './solution'
import { countBoth, headOf, numberOf, placeName } from './parts'
import { SlotFilm } from './AnswerFilm'
import { AnswerFields, Feedback, Given, SectionBody, TopBar, useTyped, type Dot } from './Section'
import { chainOf, recapOf, sectionText, slotsOf, titleOf } from './slots'
import { helpOff, type Item } from './tasks'
import './builder.css'
import './tasks.css'
import { FoldArrow } from '../shared/FoldArrow'

/** תלמיד במבחן: פתיח, שאלות עם שעון, ובסוף ציון */
export function ClassExamPage({ examId }: { examId: string }) {
  const { user } = useSession()
  const mine = useTasks()
  const now = useNow(1000)
  if (mine === undefined) return <Loading />
  const exam = mine?.exams.find((e) => e.id === examId)
  const sheet = mine?.sheets[examId]
  return (
    <>
      <PageHead to="tasks/exams" place="מבחנים" title={exam?.title ?? 'המבחן לא נמצא'} />
      {!exam ? (
        <p>ייתכן שהמורה מחק אותו.</p>
      ) : (
        <Stages classId={mine!.classId} uid={user.uid} exam={exam} sheet={sheet} now={now} />
      )}
    </>
  )
}

function Stages({ classId, uid, exam, sheet, now }: { classId: string; uid: string; exam: Exam; sheet: Sheet | undefined; now: number }) {
  const state = examState(exam, sheet, now)
  const started = sheet !== undefined
  const [paper, setPaper] = useState<Paper | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!started) return
    // מיד אחרי ההתחלה השרת עוד לא תמיד ראה את דף התשובות, ולכן מנסים שוב
    let active = true
    const load = (tries: number) =>
      loadPaper(classId, exam.id).then(
        (found) => active && setPaper(found),
        (e) => (tries > 0 ? void setTimeout(() => load(tries - 1), 800) : active && setError(errorText(e))),
      )
    void load(5)
    return () => {
      active = false
    }
  }, [classId, exam.id, started])

  if (error) return <p className="feedback wrong">{error}</p>
  if (state === 'waiting') return <p className="ask">המבחן ייפתח {onDue(exam.opens!.toDate())}.</p>
  if (state === 'missed') return <p className="ask">המבחן ננעל, ולא התחלתם אותו.</p>
  if (state === 'open')
    return (
      <section className="card">
        <p className="ask">
          {countBoth(exam.questions ?? exam.count, exam.count)}, {exam.minutes} דקות.
        </p>
        <ol className="howto">
          <li>כותבים תשובה.</li>
          <li>
            לוחצים <b>״לסעיף הבא״</b>. התשובה נשמרת לבד.
          </li>
          <li>
            בסוף לוחצים <b>״להגיש״</b>.
          </li>
        </ol>
        <p className="muted">
          השעון מתחיל כשלוחצים, וממשיך גם אם יוצאים מהאתר. נכון או לא נכון רואים רק אחרי ההגשה.
          {exam.lock && ' יש במבחן סעיף שאחריו אי אפשר לתקן את הקודמים, ותקבלו אזהרה לפני כן.'}
          {helpOff(exam) && ` במבחן הזה עונים ${helpOff(exam)}.`}
          {exam.due && ` המבחן ננעל לכולם ${onDue(exam.due.toDate())}.`}
        </p>
        <GravityNote exam={exam} />
        <button
          className="button primary big"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            startExam(classId, exam, uid).catch((e) => {
              setError(errorText(e))
              setBusy(false)
            })
          }}
        >
          להתחיל את המבחן
        </button>
      </section>
    )
  if (!paper) return <Loading />
  const items = itemsFor(paper, sheet)
  if (state === 'running')
    return <Running exam={exam} sheet={sheet!} items={items} now={now} who={uid} warn files={{ classId, kind: 'exam', work: exam.id, uid }} saveNotes={(patch) => saveExamNotes(classId, exam.id, uid, patch)} save={(change) => saveAnswers(classId, exam.id, uid, change)} submit={(change) => submitExam(classId, exam.id, uid, change)} />
  return <Done exam={exam} sheet={sheet!} items={items} now={now} files={{ classId, kind: 'exam', work: exam.id, uid }} />
}

/** ב־g של המבחן, ואזהרה למי שבחר בהגדרות ערך אחר. במהלך המבחן רק האזהרה, בקצרה */
function GravityNote({ exam, short }: { exam: Exam; short?: boolean }) {
  if (exam.g === undefined) return null
  if (exam.g === G) return short ? null : <p>במבחן הזה מחשבים עם <bdi>g = {exam.g}</bdi>, כמו שאתם רגילים.</p>
  return (
    <p className="feedback wrong" role={short ? undefined : 'alert'}>
      {short ? (
        <>
          כאן <bdi>g = {exam.g}</bdi>, ולא {G}.
        </>
      ) : (
        <>
          <strong>
            שימו לב: במבחן הזה מחשבים עם <bdi>g = {exam.g}</bdi>.
          </strong>{' '}
          אתם מתרגלים בדרך כלל עם <bdi>g = {G}</bdi>, ותשובה לפי הערך הזה יכולה להיחשב כטעות. ההגדרה שלכם לתרגול לא משתנה.
        </>
      )}
    </p>
  )
}

const WAIT = 600

function useStudentName() {
  const session = useSessionState()
  return session.status === 'in' ? session.profile.name : ''
}

/** המבחן עצמו. save ו־submit שומרים, ובתצוגה למורה לא שומרים כלום */
export function Running({ exam, sheet, items, now, who, warn, save: store, submit, saveNotes, files }: { exam: Exam; sheet: Sheet; items: Item[]; now: number; /** לפיו מערבבים את התשובות */ who: string; /** אזהרה לפני יציאה */ warn?: boolean; save: (change: Change) => Promise<unknown>; submit: (change: Change) => Promise<unknown>; saveNotes?: (patch: Record<string, string>) => Promise<unknown>; files?: SolutionKey }) {
  useInExercise()
  const preview = usePreview()
  const student = useStudentName()
  const notes = useNotes(sheet.notes, saveNotes)
  useLeaveWarning(
    warn
      ? {
          title: 'לצאת באמצע המבחן?',
          text: ['השעון ממשיך לרוץ גם אחרי שיוצאים.', 'התשובות שכתבתם נשמרות, וכשהזמן נגמר המבחן נסגר עם מה שיש בו. סעיף בלי תשובה לא מקבל ניקוד.'],
        }
      : null,
  )
  const [own, type] = useTyped(finalAnswers(sheet))
  const [locks, setLocks] = useState<Change['frozen']>({})
  /** מה שנכתב כאן והשרת עוד לא אישר, ומה מתוכו כבר בדרך אליו */
  const unsaved = useRef(new Map<string, number | null>())
  const sent = useRef(new Map<string, number | null>())
  const typed = withSheet(own, sheet, unsaved.current)
  const frozen: Change['frozen'] = { ...locks, ...sheet.frozen }
  const { answers } = typed
  const total = items.length
  /** total: כל הסעיפים, לפני ההגשה */
  const [at, setAt] = useState(0)
  const solution = useSolution(files, preview && at >= total)
  const [ask, setAsk] = useState<{ lock: number; to: number } | 'submit' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const set: typeof type = (id, value, more) => {
    unsaved.current.set(id, value)
    type(id, value, more)
  }

  async function send(change: Change, store: (change: Change) => Promise<unknown>) {
    const list = Object.entries(change.answers)
    for (const [id, value] of list) sent.current.set(id, value)
    const settle = (map: Map<string, number | null>) => list.forEach(([id, value]) => map.get(id) === value && map.delete(id))
    try {
      await store(change)
      settle(unsaved.current)
      setError(null)
    } finally {
      settle(sent.current)
    }
  }
  /** הנעילות שעוד לא שמורות */
  const newLocks = (all = locks) => Object.fromEntries(Object.entries(all).filter(([id]) => !(id in (sheet.frozen ?? {}))))
  function save(all = locks) {
    const change = { answers: Object.fromEntries([...unsaved.current].filter(([id, value]) => sent.current.get(id) !== value)), frozen: newLocks(all) }
    if (Object.keys(change.answers).length + Object.keys(change.frozen).length === 0) return
    send(change, store).catch((e) => setError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`))
  }
  // נשמר זמן קצר אחרי ההקלדה, וגם ביציאה מהמסך
  const latest = useRef(save)
  latest.current = save
  useEffect(() => {
    const timer = setTimeout(() => latest.current(), WAIT)
    return () => clearTimeout(timer)
  }, [own, locks])
  useEffect(() => () => latest.current(), [])

  const isLocked = (i: number) => slotsOf(items, i).some((slot) => slot.id in frozen)
  /** ״ידוע כי״ שעוד לא נפתח בדרך לסעיף הזה: מה שלפניו יינעל */
  function barrier(i: number) {
    if (!exam.lock) return -1
    for (let j = i; j > headOf(items, i); j--) if (recapOf(items, j) && !isLocked(j - 1)) return j
    return -1
  }
  function show(i: number) {
    save()
    setAt(i)
    window.scrollTo(0, 0)
  }
  function open(i: number) {
    const lock = i < total ? barrier(i) : -1
    if (lock >= 0) setAsk({ lock, to: i })
    else show(i)
  }
  /** נועל את כל הסעיפים של אותה שאלה שלפני lock, עם מה שכתוב בהם עכשיו */
  function freeze({ lock, to }: { lock: number; to: number }) {
    const next = { ...locks }
    for (let i = headOf(items, lock); i < lock; i++) for (const slot of slotsOf(items, i)) if (!(slot.id in frozen)) next[slot.id] = answers[slot.id] ?? null
    setLocks(next)
    save(next)
    setAt(to)
    window.scrollTo(0, 0)
  }

  const filled = (i: number) => slotsOf(items, i).filter((slot) => answers[slot.id] !== undefined).length
  const status = (i: number) => (filled(i) === slotsOf(items, i).length ? 'full' : filled(i) ? 'partial' : 'empty')
  const dots = items.map((_, i): Dot => {
    const state = status(i)
    const locked = isLocked(i)
    return { name: numberOf(items, i), state, sign: locked ? '🔒' : { full: '✓', partial: '½', empty: '' }[state], says: [{ full: 'יש תשובה', partial: 'חסר חלק מהתשובה', empty: 'בלי תשובה' }[state], locked && 'נעול'].filter(Boolean).join(', ') }
  })
  const missing = items.flatMap((_, i) => (status(i) === 'full' ? [] : [i]))
  const names = (list: number[]) => list.map((i) => placeName(items, i)).join('; ')
  // השעה על המסך מתעדכנת פעם בשנייה, וברגע ההתחלה היא מעט מאחור
  const left = Math.min(exam.minutes * 60, Math.max(0, Math.ceil((endsAt(exam, sheet, now) - now) / 1000)))

  return (
    <>
      <TopBar dots={dots} at={at} onOpen={open}>
        <span role="timer" aria-label="הזמן שנשאר">
          ⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </span>
      </TopBar>
      <GravityNote exam={exam} short />
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      {at >= total ? (
        <>
          <Help>כאן רואים מה כבר עניתם. לוחצים על סעיף כדי לחזור אליו.</Help>
          <ul className="list">
            {items.map((_, i) => (
              <li key={i}>
                <button type="button" className="row plain" onClick={() => open(i)}>
                  <span>
                    {placeName(items, i)}
                    <small>
                      {slotsOf(items, i).map((slot, k) => (
                        <span key={slot.id}>
                          {k > 0 && ' · '}
                          <Given slot={slot} value={answers[slot.id]} />
                        </span>
                      ))}
                    </small>
                  </span>
                  <small>{isLocked(i) ? 'נעול' : { full: 'יש תשובה', partial: 'חסר חלק', empty: 'ריק' }[status(i)]}</small>
                </button>
              </li>
            ))}
          </ul>
          {preview && <SolutionUpload solution={files && solution} student={student} kind="exam" />}
        </>
      ) : (
        <>
          <h2>{placeName(items, at)}</h2>
          {isLocked(at) && <p className="feedback hint">הסעיף נעול. אפשר לקרוא אותו, אבל לא לשנות.</p>}
          <SectionBody key={at} items={items} at={at} answers={answers} noHints={exam.noHints} noFormulas={exam.noFormulas}>
            <AnswerFields items={items} at={at} typed={typed} set={set} who={exam.shuffle ? who : undefined} locked={() => isLocked(at)} />
            {preview && <NoteField key={at} id={`note-${at}`} value={notes.of(at)} onChange={(text) => notes.set(at, text)} locked={isLocked(at)} />}
          </SectionBody>
          {notes.error && <p className="feedback wrong">{notes.error}</p>}
        </>
      )}
      <div className="exam-foot">
        {at >= total ? (
          <button type="button" className="button" onClick={() => show(total - 1)}>
            לחזור לשאלות
          </button>
        ) : at > 0 ? (
          <button type="button" className="button" onClick={() => show(at - 1)}>
            הקודם
          </button>
        ) : (
          <button type="button" className="button" onClick={() => show(total)}>
            כל הסעיפים
          </button>
        )}
        {at >= total ? (
          <button type="button" className="button primary" disabled={!!solution.busy} onClick={() => setAsk('submit')}>
            {solution.busy ? 'מעלים קבצים…' : 'להגיש את המבחן'}
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => open(at + 1)}>
            {at + 1 < total ? 'לסעיף הבא' : 'לסיום והגשה'}
          </button>
        )}
      </div>
      {ask === 'submit' && (
        <Warning title="להגיש את המבחן?" action="כן, להגיש" cancel="לחזור למבחן" onClose={() => setAsk(null)} onConfirm={async () => {
          // ההסבר נשמר לפני ההגשה, כי אחריה הדף נעול
          await notes.flush()
          await send({ answers: Object.fromEntries(unsaved.current), frozen: newLocks() }, submit)
        }}>
          <p>{missing.length ? `חסרה תשובה ב: ${names(missing)}.` : 'עניתם על הכול.'} אחרי ההגשה אי אפשר לשנות.</p>
          {preview && files && solution.pages?.length === 0 && <p className="feedback hint">לא צירפתם דף פתרון.</p>}
        </Warning>
      )}
      {ask !== null && ask !== 'submit' && (
        <Warning title="רגע לפני שממשיכים" action="להמשיך" cancel="לחזור" onClose={() => setAsk(null)} onConfirm={async () => freeze(ask)}>
          <p>ב{placeName(items, ask.lock)} כתובים ערכים נכונים מהסעיפים הקודמים. אחרי שתמשיכו לא תוכלו לשנות את הסעיפים שלפניו בשאלה הזאת.</p>
          {missing.some((i) => i >= headOf(items, ask.lock) && i < ask.lock) && <p className="feedback wrong">עוד לא עניתם על הכול ב: {names(missing.filter((i) => i >= headOf(items, ask.lock) && i < ask.lock))}.</p>}
        </Warning>
      )}
    </>
  )
}

/** אחרי ההגשה: הציון, וכשמותר גם מה לא היה נכון, למה, ומה היה צריך לעשות */
export function Done({ exam, sheet, items, now, back, files }: { exam: Exam; sheet: Sheet; items: Item[]; now: number; back?: ReactNode; files?: SolutionKey }) {
  const preview = usePreview()
  const student = useStudentName()
  const open = answersOpen(exam, now)
  const answers = finalAnswers(sheet)
  return (
    <section>
      <p className="ask">
        סיימתם את המבחן. הציון שלכם: <span className="grade">{examGrade(items, sheet, exam)}</span>
      </p>
      {!open && <p className="feedback hint">התשובות וההסבר על כל טעות ייפתחו כאן אחרי שהמבחן יינעל לכולם, {onDue(exam.due!.toDate())}.</p>}
      {preview && files && <SolutionView of={files} student={student} />}
      {items.map((_, i) => {
        const chain = chainOf(items, i)
        const slots = slotsOf(items, i)
        return (
          <section key={i} className="card">
            <h2>{placeName(items, i)}</h2>
            {chain?.index === 0 && (
              <details className="chapter-fold">
                <summary className="row">
                  <strong>הסיפור והנתונים</strong>
                  <FoldArrow />
                </summary>
                <div className="extras">
                  <StoryView start={chain.start} g={chain.g} steps={chain.steps} />
                </div>
              </details>
            )}
            {chain ? sectionText(items, i).map((text) => <p key={text}><Say text={text} /></p>) : <p>{titleOf(items, i)}</p>}
            {slots.map((slot) => (
              <div key={slot.id} className="answered">
                {slot.ask && (
                  <p>
                    <Say text={slot.ask} />
                  </p>
                )}
                <p>
                  עניתם: <Given slot={slot} value={answers[slot.id]} />
                </p>
                {open && <Feedback slot={slot} value={answers[slot.id]} verdict={examVerdict(items, sheet, slot, exam)} points={slotPoints(items, sheet, slot, exam)} byHand={sheet.marks?.[slot.id] !== undefined} open />}
                {open && answers[slot.id] !== undefined && <SlotFilm items={items} at={i} slot={slot} value={answers[slot.id]!} />}
              </div>
            ))}
            {preview && <NoteText text={sheet.notes?.[i] ?? ''} />}
            {open && back === undefined && slots.length > 0 && <HelpButton question={itemHelp('exam', exam.id, i, sheet.version)} />}
          </section>
        )
      })}
      {back ?? (
        <div className="actions">
          <a className="button primary" href="#/tasks/exams">
            לכל המבחנים
          </a>
        </div>
      )}
    </section>
  )
}
