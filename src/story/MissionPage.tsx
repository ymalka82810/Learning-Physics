import { useEffect, useMemo, useState } from 'react'
import { chapters } from '../../content/story'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, stagePoints, type GameState } from '../game/rules'
import { NerdyNote } from '../nerdy/NerdyNote'
import { splashShown } from '../nerdy/splash'
import { addResult, countTry } from '../practice/mastery'
import { QuestionCard, type Finish } from '../practice/QuestionCard'
import { clearRound, loadRound, NEW_ATTEMPT, saveRound, type Attempt } from '../practice/round'
import { saveAnswer } from '../practice/save'
import { siteHelp } from '../help/help'
import { errorText } from '../shared/errors'
import { Apples } from './Apples'
import { Entrance } from './entrance/Entrance'
import type { Guess, Mission } from './mission'
import { Sections } from './Sections'
import { applesNeeded, chapterApples, chapterGate, finishedChapter, isCurrent, isOpen, MAX_STARS, missionQuestion, missions, missionTemplate, savedShare, stageSeed, starsAfter, starsOf, triesOf } from './story'
import { PageHead } from '../shared/PageHead'

export function MissionPage({ stageId }: { stageId: string }) {
  const { profile } = useSession()
  const mission = missions.find((m) => m.templateId === stageId)
  // הסדר חל על כולם, גם על מנהלים
  const open = mission && isOpen(profile.progress, mission)
  const chapter = chapters.find((c) => mission && c.missions.includes(mission))
  const short = chapter && chapterGate(profile.progress, chapter)
  if (!open)
    return (
      <>
        <h1>{mission ? 'השלב עוד נעול' : 'השלב לא נמצא'}</h1>
        <p>
          {mission && 'מתקדמים בסיפור לפי הסדר. '}
          {short && `הפרק הזה נפתח עם ${applesNeeded(short)} תפוחים בפרק הקודם, ויש לכם ${chapterApples(profile.progress, short)}. `}
        </p>
        <a className="button" href="#/story">
          חזרה לסיפור
        </a>
      </>
    )
  return (
    <>
      <PageHead to="story" place="סיפור" note={`שלב ${missions.indexOf(mission) + 1}`} title={mission.title} />
      <Play mission={mission} />
    </>
  )
}

interface Ending {
  won: boolean
  starsBefore: number
  stars: number
  before: GameState
  after: GameState
  /** החלק מנקודות השלב לפני ואחרי */
  shares: { before: number; after: number }
  title: string
  chapterDone: boolean
}

const TITLES = ['', 'הצלחתם!', 'מעולה!', 'מושלם!']

