import { useEffect, useMemo, useState } from 'react'
import { chapters } from '../../content/story'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { withFeat } from '../game/feats'
import { activeSkins, gameState, type GameState, pts } from '../game/rules'
import { NerdyNote } from '../nerdy/NerdyNote'
import { splashShown } from '../nerdy/splash'
import { addResult, countTry } from '../practice/mastery'
import { OpenerCard, useOpener } from '../practice/Opener'
import { pointsStakes, QuestionCard, type Finish } from '../practice/QuestionCard'
import { clearRound, NEW_ATTEMPT, saveRound, type Attempt } from '../practice/round'
import { saveAnswer } from '../practice/save'
import { siteHelp } from '../help/help'
import { errorText } from '../shared/errors'
import { Apples } from './Apples'
import { Entrance } from './entrance/Entrance'
import type { Guess, Mission } from './mission'
import { Sections } from './Sections'
import { applesNeeded, chapterApples, chapterGate, finishedChapter, isOpen, mainMissions, MAX_STARS, missionQuestion, missions, missionTemplate, savedShare, stageNumber, stageSeed, starsAfter, starsOf, triesOf } from './story'
import { worldOf } from './world'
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
  const world = worldOf(mission.templateId)
  return (
    <>
      <PageHead to={world?.path ?? 'story'} place={world?.name ?? 'סיפור'} note={world ? world.name : `שלב ${stageNumber(mission)}`} title={mission.title} />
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
  const [started, setStarted] = useState(false)
  const { opener, waiting, remember, done } = useOpener(subtopicId)
  // מי שפתח את האתר ישר בשלב כבר ראה את מסך הפתיחה, ומי שביקש פחות תנועה נכנס מיד
  const [entering, setEntering] = useState(
    () => !splashShown() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  /** מספר הניסיון, מ־0. ממנו נגזרים המספרים, וכשהוא משתנה השלב מתחיל מההתחלה */
  const [run, setRun] = useState(() => triesOf(session.profile.progress, mission))
  const seed = useMemo(() => stageSeed(mission, run), [mission, run])
  const question = useMemo(() => missionQuestion(mission, seed), [mission, seed])
  const [attempt, setAttempt] = useState<Attempt>(NEW_ATTEMPT)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => () => clearRound(key), [key])
  useEffect(() => {
    // שלב עם סעיפים שומר בעצמו את המקום בו
    if (mission.sections) return
    if (!started || ending) return clearRound(key)
    saveRound(key, { outcomes: [], open: { templateId: source.id, seed, run, wrong: attempt.wrong, hint: attempt.hint } })
  }, [key, started, ending, source, seed, run, attempt])

  function finish({ value, correct, half, units }: Finish) {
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
      feats: withFeat(before, {
        outcomes: [{ won: correct, points: correct ? (half ? 0.5 : 1) : 0, hint: attempt.hint, units }],
        stage: { mission, stars: starsAfter(0, { correct, hint: attempt.hint, missed: attempt.wrong.length > 0 }), run },
      }),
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
            number={worldOf(mission.templateId)?.place ?? stageNumber(mission)}
            title={mission.title}
            chapter={chapters.find((c) => c.missions.includes(mission))!.title}
            subtopicId={subtopicId}
            onEnd={() => setEntering(false)}
          />
        )}
        {opener && waiting ? (
          // בפעם הראשונה בנושא, הניחוש בא לפני הסיפור של השלב
          <OpenerCard opener={opener} onChoose={remember} onward={done} onwardLabel="לשלב" />
        ) : (
          <>
            {mission.event.map((text) => (
              <p className="ask" key={text}>
                {text}
              </p>
            ))}
            {/* בנושא שנפתח בשאלת ניחוש אין ניחוש נוסף בתוך השלב, כדי לא לשאול את אותו הדבר פעמיים */}
            {mission.guess && !opener && <GuessCard guess={mission.guess} />}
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
        )}
      </>
    )

  if (mission.sections) return <Sections key={run} mission={mission} run={run} seed={seed} onAgain={again} />

  const world = worldOf(mission.templateId)
  const next = mainMissions[mainMissions.indexOf(mission) + 1]
  const onward = ending?.won && (
    <>
      <a className="button primary" href={`#/${world?.path ?? 'story'}`}>
        {world ? `חזרה ל${world.name}` : next ? 'להמשיך בסיפור' : 'לסוף הסיפור'}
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
        endOnLoss
        stakes={pointsStakes('השאלה')}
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
                  ? `קיבלתם ${pts(ending.after.points - ending.before.points)}.`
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
              <NerdyNote failed />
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
          story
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
