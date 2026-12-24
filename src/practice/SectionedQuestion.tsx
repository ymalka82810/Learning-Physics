import { useMemo, useState, type ReactNode } from 'react'
import { findSubtopic } from '../../content/topics'
import type { Skins } from '../engine/vehicles'
import { Formula } from '../questions/Formula'
import { siteHelp } from '../help/help'
import { useLeaveWarning, type LeaveWarning } from '../shared/leaveGuard'
import type { Question } from '../questions/types'
import type { Mission } from '../story/mission'
import { findings, sceneIsOpen, sectionQuestion, sectionShare, sectionsIntro } from '../story/story'
import { QuestionCard, type Finish } from './QuestionCard'
import { isHalf, NEW_ATTEMPT, type Attempt, type Outcome } from './round'
import type { PartAnswer } from './save'

const LETTERS = 'אבגדהוזחטי'

/** איפה עוצרים באמצע שאלה: הסעיפים שנגמרו, והניסיון בסעיף הנוכחי */
export interface Place {
  /** points הוא הזיכוי על הסעיף: 1, חצי או 0 */
  sections: Outcome[]
  attempt: Attempt
}

export interface SectionsResult {
  /** הסעיף האחרון, כשאלה */
  question: Question
  value: number | null
  /** הסעיף האחרון נפתר */
  correct: boolean
  /** בסעיף האחרון פתחו את הפתרון במקום לענות */
  shown: boolean
  hintUsed: boolean
  /** החלק מהשאלה שנפתר, בין 0 ל־1, לפי משקלי הסעיפים */
  share: number
  /** כמה סעיפים נפתרו */
  solved: number
  /** כל הסעיפים לפי הסדר, לשמירה */
  parts: PartAnswer[]
}

/**
 * שאלה שלמה עם סעיפים, באותה מתכונת במפה ובתרגול: פתיח, ציור בכל סעיף, תוצאות קודמות שעוזרות בסעיף, ופתרון אחרי כל סעיף.
 * לכל סעיף שני ניסיונות. לא שומרת כלום בעצמה.
 */
