import { useEffect, useMemo, useRef, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { activeSkins } from '../game/rules'
import { SceneView } from '../engine/SceneView'
import { G } from '../physics/dynamics'
import { Loading } from '../nerdy/Loading'
import { NumberField } from '../play/NumberField'
import { Formulas } from '../practice/LessonPage'
import { parseAnswer } from '../questions/engine'
import { Formula } from '../questions/Formula'
import { Confirm } from '../shared/Confirm'
import { itemHelp } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { said } from '../shared/notation'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import { PageHead } from '../shared/PageHead'
import { useInExercise } from '../study/activity'
import { useTasks } from './data'
import { showDue, useNow } from './deadline'
import { loadPaper, saveAnswers, startExam, submitExam } from './examData'
import { answersOpen, endsAt, examGrade, examState, isExamRight, type Exam, type Sheet } from './exams'
import { givenLabel } from './grade'
import { TaskImage } from './TaskImage'
import { PartContext } from './PartContext'
import { countBoth, hideLinked, numberOf } from './parts'
import { countQuestions, helpOff, labelOf, questionOf, type Item } from './tasks'
import './tasks.css'
import '../practice/question.css'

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
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!started) return
    // מיד אחרי ההתחלה השרת עוד לא תמיד ראה את דף התשובות, ולכן מנסים שוב
    let active = true
    const load = (tries: number) =>
      loadPaper(classId, exam.id).then(
        (found) => active && setItems(found),
        (e) => (tries > 0 ? void setTimeout(() => load(tries - 1), 800) : active && setError(errorText(e))),
      )
    void load(5)
    return () => {
      active = false
    }
  }, [classId, exam.id, started])

  if (error) return <p className="feedback wrong">{error}</p>
  if (state === 'waiting') return <p className="ask">המבחן ייפתח ב־{showDue(exam.opens!.toDate())}.</p>
  if (state === 'missed') return <p className="ask">המבחן ננעל, ולא התחלתם אותו.</p>
  if (state === 'open')
    return (
      <section className="card">
        <p className="ask">
          {countBoth(exam.questions ?? exam.count, exam.count)}, {exam.minutes} דקות.
        </p>
        <p>
          הזמן מתחיל לרוץ כשלוחצים, וממשיך גם אם יוצאים מהאתר. אפשר לעבור בין השאלות ולשנות תשובות עד שמגישים. אין סימון של נכון או לא נכון עד הסוף.
          {helpOff(exam) && ` במבחן הזה עונים ${helpOff(exam)}.`}
          {exam.due && ` המבחן ננעל לכולם ב־${showDue(exam.due.toDate())}.`}
        </p>
        <GravityNote exam={exam} />
        <button
          className="button primary big"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            startExam(classId, exam.id, uid).catch((e) => {
              setError(errorText(e))
              setBusy(false)
            })
          }}
        >
          להתחיל את המבחן
        </button>
      </section>
    )
  if (!items) return <Loading />
  if (state === 'running') return <Running classId={classId} uid={uid} exam={exam} sheet={sheet!} items={items} now={now} />
  return <Done exam={exam} sheet={sheet!} items={items} now={now} />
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

