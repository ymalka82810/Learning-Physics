import { useEffect, useRef, useState, type FormEvent, type ReactNode, useMemo } from 'react'
import { Warning } from '../shared/Confirm'
import { SceneView } from '../engine/SceneView'
import { consequence } from '../engine/tried'
import type { Skins } from '../engine/vehicles'
import { useFilm } from '../engine/film/useFilm'
import { NumberField } from '../play/NumberField'
import { CalcButton } from '../calculator/CalcButton'
import type { HelpQuestion } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { InquiryForm } from '../messages/InquiryForm'
import { checkAnswer, parseAnswer, roundAnswer, showAnswer } from '../questions/engine'
import { signNote } from '../questions/sign'
import { Formula, TextWithUnits } from '../questions/Formula'
import { unitText } from '../questions/unitText'
import { MenuIcon, QuestionMenu } from './QuestionMenu'
import { said } from '../shared/notation'
import { Letters } from '../questions/Letters'
import { shownSteps } from '../questions/shownSteps'
import type { Question, Subtopic } from '../questions/types'
import { unitSlip } from '../game/feats'
import { Formulas } from './LessonPage'
import { useInExercise } from '../study/activity'
import { TaskImage } from '../tasks/TaskImage'
import '../tasks/tasks.css'
import './question.css'
import { Ask, Words } from './Words'
import { isHalf, TRIES, type Attempt } from './round'

export interface Stakes {
  hint: string[]
  solution: string[]
}

/** what: ״השאלה״ או ״הסעיף״. again: איך אפשר לקבל נקודות בהמשך */
export const pointsStakes = (what: string, again?: string): Stakes => ({
  hint: [`אם תפתחו את הרמז, תשובה נכונה תיתן רק חצי מהנקודות על ${what}.`],
  solution: [`אם תפתחו את הפתרון, לא תרוויחו את הנקודות על ${what}.`, ...(again ? [again] : [])],
})

export interface Finish {
  /** null כשפתחו את הפתרון בלי לענות */
  value: number | null
  correct: boolean
  half: boolean
  /** תיקנו טעות ביחידות */
  units?: boolean
  /** פתחו את הפתרון במקום לענות */
  shown?: boolean
}