function Play({ mission }: { mission: Mission }) {
  const session = useSession()
  const { subtopicId } = mission
  const { subtopic } = findSubtopic(subtopicId)!
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const source = useMemo(() => missionTemplate(mission), [mission])
  const key = `story/${session.user.uid}/${source.id}`
  const [open] = useState(() => {
    const saved = loadRound(key)
    return isCurrent(saved) ? saved.open : null
  })
  // מי שרענן באמצע החישוב חוזר ישר לשאלה שלו
  const [started, setStarted] = useState(open !== null)
  // מי שפתח את האתר ישר בשלב כבר ראה את מסך הפתיחה, ומי שביקש פחות תנועה נכנס מיד
  const [entering, setEntering] = useState(
    () => !open && !splashShown() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  /** מספר הניסיון, מ־0. ממנו נגזרים המספרים, וכשהוא משתנה השלב מתחיל מההתחלה */
  const [run, setRun] = useState(() => open?.run ?? triesOf(session.profile.progress, mission))
  const seed = useMemo(() => (open?.run === run ? open.seed : stageSeed(mission, run)), [open, mission, run])
  const question = useMemo(() => missionQuestion(mission, seed), [mission, seed])
  const [attempt, setAttempt] = useState<Attempt>(open ?? NEW_ATTEMPT)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    // שלב עם סעיפים שומר בעצמו את המקום בו
    if (mission.sections) return
    if (!started || ending) return clearRound(key)
    saveRound(key, { outcomes: [], open: { templateId: source.id, seed, run, wrong: attempt.wrong, hint: attempt.hint } })
  }, [key, started, ending, source, seed, run, attempt])

  /** חזרה על שלב מוסיפה רק את ההפרש בין התפוחים */
  function worth({ hint, wrong }: Attempt) {
    const have = starsOf(session.profile.progress, mission)
    const stars = starsAfter(have, { correct: true, hint, missed: wrong.length > 0 })
    return stagePoints(question.difficulty, stars) - stagePoints(question.difficulty, have)
  }

  function finish({ value, correct, half }: Finish) {
    const before = session.profile.progress
    const starsBefore = starsOf(before, mission)
    const stars = starsAfter(starsBefore, { correct, hint: attempt.hint, missed: attempt.wrong.length > 0 })
    const progress = addResult(countTry(before[subtopicId], mission.templateId, run), { correct, difficulty: question.difficulty, half, story: true })
    if (stars > 0) progress.stages = { ...progress.stages, [mission.templateId]: stars }
    const all = { ...before, [subtopicId]: progress }
    const chapter = finishedChapter(before, all)
    setEnding({
      won: correct,
      starsBefore,
      stars,
      before: gameState(before),
      after: gameState(all),
      shares: { before: savedShare(before, mission), after: savedShare(all, mission) },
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
    setRun(run + 1)
    setAttempt(NEW_ATTEMPT)
    setEnding(null)
    setCelebrating(false)
    window.scrollTo(0, 0)
  }

  if (!started)
    return (
      <>
        {entering && (
          <Entrance
            number={missions.indexOf(mission) + 1}
            title={mission.title}
            chapter={chapters.find((c) => c.missions.includes(mission))!.title}
            subtopicId={subtopicId}
            onEnd={() => setEntering(false)}
          />
        )}
        {mission.event.map((text) => (
          <p className="ask" key={text}>
            {text}
          </p>
        ))}
        {mission.guess && <GuessCard guess={mission.guess} />}
        <div className="actions">
          <button
            className="button primary big"
            onClick={() => {
              setStarted(true)
              window.scrollTo(0, 0)
            }}
          >
            יוצאים לדרך
          </button>
        </div>
      </>
    )

  if (mission.sections) return <Sections key={run} mission={mission} run={run} seed={seed} onAgain={again} />

  const next = missions[missions.indexOf(mission) + 1]
  const onward = ending?.won && (
    <>
      <a className="button primary" href="#/story">
        {next ? 'להמשיך בסיפור' : 'לסוף הסיפור'}
      </a>
      {ending.stars < MAX_STARS && (
        <button className="button" onClick={again}>
          שוב, ל־3 תפוחים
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
        key={run}
        question={question}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={setAttempt}
        onFinish={finish}
        worth={worth}
        endOnLoss
        miss={mission.miss}
        help={siteHelp('story', subtopicId, question)}
        after={
          ending?.won ? (
            <section className="card result">
              <p className="ask">{mission.win}</p>
              <p>
                <Apples count={ending.stars} />
              </p>
              <p>
                {ending.after.points > ending.before.points
                  ? `קיבלתם ${formatPoints(ending.after.points - ending.before.points)} נקודות.`
                  : 'הצלחתם שוב! הנקודות על התפוחים האלה כבר אצלכם.'}
              </p>
              <div className="actions">
                {onward}
              </div>
            </section>
          ) : (
            <>
              <p className="ask">{mission.fail}</p>
              <p>לא נורא. תרגול קצר ב״{subtopic.title}״, וחוזרים להצליח.</p>
              <div className="actions">
                <a className="button primary" href={`#/practice/${subtopicId}/learn`}>
                  להתחזק בתרגול
                </a>
                <button className="button" onClick={again}>
                  לנסות שוב
                </button>
              </div>
              <NerdyNote />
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
          stage={{ difficulty: question.difficulty, ...ending.shares }}
          text={mission.win}
          actions={onward}
          closeLabel="לראות את הפתרון"
          onClose={() => {
            setCelebrating(false)
            // אחרי שהחלון נסגר, מביאים את הפתרון לראש המסך
            requestAnimationFrame(() => document.querySelector('.solution')?.scrollIntoView({ block: 'start' }))
          }}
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