export function SectionedQuestion(props: {
  mission: Mission
  /** במפה או בתרגול, לקישור העזרה */
  from: 'story' | 'practice'
  /** מאיפה באים המספרים. בלעדיו אלה המספרים הקבועים של המפה */
  seed?: number
  skins: Skins
  /** לחזור לאמצע השאלה, אחרי רענון */
  start?: Place
  onPlace: (place: Place) => void
  /** סעיף נגמר, והוא לא האחרון */
  onSection?: (index: number, finish: Finish) => void
  /** פתחו פתרון של סעיף שכבר נגמר בשתי טעויות */
  onReveal?: (index: number) => void
  /** במפה: אחרי הטעות השנייה הסעיף נגמר והפתרון מוצג. בתרגול ממשיכים לנסות, או פותחים את הפתרון */
  endOnLoss?: boolean
  /** נקרא פעם אחת, אחרי הסעיף האחרון */
  onFinish: (result: SectionsResult) => void
  /** המשפט על הנקודות בכל סעיף. now הוא החלק שכבר נפתר, ו־next מה שיהיה אחרי תשובה נכונה */
  note?: (points: { index: number; now: number; next: number; attempt: Attempt }) => string
  /** מה עולה לפתוח את הפתרון של הסעיף */
  solutionNote?: (index: number) => string | null
  /** מוצג אחרי סעיף שנגמר, מעל הכפתור לסעיף הבא */
  aside?: (index: number) => ReactNode
  /** משהו שעוברים לפני הסעיף שמספרו index, במקום להתחיל אותו מיד */
  step?: { index: number; render: (onward: () => void) => ReactNode }
  /** מוצג אחרי הסעיף האחרון, מעל הפתרון */
  after: ReactNode
  /** מה להגיד למי שיוצא באמצע. started: כבר נגמר לפחות סעיף אחד */
  leaving: (started: boolean) => LeaveWarning
}) {
  const { mission, from, seed, skins, onPlace, onSection, onReveal, onFinish, endOnLoss, note, solutionNote, aside, step, after, leaving } = props
  const { parts } = mission.sections!
  const { subtopic } = findSubtopic(mission.subtopicId)!
  // מקום שנשמר כשבשאלה היו יותר סעיפים כבר לא מתאים, ומתחילים אותה מההתחלה
  const start = props.start && props.start.sections.length < parts.length ? props.start : undefined
  const [sections, setSections] = useState<Outcome[]>(start?.sections ?? [])
  const [index, setIndex] = useState(() => Math.min(sections.length, parts.length - 1))
  const [attempt, setAttempt] = useState<Attempt>(start?.attempt ?? NEW_ATTEMPT)

  const [stepped, setStepped] = useState(false)
  const stepNow = step && !stepped && step.index === index && sections.length === index

  const question = useMemo(() => sectionQuestion(mission, index, seed), [mission, index, seed])
  const intro = useMemo(() => sectionsIntro(mission, seed), [mission, seed])
  const known = useMemo(() => findings(mission, question.numbers, index), [mission, question, index])
  const solved = sections.filter((s) => s.won).length
  const credits = sections.map((s) => s.points)

  // מזהירים רק כשיש מה להפסיד, ולא למי שרק פתח את השאלה
  const under = sections.length < parts.length && (sections.length > 0 || attempt.wrong.length > 0 || attempt.hint)
  useLeaveWarning(under ? leaving(sections.length > 0) : null)

  function finish(ended: Finish) {
    const { value, correct, half, shown = false } = ended
    const done = [...sections, { won: correct, points: correct ? (half ? 0.5 : 1) : 0, value, hint: attempt.hint }]
    setSections(done)
    if (done.length < parts.length) {
      onPlace({ sections: done, attempt: NEW_ATTEMPT })
      return onSection?.(index, ended)
    }
    onFinish({
      question,
      value,
      correct,
      shown,
      hintUsed: attempt.hint,
      share: sectionShare(mission, done.map((s) => s.points)),
      solved: done.filter((s) => s.won).length,
      parts: done.map((s, i) => ({
        value: s.value ?? null,
        expected: sectionQuestion(mission, i, seed).answer,
        correct: s.won,
        hint: s.hint ?? false,
      })),
    })
  }

  function onward() {
    setIndex(sections.length)
    setAttempt(NEW_ATTEMPT)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <p className="ask">{intro}</p>
      <div className="round">
        <small>
          סעיף {LETTERS[index]} מתוך {parts.length} סעיפים. נפתרו {solved}.
        </small>
        <span className="meter">
          <i style={{ width: `${(sections.length / parts.length) * 100}%` }} />
        </span>
      </div>
      {known.length > 0 && (
        <section className="card">
          <strong>מה כבר מצאנו</strong>
          <ul className="found">
            {known.map((step) => (
              <li key={step.at}>
                {LETTERS[step.at]}. {step.text}{' '}
                {step.math && (
                  <span className="math" dir="ltr">
                    <Formula math={step.math} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {stepNow ? (
        step.render(() => {
          setStepped(true)
          window.scrollTo(0, 0)
        })
      ) : (
        <QuestionCard
          key={index}
          question={question}
          subtopic={subtopic}
          skins={skins}
          attempt={attempt}
          onAttempt={(next) => {
            setAttempt(next)
            // אחרי שהסעיף נגמר, המקום השמור כבר בסעיף הבא
            if (sections.length === index) onPlace({ sections, attempt: next })
          }}
          onFinish={finish}
          onReveal={() => onReveal?.(index)}
          endOnLoss={endOnLoss}
          solutionNote={solutionNote?.(index)}
          help={siteHelp(from, mission.subtopicId, question, index)}
          sceneOpen={{ asking: sceneIsOpen(mission, index), done: sceneIsOpen(mission, index + 1) }}
          note={note?.({
            index,
            now: sectionShare(mission, credits),
            next: sectionShare(mission, [...credits.slice(0, index), isHalf(attempt) ? 0.5 : 1]),
            attempt,
          })}
          after={
            sections.length <= index ? null : sections.length < parts.length ? (
              <>
                {aside?.(index)}
                <div className="actions">
                  <button className="button primary" onClick={onward}>
                    לסעיף הבא
                  </button>
                </div>
              </>
            ) : (
              after
            )
          }
        />
      )}
    </>
  )
}
