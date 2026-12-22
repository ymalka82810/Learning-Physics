import { useEffect, useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, type GameState } from '../game/rules'
import { addResult } from '../practice/mastery'
import { QuestionCard, type Finish } from '../practice/QuestionCard'
import { clearRound, loadRound, NEW_ATTEMPT, saveRound, type Attempt } from '../practice/round'
import { saveAnswer } from '../practice/save'
import { buildQuestion } from '../questions/engine'
import { errorText } from '../shared/errors'
import type { Guess, Mission } from './mission'
import { Stars } from './Stars'
import { finishedChapter, isOpen, MAX_STARS, missionQuestion, missions, missionTemplate, starsAfter, starsOf } from './story'

export function MissionPage({ subtopicId, challenge }: { subtopicId: string; challenge: boolean }) {
  const { profile, role } = useSession()
  const mission = missions.find((m) => m.subtopicId === subtopicId)
  // מנהל יכול לפתוח כל משימה, כדי לבדוק אותה או להקרין אותה בכיתה
  const open = role !== null || (challenge ? starsOf(profile.progress, subtopicId) >= 2 : isOpen(profile.progress, subtopicId))
  if (!mission || !open)
    return (
      <>
        <h1>{mission ? 'המשימה עוד נעולה' : 'המשימה לא נמצאה'}</h1>
        <p>
          {mission && 'מתקדמים בסיפור לפי הסדר. '}
          <a href="#/">חזרה לסיפור</a>
        </p>
      </>
    )
  return (
    <>
      <p className="crumb">
        <a href="#/">הסיפור</a> / משימה {missions.indexOf(mission) + 1} מתוך {missions.length}
      </p>
      <h1>{challenge ? `אתגר: ${mission.title}` : mission.title}</h1>
      <Play mission={mission} challenge={challenge} />
    </>
  )
}

interface Ending {
  won: boolean
  starsBefore: number
  stars: number
  before: GameState
  after: GameState
  title: string
  chapterDone: boolean
}

const TITLES = ['', 'הצלחתם!', 'מעולה!', 'מושלם!']

function Play({ mission, challenge }: { mission: Mission; challenge: boolean }) {
  const session = useSession()
  const { subtopicId } = mission
  const { subtopic } = findSubtopic(subtopicId)!
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const source = useMemo(() => missionTemplate(mission, challenge), [mission, challenge])
  const key = `story/${session.user.uid}/${source.id}`
  const [open] = useState(() => loadRound(key).open)
  // מי שרענן באמצע החישוב חוזר ישר לשאלה שלו
  const [started, setStarted] = useState(challenge || open !== null)
  const [question, setQuestion] = useState(() => (open ? buildQuestion(source, open.seed) : missionQuestion(source)))
  const [attempt, setAttempt] = useState<Attempt>(open ?? NEW_ATTEMPT)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    if (!started || ending) return clearRound(key)
    saveRound(key, { outcomes: [], open: { templateId: source.id, seed: question.seed, wrong: attempt.wrong, hint: attempt.hint } })
  }, [key, started, ending, source, question, attempt])

  function finish({ value, correct, half }: Finish) {
    const before = session.profile.progress
    const stars = starsAfter(starsOf(before, subtopicId), { challenge, correct, half })
    const progress = addResult(before[subtopicId], { correct, difficulty: question.difficulty, half })
    if (stars > 0) progress.stars = stars
    const all = { ...before, [subtopicId]: progress }
    const chapter = finishedChapter(before, all)
    setEnding({
      won: correct,
      starsBefore: starsOf(before, subtopicId),
      stars,
      before: gameState(before),
      after: gameState(all),
      title: chapter ? `סיימתם את ${chapter.title.split(':')[0]}!` : TITLES[stars]!,
      chapterDone: chapter !== null,
    })
    setCelebrating(correct)
    setSaveError(null)
    saveAnswer({
      uid: session.user.uid,
      progress,
      subtopicId,
      question,
      value,
      correct,
      hintUsed: attempt.hint,
    }).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function again() {
    setQuestion(missionQuestion(source, question))
    setAttempt(NEW_ATTEMPT)
    setEnding(null)
    setCelebrating(false)
    window.scrollTo(0, 0)
  }

  if (!started)
    return (
      <>
        {mission.event.map((text) => (
          <p className="ask" key={text}>
            {text}
          </p>
        ))}
        <GuessCard guess={mission.guess} />
        <div className="actions">
          <button
            className="button primary big"
            onClick={() => {
              setStarted(true)
              window.scrollTo(0, 0)
            }}
          >
            למשימה
          </button>
        </div>
      </>
    )

  const next = missions[missions.indexOf(mission) + 1]
  const winText = challenge ? 'פתרתם את השאלה הקשה של המשימה הזאת.' : mission.win
  const onward = ending?.won && (
    <>
      {next ? (
        <a className="button primary" href={`#/story/${next.subtopicId}`}>
          למשימה הבאה: {next.title}
        </a>
      ) : (
        <a className="button primary" href="#/">
          לסיום הסיפור
        </a>
      )}
      {ending.stars === MAX_STARS - 1 && (
        <a className="button" href={`#/story/${subtopicId}/challenge`}>
          אתגר לכוכב שלישי
        </a>
      )}
      {ending.stars === 1 && (
        <button className="button" onClick={again}>
          שוב, לכוכב שני
        </button>
      )}
    </>
  )
  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <QuestionCard
        key={question.seed}
        question={question}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={setAttempt}
        onFinish={finish}
        endOnLoss
        miss={challenge ? undefined : mission.miss}
        after={
          ending?.won ? (
            <>
              <p className="ask">{winText}</p>
              <p>
                <Stars count={ending.stars} />
              </p>
              <p>קיבלתם {formatPoints(ending.after.points - ending.before.points)} נקודות.</p>
              <div className="actions">
                {onward}
              </div>
            </>
          ) : (
            <>
              <p className="ask">{challenge ? 'האתגר עוד מחכה. הכוכבים שלכם נשארים.' : mission.fail}</p>
              <p>לא נורא. תרגול קצר ב״{subtopic.title}״, וחוזרים להצליח.</p>
              <div className="actions">
                <a className="button primary" href={`#/practice/${subtopicId}/learn`}>
                  להתחזק בתרגול
                </a>
                <button className="button" onClick={again}>
                  לנסות שוב
                </button>
              </div>
            </>
          )
        }
      />
      {ending && celebrating && (
        <Celebration
          title={ending.title}
          grand={ending.chapterDone}
          before={ending.before}
          after={ending.after}
          stars={{ before: ending.starsBefore, after: ending.stars, max: MAX_STARS }}
          text={winText}
          actions={onward}
          closeLabel="לראות את הפתרון"
          onClose={() => setCelebrating(false)}
        />
      )}
    </>
  )
}

function GuessCard({ guess }: { guess: Guess }) {
  const [chosen, setChosen] = useState<number | null>(null)
  return (
    <section className="card">
      <p>
        <strong>מה הניחוש שלכם?</strong> {guess.ask}
      </p>
      <div className="guess">
        {guess.options.map((option, i) => (
          <button
            key={option}
            className="button"
            disabled={chosen !== null}
            data-answer={chosen === null ? undefined : i === guess.right ? 'right' : i === chosen ? 'wrong' : undefined}
            onClick={() => setChosen(i)}
          >
            {option}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {chosen !== null && (
          <p className={chosen === guess.right ? 'feedback right' : 'feedback hint'}>
            {chosen === guess.right ? 'בול! ' : 'לא בדיוק. '}
            {guess.why}
          </p>
        )}
      </div>
    </section>
  )
}
