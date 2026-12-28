import { useMemo, useState, type ReactNode } from 'react'
import { findSubtopic } from '../../content/topics'
import { FoundContext, isQuantity } from '../calculator/found'
import type { Skins } from '../engine/vehicles'
import { TextWithUnits } from '../questions/Formula'
import { siteHelp } from '../help/help'
import { useLeaveWarning, type LeaveWarning } from '../shared/leaveGuard'
import type { Question } from '../questions/types'
import type { Mission } from '../story/mission'
import { sceneIsOpen, sectionQuestion, sectionShare, sectionsIntro } from '../story/story'
import { ChainedQuestion } from './ChainedQuestion'
import { history } from './past'
import { SoFar } from './SoFar'
import { QuestionCard, type Stakes, type Finish } from './QuestionCard'
import { NEW_ATTEMPT, type Attempt, type Outcome } from './round'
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
  /** מה קרה בכל סעיף, להישגים */
  outcomes: Outcome[]
  /** כל הסעיפים לפי הסדר, לשמירה */
  parts: PartAnswer[]
}

/**
 * שאלה שלמה עם סעיפים, באותה מתכונת במפה ובתרגול: פתיח, ציור בכל סעיף, תוצאות קודמות שעוזרות בסעיף, ופתרון אחרי כל סעיף.
 * לכל סעיף שני ניסיונות. לא שומרת כלום בעצמה.
 */
export const SectionedQuestion = (props: SectionedProps) => (props.mission.chain ? <ChainedQuestion {...props} /> : <Steps {...props} />)

export interface SectionedProps {
  mission: Mission
  /** במפה או בתרגול, לקישור העזרה */
  from: 'story' | 'practice'
  /** מאיפה באים המספרים. בלעדיו אלה המספרים הקבועים של המפה */
  seed?: number
  skins: Skins
  /** המקום בשאלה, כשכבר נפתרו ממנה סעיפים */
  start?: Place
  onPlace: (place: Place) => void
  /** סעיף נגמר, והוא לא האחרון */
  onSection?: (index: number, finish: Finish) => void
  /** במפה: אחרי הטעות השנייה הסעיף נגמר והפתרון מוצג. בתרגול ממשיכים לנסות, או פותחים את הפתרון */
  endOnLoss?: boolean
  /** נקרא פעם אחת, אחרי הסעיף האחרון */
  onFinish: (result: SectionsResult) => void
  /** משהו שעוברים לפני הסעיף שמספרו index, במקום להתחיל אותו מיד */
  step?: { index: number; render: (onward: () => void) => ReactNode }
  /** אזהרה לפני רמז או פתרון, כשיש נקודות שאפשר להפסיד */
  stakes?: Stakes
  /** מוצג אחרי הסעיף האחרון, מעל הפתרון */
  after: ReactNode
  /** מה להגיד למי שיוצא באמצע. started: כבר נגמר לפחות סעיף אחד */
  leaving: (started: boolean) => LeaveWarning
}

function Steps(props: SectionedProps) {
  const { mission, from, seed, skins, onPlace, onSection, onFinish, endOnLoss, step, stakes, after, leaving } = props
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
  // אחרי שהסעיף נגמר הוא עדיין על המסך, ולכן לא חוזרים עליו ברשימה
  const past = useMemo(() => history(mission, index, seed), [mission, index, seed, question])
  const solved = sections.filter((s) => s.won).length
  // למחשבון: התוצאות של הסעיפים שכבר נגמרו, שהתשובות שלהם כבר נחשפו
  const found = useMemo(
    () =>
      past.flatMap((section) =>
        section.results.flatMap((result) => {
          const { answer, unit, choices } = sectionQuestion(mission, result.at, seed)
          return isQuantity(choices) ? [{ letter: section.letter, name: result.text.replace(/:$/, ''), value: answer, unit }] : []
        }),
      ),
    [past],
  )

  // מזהירים רק כשיש מה להפסיד, ולא למי שרק פתח את השאלה
  const under = sections.length < parts.length && (sections.length > 0 || attempt.wrong.length > 0 || attempt.hint)
  useLeaveWarning(under ? leaving(sections.length > 0) : null)

  function finish(ended: Finish) {
    const { value, correct, half, shown = false, units } = ended
    const done = [...sections, { won: correct, points: correct ? (half ? 0.5 : 1) : 0, value, hint: attempt.hint, ...(units && { units }) }]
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
      outcomes: done,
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
      <p className="ask">
        <TextWithUnits text={intro} />
      </p>
      <div className="round">
        <small>
          סעיף {LETTERS[index]} מתוך {parts.length} סעיפים. נפתרו {solved}.
        </small>
        <span className="meter">
          <i style={{ width: `${(sections.length / parts.length) * 100}%` }} />
        </span>
      </div>
      <SoFar past={past} />
      {stepNow ? (
        step.render(() => {
          setStepped(true)
          window.scrollTo(0, 0)
        })
      ) : (
        <FoundContext.Provider value={found}>
          <QuestionCard
            key={index}
            question={question}
            context={intro}
            subtopic={subtopic}
            skins={skins}
            attempt={attempt}
            onAttempt={(next) => {
              setAttempt(next)
              // אחרי שהסעיף נגמר, המקום השמור כבר בסעיף הבא
              if (sections.length === index) onPlace({ sections, attempt: next })
            }}
            onFinish={finish}
            stakes={stakes}
            endOnLoss={endOnLoss}
            help={siteHelp(from, mission.subtopicId, question, index)}
            sceneOpen={{ asking: sceneIsOpen(mission, index), done: sceneIsOpen(mission, index + 1) }}
            after={
              sections.length <= index ? null : sections.length < parts.length ? (
                <>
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
        </FoundContext.Provider>
      )}
    </>
  )
}
