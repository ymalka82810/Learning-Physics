import { useMemo, useRef, useState, type FormEvent } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { SceneView } from '../engine/SceneView'
import { activeSkins, formatPoints, gameState, rewardBetween, type Reward } from '../game/rules'
import { InquiryForm } from '../messages/InquiryForm'
import { checkAnswer, formatNumber, nextQuestion, parseAnswer } from '../questions/engine'
import { Formula } from '../questions/Formula'
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty, type Question, type Subtopic } from '../questions/types'
import { errorText } from '../shared/errors'
import { addResult } from './mastery'
import { Formulas, Lesson } from './LessonPage'
import { saveAnswer } from './save'

export function QuestionPage({ subtopicId, wanted }: { subtopicId: string; wanted?: string }) {
  const found = findSubtopic(subtopicId)
  const levels = found ? DIFFICULTIES.filter((d) => found.subtopic.templates.some((t) => t.difficulty === d)) : []
  const learning = wanted === 'learn'
  const difficulty = levels.find((d) => d === wanted) ?? levels[0]
  if (!found || !difficulty)
    return (
      <>
        <h1>{found?.subtopic.title ?? 'הנושא לא נמצא'}</h1>
        <p>
          {found && 'השאלות בנושא הזה עוד בהכנה. '}
          <a href="#/practice">חזרה לתרגול</a>
        </p>
      </>
    )
  return (
    <>
      <p className="crumb">
        <a href="#/practice">תרגול חופשי</a> / {found.topic.title}
      </p>
      <h1>{found.subtopic.title}</h1>
      <div className="levels" role="group" aria-label="הסבר או רמת קושי">
        <a className="button small" aria-current={learning ? 'true' : undefined} href={`#/practice/${subtopicId}/learn`}>
          הסבר
        </a>
        {levels.map((d) => (
          <a
            key={d}
            className="button small"
            aria-current={!learning && d === difficulty ? 'true' : undefined}
            href={`#/practice/${subtopicId}/${d}`}
          >
            {DIFFICULTY_NAMES[d]}
          </a>
        ))}
      </div>
      {learning ? (
        <Lesson subtopic={found.subtopic} />
      ) : (
        <Practice key={difficulty} subtopic={found.subtopic} difficulty={difficulty} />
      )}
    </>
  )
}

type Phase = 'asking' | 'solved' | 'shown'

function Practice({ subtopic, difficulty }: { subtopic: Subtopic; difficulty: Difficulty }) {
  const session = useSession()
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const [question, setQuestion] = useState(() => nextQuestion(subtopic, difficulty)!)
  const [raw, setRaw] = useState('')
  const [phase, setPhase] = useState<Phase>('asking')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [reward, setReward] = useState<Reward | null>(null)
  // רק הניסיון הראשון נשמר ונספר לשליטה
  const recorded = useRef(false)

  function record(value: number | null, correct: boolean) {
    if (recorded.current) return
    recorded.current = true
    setSaveError(null)
    const before = session.profile.progress
    const progress = addResult(before[subtopic.id], { correct, difficulty: question.difficulty, hintUsed: hint })
    if (correct) setReward(rewardBetween(gameState(before), gameState({ ...before, [subtopic.id]: progress })))
    saveAnswer({
      uid: session.user.uid,
      progress,
      subtopicId: subtopic.id,
      question,
      value,
      correct,
      hintUsed: hint,
    }).catch((e) => setSaveError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = parseAnswer(raw)
    if (value === null) return setFeedback('כתבו מספר בלבד, למשל 12 או 2.5.')
    const verdict = checkAnswer(question, value)
    record(value, verdict.correct)
    if (verdict.correct) {
      setPhase('solved')
      setFeedback(null)
    } else {
      setFeedback(verdict.explain ?? 'לא מדויק. בדקו את החישוב ונסו שוב, או פתחו רמז.')
    }
  }

  function next() {
    setQuestion(nextQuestion(subtopic, difficulty, question)!)
    setRaw('')
    setPhase('asking')
    setFeedback(null)
    setHint(false)
    setReporting(false)
    setReward(null)
    recorded.current = false
    window.scrollTo(0, 0)
  }

  const done = phase !== 'asking'
  return (
    <article className="question">
      <p className="ask">{question.text}</p>
      {question.scene && <SceneView scene={question.scene} revealed={done} skins={skins} />}

      {!done && (
        <form onSubmit={submit}>
          <label htmlFor="answer">התשובה שלך</label>
          <div className="answer">
            <input
              id="answer"
              dir="ltr"
              inputMode="decimal"
              autoComplete="off"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
            <span>{question.unit}</span>
            <button className="button primary">בדיקה</button>
          </div>
        </form>
      )}
      <div aria-live="polite">
        {feedback && <p className="feedback wrong">{feedback}</p>}
        {phase === 'solved' && (
          <p className="feedback right">
            נכון! התשובה היא {formatNumber(question.answer)} {question.unit}.
          </p>
        )}
        {phase === 'solved' &&
          (reward ? (
            <RewardNote reward={reward} />
          ) : (
            <p className="muted">נקודות מקבלים על תשובה נכונה בניסיון הראשון.</p>
          ))}
        {hint && !done && <p className="feedback hint">רמז: {question.hint}</p>}
        {saveError && <p className="feedback wrong">{saveError}</p>}
      </div>

      {done && <Solution question={question} />}
      <details>
        <summary className="button quiet">הנוסחה של הנושא</summary>
        <Formulas subtopic={subtopic} />
      </details>

      <div className="actions">
        {done ? (
          <button className="button primary" onClick={next}>
            שאלה חדשה
          </button>
        ) : (
          <>
            {!hint && (
              <button className="button" onClick={() => setHint(true)}>
                רמז
              </button>
            )}
            <button
              className="button"
              onClick={() => {
                record(null, false)
                setFeedback(null)
                setPhase('shown')
              }}
            >
              להראות פתרון
            </button>
          </>
        )}
        <button className="button quiet" onClick={() => setReporting(!reporting)} aria-expanded={reporting}>
          דיווח על השאלה
        </button>
      </div>
      {reporting && (
        <InquiryForm
          types={['mistake', 'physics', 'bug']}
          question={{
            templateId: question.templateId,
            seed: question.seed,
            numbers: question.numbers,
            text: question.text,
            expected: question.answer,
            given: parseAnswer(raw),
          }}
        />
      )}
    </article>
  )
}

function RewardNote({ reward }: { reward: Reward }) {
  return (
    <a className="notice" href="#/class">
      ניצחון! קיבלת {formatPoints(reward.points)} נקודות.
      {reward.level && ` עלית לרמה ${reward.level}.`}
      {reward.items.map((i) => ` קיבלת סקין חדש: ${i.name}.`)}
    </a>
  )
}

function Solution({ question }: { question: Question }) {
  return (
    <section className="solution">
      <h2>הפתרון, שלב אחר שלב</h2>
      <ol>
        {question.solution.map((step, i) => (
          <li key={i}>
            {step.text}
            {step.math && (
              <p className="math" dir="ltr">
                <Formula math={step.math} />
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
