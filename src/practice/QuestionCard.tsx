import { useSessionState } from '../account/session'
import { useState, type FormEvent, type ReactNode } from 'react'
import { SceneView } from '../engine/SceneView'
import type { Skins } from '../engine/vehicles'
import { formatPoints, winPoints } from '../game/rules'
import { Keypad } from '../play/Keypad'
import { InquiryForm } from '../messages/InquiryForm'
import { checkAnswer, formatNumber, parseAnswer } from '../questions/engine'
import { Formula } from '../questions/Formula'
import type { Question, Subtopic } from '../questions/types'
import { Formulas } from './LessonPage'
import { isHalf, TRIES, type Attempt } from './round'

export interface Finish {
  /** null כשפתחו את הפתרון בלי לענות */
  value: number | null
  correct: boolean
  half: boolean
}

/** שאלה אחת, מההצגה ועד הפתרון. לא שומרת כלום בעצמה, ולכן מתאימה גם למי שעוד לא נכנס. */
export function QuestionCard(props: {
  question: Question
  subtopic: Subtopic
  skins: Skins
  attempt: Attempt
  onAttempt: (attempt: Attempt) => void
  /** נקרא פעם אחת, כשהשאלה הוכרעה: ניצחון, שתי טעויות או פתיחת הפתרון */
  onFinish: (finish: Finish) => void
  /** מוצג מיד אחרי התוצאה: הנקודות והכפתור הבא */
  after: ReactNode
  /** בסיפור: אחרי הטעות השנייה השאלה נגמרת, והפתרון מוצג */
  endOnLoss?: boolean
  /** בסיפור: מה קורה כשהתשובה קטנה מדי או גדולה מדי */
  miss?: { low: string; high: string }
  /** בלי נקודות ובלי דיווח, כשאין חשבון */
  guest?: boolean
}) {
  const { question, subtopic, skins, attempt, onAttempt, onFinish, after, guest, endOnLoss, miss } = props
  const session = useSessionState()
  // מנהלים לא שולחים פניות למנהלים
  const canReport = !guest && !(session.status === 'in' && session.role)
  const [raw, setRaw] = useState('')
  const [phase, setPhase] = useState<'asking' | 'solved' | 'shown'>('asking')
  const [feedback, setFeedback] = useState<string | null>(null)
  /** המקלדת נפתחת כשנוגעים בשדה התשובה */
  const [typing, setTyping] = useState(false)
  const [formula, setFormula] = useState(false)
  const [reporting, setReporting] = useState(false)
  const done = phase !== 'asking'
  const lost = attempt.wrong.length >= TRIES
  const full = formatPoints(winPoints(question.difficulty, false))
  const half = formatPoints(winPoints(question.difficulty, true))

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = parseAnswer(raw)
    if (value === null) return setFeedback('כתבו מספר בלבד, למשל 12 או 2.5.')
    const verdict = checkAnswer(question, value)
    if (verdict.correct) {
      if (!lost) onFinish({ value, correct: true, half: isHalf(attempt) })
      setPhase('solved')
      setFeedback(null)
      return
    }
    const explain = verdict.explain ?? (endOnLoss && attempt.wrong.length > 0 ? 'לא מדויק.' : 'לא מדויק. בדקו את החישוב, או פתחו רמז.')
    setFeedback(miss ? `${value < question.answer ? miss.low : miss.high} ${explain}` : explain)
    // לחיצה כפולה על אותה טעות לא מבזבזת ניסיון
    if (lost || attempt.wrong.includes(value)) return
    const wrong = [...attempt.wrong, value]
    onAttempt({ ...attempt, wrong })
    if (wrong.length < TRIES) return
    onFinish({ value, correct: false, half: false })
    if (endOnLoss) setPhase('shown')
  }

  function show() {
    if (!lost) onFinish({ value: null, correct: false, half: false })
    setFeedback(null)
    setPhase('shown')
  }

  let worth = `ניסיון ראשון: ${full} נקודות. ניסיון שני או רמז: ${half}.`
  if (isHalf(attempt)) worth = `תשובה נכונה עכשיו שווה ${half} נקודות.`
  if (lost) worth = 'נגמרו הניסיונות לנקודות. אפשר להמשיך לנסות, או לראות את הפתרון.'

  return (
    <article className="question">
      <p className="ask">{question.text}</p>
      {!done && (
        <form onSubmit={submit}>
          <label htmlFor="answer">התשובה שלך</label>
          <div className="answer">
            <input
              id="answer"
              dir="ltr"
              // המקלדת של הטלפון לא נפתחת, כי יש מקלדת של האתר מתחת
              inputMode="none"
              autoComplete="off"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              onFocus={() => setTyping(true)}
              onClick={() => setTyping(true)}
            />
            <span>{question.unit}</span>
            {!typing && <button className="button primary">בדיקה</button>}
          </div>
          {typing && <Keypad value={raw} onChange={setRaw} />}
        </form>
      )}
      <div aria-live="polite">
        {feedback && <p className="feedback wrong">{feedback}</p>}
        {phase === 'solved' && (
          <p className="feedback right">
            נכון! התשובה היא {formatNumber(question.answer)} {question.unit}.
          </p>
        )}
        {attempt.hint && !done && <p className="feedback hint">רמז: {question.hint}</p>}
        {!done && !guest && <p className="muted">{worth}</p>}
      </div>

      {done ? (
        after
      ) : (
        <div className="actions">
          {!attempt.hint && (
            <button className="button small" onClick={() => onAttempt({ ...attempt, hint: true })}>
              רמז
            </button>
          )}
          <button className="button small" onClick={() => setFormula(!formula)} aria-expanded={formula}>
            נוסחה
          </button>
          {/* הפתרון מסיים את השאלה, ולכן הוא מוצע רק אחרי רמז או טעות */}
          {isHalf(attempt) && (
            <button className="button small" onClick={show}>
              פתרון מלא
            </button>
          )}
        </div>
      )}
      {formula && !done && <Formulas subtopic={subtopic} />}

      {done && <Solution question={question} />}
      {question.scene && <SceneView scene={question.scene} revealed={done} skins={skins} />}
      {canReport && (
        <button className="button quiet small" onClick={() => setReporting(!reporting)} aria-expanded={reporting}>
          יש טעות בשאלה?
        </button>
      )}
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

function Solution({ question }: { question: Question }) {
  return (
    <section className="solution">
      <h2>הפתרון, שלב אחר שלב</h2>
      <ol className="steps">
        {question.solution.map((step, i) => (
          <li key={i}>
            <span>{step.text}</span>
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