function Running({ classId, uid, exam, sheet, items, now }: { classId: string; uid: string; exam: Exam; sheet: Sheet; items: Item[]; now: number }) {
  const { profile } = useSession()
  const skins = useMemo(() => activeSkins(profile), [profile])
  useInExercise()
  useLeaveWarning({
    title: 'לצאת באמצע המבחן?',
    text: ['השעון ממשיך לרוץ גם אחרי שיוצאים.', 'התשובות שכתבתם נשמרות, וכשהזמן נגמר המבחן נסגר עם מה שיש בו. שאלה בלי תשובה לא מקבלת ניקוד.'],
  })
  const [answers, setAnswers] = useState(sheet.answers)
  /** מה שכתוב בשדות, גם כשזה עוד לא מספר */
  const [raw, setRaw] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(sheet.answers).map(([i, v]) => [i, String(v)])))
  const [at, setAt] = useState(0)
  const [hint, setHint] = useState(false)
  const [formulas, setFormulas] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const saved = useRef(JSON.stringify(sheet.answers))

  function save(next: Sheet['answers']) {
    const text = JSON.stringify(next)
    if (text === saved.current) return
    saved.current = text
    saveAnswers(classId, exam.id, uid, next).then(
      () => setError(null),
      (e) => {
        saved.current = ''
        setError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`)
      },
    )
  }
  // נשמר זמן קצר אחרי ההקלדה, וגם ביציאה מהמסך
  const latest = useRef(answers)
  latest.current = answers
  useEffect(() => {
    const timer = setTimeout(() => save(answers), 600)
    return () => clearTimeout(timer)
  }, [answers])
  useEffect(() => () => save(latest.current), [])

  function set(value: number | null) {
    const next = { ...answers }
    if (value === null) delete next[at]
    else next[at] = value
    setAnswers(next)
  }

  function open(i: number) {
    save(answers)
    setAt(i)
    setHint(false)
    setFormulas(false)
  }

  const item = items[at]!
  const question = hideLinked(items, at)
  const subtopic = item.kind === 'site' ? findSubtopic(item.subtopicId)?.subtopic : undefined
  const left = Math.max(0, Math.ceil((endsAt(exam, sheet, now) - now) / 1000))
  const missing = items.length - Object.keys(answers).length
  return (
    <>
      <p className="ask" role="timer">
        נשארו {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </p>
      <GravityNote exam={exam} short />
      <div className="numbers" role="group" aria-label="מעבר בין השאלות">
        {items.map((_, i) => (
          <button key={i} className="button" aria-pressed={i === at} data-answered={answers[i] !== undefined || undefined} onClick={() => open(i)}>
            {numberOf(items, i)}
          </button>
        ))}
      </div>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      {question ? (
        <article className="question" key={at}>
          <PartContext items={items} at={at} />
          <p className="ask">{question.text}</p>
          {question.image && <TaskImage id={question.image} />}
          {question.math && (
            <p className="math given" dir="ltr">
              {question.math.map((math) => (
                <Formula key={math} math={math} />
              ))}
            </p>
          )}
          {question.scene && <SceneView scene={question.scene} revealed={false} skins={skins} stopped="במבחן הציור לא מגלה את הסוף." />}
          {question.choices ? (
            <div className="choices" role="group" aria-label="התשובות לבחירה">
              {question.choices.map((c) => (
                <button key={c.value} className="button" aria-pressed={answers[at] === c.value} onClick={() => set(answers[at] === c.value ? null : c.value)}>
                  <bdi>{c.label}</bdi> {question.unit}
                </button>
              ))}
            </div>
          ) : (
            <div className="answer">
              <label htmlFor="exam-answer" className="sr">
                התשובה שלך
              </label>
              <NumberField
                done="סיום"
                id="exam-answer"
                value={raw[at] ?? ''}
                onChange={(value) => {
                  setRaw({ ...raw, [at]: value })
                  set(parseAnswer(value))
                }}
              />
              <span>{question.unit}</span>
            </div>
          )}
          <div className="actions">
            {!exam.noHints && question.hint && (
              <button className="button small" aria-expanded={hint} onClick={() => setHint(!hint)}>
                רמז
              </button>
            )}
            {!exam.noFormulas && subtopic && (
              <button className="button small" aria-expanded={formulas} onClick={() => setFormulas(!formulas)}>
                נוסחה
              </button>
            )}
          </div>
          {hint && <p className="feedback hint">רמז: {said(question.hint)}</p>}
          {formulas && subtopic && <Formulas subtopic={subtopic} />}
        </article>
      ) : (
        <p>השאלה הזאת כבר לא קיימת באתר, והיא נחשבת לכם כנכונה.</p>
      )}
      <div className="actions">
        {at > 0 && (
          <button className="button" onClick={() => open(at - 1)}>
            לשאלה הקודמת
          </button>
        )}
        {at + 1 < items.length && (
          <button className="button primary" onClick={() => open(at + 1)}>
            לשאלה הבאה
          </button>
        )}
      </div>
      <Confirm
        label="להגיש את המבחן"
        className={at + 1 < items.length ? 'button' : 'button primary'}
        title="להגיש את המבחן?"
        action="כן, להגיש"
        onConfirm={() => submitExam(classId, exam.id, uid, answers)}
      >
        <p>{missing > 0 ? `יש ${countQuestions(missing)} בלי תשובה. ` : ''}אחרי ההגשה אי אפשר לשנות.</p>
      </Confirm>
    </>
  )
}

function Done({ exam, sheet, items, now }: { exam: Exam; sheet: Sheet; items: Item[]; now: number }) {
  const open = answersOpen(exam, now)
  return (
    <section>
      <p className="ask">
        סיימתם את המבחן. הציון שלכם: <span className="grade">{examGrade(items, sheet)}</span>
      </p>
      {!open && <p className="muted">התשובות הנכונות יוצגו אחרי שהמבחן יינעל לכולם, ב־{showDue(exam.due!.toDate())}.</p>}
      <ol className="list">
        {items.map((item, i) => {
          const question = questionOf(item)
          const value = sheet.answers[i]
          return (
            <li key={i} className="row">
              <span>
                {numberOf(items, i)}. {question?.text ?? 'שאלה שהוסרה'}
                <small>{value === undefined ? 'בלי תשובה' : `עניתם: ${givenLabel(item, value, sheet.startedAt?.toMillis() ?? 0)}`}</small>
                {open && question && <small>התשובה: {labelOf(question, question.answer)}</small>}
                {open && question && <HelpButton question={itemHelp('exam', exam.id, i)} />}
              </span>
              {open && <small>{isExamRight(items, sheet, i) ? '✓ נכון' : '✗ לא נכון'}</small>}
            </li>
          )
        })}
      </ol>
      <div className="actions">
        <a className="button primary" href="#/tasks/exams">
          לכל המבחנים
        </a>
      </div>
    </section>
  )
}
