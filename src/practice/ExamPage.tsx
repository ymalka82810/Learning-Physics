import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../account/session'
import { SceneView } from '../engine/SceneView'
import type { Skins } from '../engine/vehicles'
import { withFeat } from '../game/feats'
import { activeSkins } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { NumberField } from '../play/NumberField'
import { CalcButton } from '../calculator/CalcButton'
import { G, withG } from '../physics/dynamics'
import { Picker } from '../play/Picker'
import { checkAnswer, showAnswer } from '../questions/engine'
import type { Question } from '../questions/types'
import { FilmButton, questionFilm } from '../tasks/AnswerFilm'
import { siteHelp } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { said } from '../shared/notation'
import { newSeed } from '../questions/random'
import type { SubtopicProgress } from '../shared/types'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import { PageHead } from '../shared/PageHead'
import { useInExercise } from '../study/activity'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { byTopic, clock, COUNTS, drawExam, examQuestion, examTopics, grade, loadExam, MINUTES, storeExam, timeLeftMs, type Exam, signOf } from './exam'
import { addResult } from './mastery'
import './practice.css'
import { Framed } from '../shared/Framed'
import { Solution } from './QuestionCard'
import { Ask } from './Words'
import { saveAnswer } from './save'
import { FoldArrow } from '../shared/FoldArrow'