/** שאלה אחת, מההצגה ועד הפתרון. לא שומרת כלום בעצמה, ולכן מתאימה גם למי שעוד לא נכנס. */
export function QuestionCard(props: {
  question: Question
  /** חסר בשאלה שמורה הקליד: אין לה דף נוסחאות, ועל טעות בה פונים למורה ולא לאתר */
  subtopic?: Subtopic
  /** מטלה שהמורה כיבה בה את הנוסחאות */
  noFormulas?: boolean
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
  /** מה שכתוב מעל השאלה, כשהיא סעיף בתוך סיפור */
  context?: string
  /** משפט מתחת לתשובה, כל עוד השאלה פתוחה */
  note?: string
  /** בשאלה עם סעיפים: האם מותר לראות את כל הציור לפני שהסעיף נגמר ואחריו. בלעדיו, אחרי שעונים */
  sceneOpen?: { asking: boolean; done: boolean }
  /** בלי נקודות ובלי דיווח, כשאין חשבון */
  guest?: boolean
  /** מה נשלח בקישור עזרה על השאלה הזאת. בלעדיו אין כפתור */
  help?: HelpQuestion
  /** יש נקודות שאפשר להפסיד: מה יקרה אם פותחים רמז או פתרון. לפני הפתיחה מוצגת אזהרה */
  stakes?: Stakes
  /** הפתרון פתוח לכולם מההתחלה, בלי רמז או טעות לפניו */
  openSolution?: boolean
}) {
  const { question, subtopic, noFormulas, skins, attempt, onAttempt, onFinish, after, note, guest, endOnLoss, miss, context, sceneOpen, stakes, help, openSolution } = props
  useInExercise()
  const canReport = !guest && subtopic !== undefined
  const [raw, setRaw] = useState('')
  const [phase, setPhase] = useState<'asking' | 'solved' | 'shown'>('asking')
  const [feedback, setFeedback] = useState<string | null>(null)
  /** התשובה הנכונה שהוקלדה, כדי להסביר סטייה מהתוצאה המדויקת */
  const [given, setGiven] = useState<number | null>(null)
  const [formula, setFormula] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [asking, setAsking] = useState<'hint' | 'solution' | null>(null)
  const done = phase !== 'asking'
  const film = useFilm(skins)
  /** התשובה השגויה האחרונה, מוצגת בציור */
  const [missed, setMissed] = useState<number | null>(null)
  const tried = useMemo(() => (missed === null || done ? null : consequence(question, missed)), [question, missed, done])
  const lost = attempt.wrong.length >= TRIES

  // רמז או נוסחה שנפתחו נגללים למקום שרואים
  const reply = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!done && attempt.hint) reply.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [attempt.hint])
  useEffect(() => {
    if (formula) sheet.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [formula])

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = parseAnswer(raw)
    if (value === null) return setFeedback('כתבו מספר בלבד, למשל 12 או 2.5.')
    check(value)
  }

  function check(value: number) {
    const verdict = checkAnswer(question, value)
    // רק הסימן שונה והשאלה לא קבעה כיוון: מסבירים, ולא סופרים ניסיון
    const sign = !verdict.correct && !question.choices && signNote({ ask: question.text, context: `${context ?? ''}\n${question.text}`, unit: question.unit }, value, question.answer)
    if (sign) return setFeedback(`${said(sign)} תקנו ובדקו שוב.`)
    // כל תשובה, נכונה או לא, מוצגת כסרטון על כל המסך
    film.show(question, value, verdict.correct, !(sceneOpen?.done ?? true))
    if (verdict.correct) {
      if (!lost) onFinish({ value, correct: true, half: isHalf(attempt), units: !question.choices && attempt.wrong.some((w) => unitSlip(w, question.answer)) })
      if (!question.choices) setGiven(value)
      setPhase('solved')
      setFeedback(null)
      return
    }
    setMissed(value)
    const explain = (verdict.explain && said(verdict.explain)) ?? (endOnLoss && attempt.wrong.length > 0 ? 'לא מדויק.' : `לא מדויק. בדקו את החישוב${question.hint ? ', או פתחו רמז' : ''}.`)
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
    if (!lost) onFinish({ value: null, correct: false, half: false, shown: true })
    setFeedback(null)
    setPhase('shown')
  }

  const openHint = () => onAttempt({ ...attempt, hint: true })

  return (
    <article className="question">
      <Ask question={question} />
      {question.image && <TaskImage id={question.image} />}
      {question.math && (
        <p className="math given" dir="ltr">
          {question.math.map((math) => (
            <Formula key={math} math={math} />
          ))}
        </p>
      )}
      {!done && (
        <QuestionMenu>
          {!attempt.hint && question.hint && (
            <button type="button" className="button small" onClick={() => (stakes && !isHalf(attempt) ? setAsking('hint') : openHint())}>
              <MenuIcon name="hint" />
              רמז
            </button>
          )}
          {/* הפתרון מסיים את השאלה, ולכן הוא מוצע רק אחרי רמז או טעות */}
          {(openSolution || isHalf(attempt)) && (
            <button type="button" className="button small" onClick={() => (stakes && !lost ? setAsking('solution') : show())}>
              <MenuIcon name="solution" />
              פתרון מלא
            </button>
          )}
          {subtopic && !noFormulas && (
            <button type="button" className="button small" onClick={() => setFormula(!formula)} aria-expanded={formula}>
              <MenuIcon name="formula" />
              נוסחה
            </button>
          )}
          {help && <HelpButton question={help} menu />}
        </QuestionMenu>
      )}
      {question.scene && (
        <div ref={film.figure}>
          <SceneView
            scene={tried?.scene ?? question.scene}
            revealed={sceneOpen ? sceneOpen[done ? 'done' : 'asking'] : done}
            skins={skins}
          />
        </div>
      )}
      {film.screen}
      {tried && <p className="feedback hint" role="status">{tried.text}</p>}
      {!done && (
        // שורת התשובה צמודה לתחתית המסך, כדי שהשאלה והנתונים יישארו מולה
        <div className="ansbar">
          {/* ליד שדה התשובה, כדי שלא יהיה צריך לגלול מהשאלה כדי לקרוא */}
          <div aria-live="polite">{feedback && <p className="feedback wrong">{feedback}</p>}</div>
          {question.choices ? (
            <div className="choices" role="group" aria-label="התשובות לבחירה">
              {question.choices.map((c) => (
                <button key={c.value} className="button" disabled={attempt.wrong.includes(c.value)} onClick={() => check(c.value)}>
                  <bdi>{c.label}</bdi> {question.unit}
                </button>
              ))}
              <CalcButton />
            </div>
          ) : (
          <form onSubmit={submit}>
            <label htmlFor="answer" className="sr">
              התשובה שלך
            </label>
            <div className="answer">
              <NumberField id="answer" value={raw} onChange={setRaw} />
              <span>
                <TextWithUnits text={unitText(question.unit)} />
              </span>
              <CalcButton onCopy={setRaw} />
              {/* כשהמקלדת סגורה, למשל אחרי העתקה מהמחשבון, אין ממנה כפתור בדיקה */}
              {raw !== '' && (
                <button type="submit" className="button primary answer-check">
                  בדיקה
                </button>
              )}
            </div>
          </form>
          )}
        </div>
      )}
      <div aria-live="polite" className="reply" ref={reply}>
        {done && feedback && <p className="feedback wrong">{feedback}</p>}
        {phase === 'solved' && (
          <p className="feedback right">
            נכון! התשובה היא {question.choices?.find((c) => c.value === question.answer)?.label.replace(/\.$/, '') ?? showAnswer(question.answer)} {question.unit}.
          </p>
        )}
        {phase === 'solved' && given !== null && Math.abs(given - roundAnswer(question.answer)) > 1e-9 && (
          <p className="feedback hint">{deviation(question, given)}</p>
        )}
        {attempt.hint && !done && <p className="feedback hint">רמז: <Words question={question} text={question.hint} /></p>}
        {!done && note && <p className="muted">{note}</p>}
      </div>

      {asking && stakes && !done && (
        <Warning
          title={asking === 'hint' ? 'לפתוח רמז?' : 'לראות את הפתרון?'}
          action={asking === 'hint' ? 'לפתוח רמז' : 'לראות את הפתרון'}
          onConfirm={async () => (asking === 'hint' ? openHint() : show())}
          onClose={() => setAsking(null)}
        >
          {stakes[asking].map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Warning>
      )}
      {done && after}
      {formula && subtopic && !done && (
        <div className="reply" ref={sheet}>
          <Formulas subtopic={subtopic} />
        </div>
      )}
      {done && <Solution question={question} />}
      {done && help && <HelpButton question={help} />}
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

/** למה התקבלה תשובה שלא זהה לתוצאה */
function deviation(question: Question, given: number) {
  const exact = showAnswer(question.answer)
  const other = question.otherG.find((o) => Math.abs(o.value - given) <= 0.005 && Math.abs(o.value - question.answer) > 0.005)
  const why = other ? `זו התוצאה עם g = ${other.g}, וההפרש בינה לבין הערך שבחרתם קטן מאוד.` : 'ההפרש בדרך כלל נובע מעיגול באמצע החישוב. כדאי לעגל רק בסוף.'
  return `כתבתם ${given}, והתוצאה המדויקת יותר היא ${exact}. הסטייה קטנה מ־1%, ולכן התשובה התקבלה. ${why}`
}

export function Solution({ question }: { question: Question }) {
  const { steps, letters } = shownSteps(question.solution)
  return (
    <section className="solution">
      <h2>הפתרון, שלב אחר שלב</h2>
      {Math.abs(question.answer - Number(question.answer.toFixed(2))) > 1e-9 && (
        <p className="muted">תוצאות עם הרבה ספרות אחרי הנקודה מעוגלות לשתי ספרות, ולכן ייתכן הפרש קטן בין השלבים.</p>
      )}
      <Letters letters={letters} />
      <ol className="steps">
        {steps.map((step, i) => (
          <li key={i}>
            <span>
              <Words question={question} text={step.text} />
            </span>
            {[step.math, ...(step.then ?? [])].map(
              (math, at) =>
                math && (
                  <p key={at} className="math" dir="ltr">
                    <Formula math={math} />
                  </p>
                ),
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