/** הכנה למבחן: בוחרים נושאים, פותרים מול השעון בלי שום עזרה, ובסוף רואים מה לחזק */
export function ExamPage() {
  const { user } = useSession()
  const [exam, setExam] = useState<Exam | null>(() => loadExam(user.uid))
  const [saveError, setSaveError] = useState<string | null>(null)
  // אותו מבחן פתוח בשתי לשוניות: מה שנענה או הוגש באחת מופיע גם בשנייה
  useEffect(() => {
    const sync = () => setExam(loadExam(user.uid))
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [user.uid])
  function keep(next: Exam | null) {
    storeExam(user.uid, next)
    setExam(next)
  }
  return (
    <>
      <PageHead to="practice" place="תרגול" title="הכנה למבחן" />
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      {!exam ? (
        <Setup onStart={keep} />
      ) : exam.submittedAt === undefined ? (
        <Running key={exam.id} exam={exam} onChange={keep} onError={setSaveError} />
      ) : (
        <Results exam={exam} onAgain={() => keep(null)} />
      )}
    </>
  )
}

function Setup({ onStart }: { onStart: (exam: Exam) => void }) {
  const plan = useStudyPlan()
  const [chosen, setChosen] = useState<string[]>([])
  const [count, setCount] = useState('8')
  const [minutes, setMinutes] = useState('20')
  if (plan === undefined) return <Loading />
  const chapters = examTopics((id) => isStudied(plan, id, dayOf()))
  const set = (ids: string[], on: boolean) => setChosen((old) => [...old.filter((id) => !ids.includes(id)), ...(on ? ids : [])])
  if (chapters.length === 0) return <p>עוד לא נפתחו נושאים בכיתה.</p>
  return (
    <>
      <Framed>
        <h2>על אילו נושאים?</h2>
        {chapters.map((chapter) => {
          const ids = chapter.subtopics.map((s) => s.id)
          const all = ids.every((id) => chosen.includes(id))
          return (
            <section key={chapter.id} className="card exam-topics" role="group" aria-label={chapter.title}>
              <h3>{chapter.title}</h3>
              <div className="exam-chips">
                <button type="button" className="button small" aria-pressed={all} onClick={() => set(ids, !all)}>
                  כל הפרק
                </button>
                {chapter.subtopics.map((s) => {
                  const on = chosen.includes(s.id)
                  return (
                    <button key={s.id} type="button" className="button small" aria-pressed={on} onClick={() => set([s.id], !on)}>
                      {s.title}
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </Framed>
      <Picker label="כמה שאלות" value={count} options={COUNTS.map((n) => ({ value: String(n), name: String(n) }))} onChange={setCount} />
      <Picker label="כמה זמן" value={minutes} options={MINUTES.map((n) => ({ value: String(n), name: `${n} דקות` }))} onChange={setMinutes} />
      <div className="actions">
        <button
          className="button primary big"
          disabled={chosen.length === 0}
          onClick={() => {
            const questions = drawExam(chosen, Number(count), newSeed())
            onStart({
              id: `${Date.now().toString(36)}-${newSeed().toString(36)}`,
              startedAt: Date.now(),
              minutes: Number(minutes),
              g: G,
              questions,
              answers: questions.map(() => ''),
            })
            window.scrollTo(0, 0)
          }}
        >
          להתחיל
        </button>
        {chosen.length === 0 && <span className="muted">בוחרים לפחות נושא אחד.</span>}
      </div>
    </>
  )
}

function Running({ exam, onChange, onError }: { exam: Exam; onChange: (exam: Exam | null) => void; onError: (error: string) => void }) {
  const { user, profile } = useSession()
  const skins = useMemo(() => activeSkins(profile), [profile])
  const [at, setAt] = useState(0)
  const [now, setNow] = useState(Date.now)
  useInExercise()
  useLeaveWarning({
    title: 'לצאת באמצע המבחן?',
    text: ['השעון ממשיך לרוץ גם אחרי שיוצאים.', 'התשובות נשמרות במכשיר הזה. אם הזמן ייגמר בלי שחזרתם, המבחן יוגש עם מה שיש בו.'],
  })
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 500)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const left = timeLeftMs(exam, now)
  const total = exam.questions.length
  const answered = exam.answers.filter((a) => a.trim() !== '').length
  const question = useMemo(() => examQuestion(exam.questions[at]!, exam.g), [exam.questions, at])

  const submitted = useRef(false)
  /** מסמן שהוגש, ושומר את כל התשובות בסטטיסטיקה */
  function submit() {
    if (submitted.current) return
    submitted.current = true
    const saved = loadExam(user.uid)
    // כבר הוגש בלשונית אחרת, והתשובות נשמרו משם
    if (saved?.id === exam.id && saved.submittedAt !== undefined) return onChange(saved)
    onChange({ ...exam, submittedAt: Date.now() })
    const progress: Record<string, SubtopicProgress> = { ...profile.progress }
    const graded = grade(exam)
    // נשמר פעם אחת לכל המבחן, עם התשובה הראשונה
    let feats = withFeat(profile.progress, { outcomes: graded.map(({ correct }) => ({ won: correct, points: Number(correct) })) })
    for (const { drawn, question, value, correct } of graded) {
      const next = addResult(progress[drawn.subtopicId], { correct, difficulty: question.difficulty, half: false, exam: true })
      progress[drawn.subtopicId] = next
      saveAnswer({ uid: user.uid, progress: next, subtopicId: drawn.subtopicId, question, value, correct, hintUsed: false, exam: exam.id, feats }).catch((e) =>
        onError(`חלק מתוצאות המבחן לא נשמרו. ${errorText(e) ?? ''}`),
      )
      feats = null
    }
    window.scrollTo(0, 0)
  }

  // כשהזמן נגמר המבחן מוגש מעצמו, גם אם חוזרים אליו רק אחר כך
  useEffect(() => {
    if (left === 0) submit()
  }, [left === 0])

  const go = (index: number) => {
    setAt(index)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <div className="exam-bar">
        <strong role="timer" data-low={left < 60_000}>
          {clock(left)}
        </strong>
        <span>
          ענו על {answered} מתוך {total}
        </span>
      </div>
      <div className="exam-numbers" role="group" aria-label="השאלות">
        {exam.questions.map((_, i) => (
          <button key={i} className="button small" aria-current={i === at ? 'step' : undefined} data-answered={exam.answers[i]!.trim() !== ''} onClick={() => go(i)}>
            {i + 1}
          </button>
        ))}
      </div>
      {question && (
        <article key={at}>
          <Ask question={question} />
          {question.scene && <SceneView scene={question.scene} revealed={false} skins={skins} />}
          <div className="answer">
            <label htmlFor="exam-answer" className="sr">
              התשובה לשאלה {at + 1}
            </label>
            <NumberField
              done="סגירה"
              id="exam-answer"
              value={exam.answers[at] ?? ''}
              onChange={(value) => onChange({ ...exam, answers: exam.answers.map((a, i) => (i === at ? value : a)) })}
            />
            <span>{question.unit}</span>
            <CalcButton onCopy={(value) => onChange({ ...exam, answers: exam.answers.map((a, i) => (i === at ? value : a)) })} />
          </div>
        </article>
      )}
      <div className="actions">
        {at > 0 && (
          <button className="button" onClick={() => go(at - 1)}>
            הקודמת
          </button>
        )}
        {at + 1 < total && (
          <button className="button primary" onClick={() => go(at + 1)}>
            הבאה
          </button>
        )}
        <Confirm
          label="להגיש את המבחן"
          className={at + 1 < total ? 'button' : 'button primary'}
          title="להגיש את המבחן?"
          action="להגיש"
          onConfirm={async () => submit()}
        >
          <p>{answered < total ? `נשארו ${total - answered} שאלות בלי תשובה.` : 'עניתם על כל השאלות.'} אחרי ההגשה אי אפשר לשנות.</p>
        </Confirm>
        <Confirm label="לבטל" className="button delete" title="לבטל את המבחן?" action="לבטל את המבחן" onConfirm={async () => onChange(null)}>
          <p>התשובות יימחקו ולא יישמרו.</p>
        </Confirm>
      </div>
    </>
  )
}

function Results({ exam, onAgain }: { exam: Exam; onAgain: () => void }) {
  const { profile } = useSession()
  const skins = useMemo(() => activeSkins(profile), [profile])
  const results = useMemo(() => grade(exam), [exam])
  const [opened, setOpened] = useState<number | null>(null)
  const right = results.filter((r) => r.correct).length
  const topics = byTopic(results.map((r) => ({ subtopicId: r.drawn.subtopicId, correct: r.correct })))
  const weak = topics.filter((t) => t.right < t.total)
  const used = Math.min(exam.submittedAt! - exam.startedAt, exam.minutes * 60_000)
  return (
    <>
      <p className="ask">
        עניתם נכון על {right} מתוך {results.length} שאלות, בזמן של {clock(used)} דקות.
      </p>
      <h2>מה לחזק</h2>
      {weak.length === 0 ? (
        <p>הכול נכון. אפשר לנסות מבחן עם יותר נושאים או פחות זמן.</p>
      ) : (
        <ul className="list">
          {weak.map((t) => (
            <li key={t.subtopicId}>
              <a className="row" href={`#/practice/${t.subtopicId}/learn`}>
                <strong>{t.title}</strong>
                <small>
                  {t.right} מתוך {t.total} נכונות, לתרגול
                </small>
              </a>
            </li>
          ))}
        </ul>
      )}
      <h2>השאלות והפתרונות</h2>
      <ul className="list">
        {results.map((r, i) => (
          <li key={i}>
            <Answered index={i} result={r} g={exam.g} skins={skins} open={opened === i} onToggle={() => setOpened(opened === i ? null : i)} />
          </li>
        ))}
      </ul>
      <div className="actions">
        <button className="button primary" onClick={onAgain}>
          מבחן חדש
        </button>
        <a className="button quiet" href="#/me/improvement">
          השיפור שלי
        </a>
      </div>
    </>
  )
}

function explain(question: Question, value: number) {
  const verdict = checkAnswer(question, value)
  return (!verdict.correct && verdict.explain && said(verdict.explain)) || 'השוו את הדרך שלכם לפתרון, שלב אחר שלב.'
}

/** g: של המבחן, גם אם מאז שינו אותו בהגדרות */
function Answered({ index, result, g, skins, open, onToggle }: { index: number; result: ReturnType<typeof grade>[number]; g?: number; skins: Skins; open: boolean; onToggle: () => void }) {
  const { question, value, correct } = result
  return (
    <>
      <button className="row plain-row" aria-expanded={open} onClick={onToggle}>
        <span>
          <strong>שאלה {index + 1}</strong>
          <small>{value === null ? 'לא עניתם' : `עניתם ${showAnswer(value)} ${question.unit}`}</small>
        </span>
        <small>{correct ? '✓ נכון' : '✗ לא נכון'}</small>
        <FoldArrow open={open} />
      </button>
      {open && (
        <div className="mistake">
          <Ask question={question} />
          {question.scene && <SceneView scene={question.scene} revealed skins={skins} />}
          <p className="feedback right">
            התשובה: {showAnswer(question.answer)} {question.unit}
          </p>
          {correct && value !== null && signOf(question, value) && <p className="feedback hint">{said(signOf(question, value)!)}</p>}
          {!correct && value !== null && <p className="feedback hint">{withG(g, () => explain(question, value))}</p>}
          {value !== null && <FilmButton make={() => questionFilm(question, value, correct, g)} title={`עניתם: ${showAnswer(value)} ${question.unit}`} correct={correct} />}
          <Solution question={question} />
          <HelpButton question={withG(g, () => siteHelp('single', result.drawn.subtopicId, question))} />
        </div>
      )}
    </>
  )
}
