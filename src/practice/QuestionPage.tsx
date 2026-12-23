import { useEffect, useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { LevelCard } from '../game/LevelCard'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, halvesAfterSolution, practiceHalves, practicePoints, rewardBetween, type GameState, type Reward } from '../game/rules'
import { buildQuestion, nextQuestion } from '../questions/engine'
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty, type Question, type Subtopic } from '../questions/types'
import { errorText } from '../shared/errors'
import { Tabs } from '../shared/Tabs'
import { Lesson } from './LessonPage'
import { addResult, afterSolution, EMPTY } from './mastery'
import { QuestionCard, type Finish } from './QuestionCard'
import { afterRound, clearRound, loadRound, NEW_ATTEMPT, isHalf, ROUND_LENGTH, roundKey, saveRound, type Attempt, type Outcome } from './round'
import { RewardNote } from './RewardNote'
import { saveAnswer, saveProgress } from './save'
import { BackToStory } from '../story/BackToStory'
import { canPractice, dayOf } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { Loading } from '../nerdy/Loading'
import { currentMission } from '../story/story'

export function QuestionPage({ subtopicId, wanted }: { subtopicId: string; wanted?: string }) {
  const { profile } = useSession()
  const plan = useStudyPlan()
  const found = findSubtopic(subtopicId)
  const levels = found ? DIFFICULTIES.filter((d) => found.subtopic.templates.some((t) => t.difficulty === d)) : []
  // נושא חדש נפתח בהסבר, אלא אם ביקשו רמה מסוימת
  const learning = wanted === 'learn' || (!wanted && !profile.progress[subtopicId])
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
  if (plan === undefined) return <Loading />
  if (!canPractice(plan, subtopicId, dayOf(), profile.progress))
    return (
      <>
        <h1>{found.subtopic.title}</h1>
        <p>הכיתה עוד לא הגיעה לנושא הזה. הוא ייפתח לפי ציר הלימוד שלה.</p>
        <a className="button" href="#/practice">
          לכל הנושאים
        </a>
      </>
    )
  return (
    <>
      <p className="crumb">
        <a href="#/practice">תרגול</a> / {found.topic.title}
      </p>
      <h1>{found.subtopic.title}</h1>
      <Tabs
        label="הסבר או רמת קושי"
        tabs={[
          { path: `practice/${subtopicId}/learn`, name: 'הסבר', current: learning },
          ...levels.map((d) => ({ path: `practice/${subtopicId}/${d}`, name: DIFFICULTY_NAMES[d], current: !learning && d === difficulty })),
        ]}
      />
      {learning ? (
        <Lesson subtopic={found.subtopic} />
      ) : (
        <Round key={difficulty} subtopic={found.subtopic} difficulty={difficulty} />
      )}
    </>
  )
}

/** סבב של חמש שאלות וסיכום. מה שקרה עד עכשיו נשמר בלשונית. */
function Round({ subtopic, difficulty }: { subtopic: Subtopic; difficulty: Difficulty }) {
  const session = useSession()
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const key = roundKey(session.user.uid, subtopic.id, difficulty)
  const [saved] = useState(() => loadRound(key))
  const [outcomes, setOutcomes] = useState<Outcome[]>(saved.outcomes)
  const [question, setQuestion] = useState<Question>(() => {
    const source = subtopic.templates.find((t) => t.id === saved.open?.templateId)
    return source && saved.open ? buildQuestion(source, saved.open.seed) : nextQuestion(subtopic, difficulty)!
  })
  const [attempt, setAttempt] = useState<Attempt>(saved.open ?? NEW_ATTEMPT)
  /** השאלה הנוכחית כבר נספרה */
  const [finished, setFinished] = useState(false)
  const [summary, setSummary] = useState(saved.outcomes.length >= ROUND_LENGTH)
  const [party, setParty] = useState<{ before: GameState; after: GameState } | null>(null)
  const [reward, setReward] = useState<Reward | null>(null)
  /** כמה נקודות ירדו על פתיחת הפתרון */
  const [charged, setCharged] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    if (summary) return clearRound(key)
    const { templateId, seed } = question
    const { wrong, hint } = attempt
    saveRound(key, { outcomes, open: finished ? null : { templateId, seed, wrong, hint } })
  }, [key, summary, outcomes, question, attempt, finished])

  function worth(attempt: Attempt) {
    const have = practiceHalves(session.profile.progress[subtopic.id] ?? EMPTY)[difficulty] ?? 0
    return practicePoints(difficulty, have + (isHalf(attempt) ? 1 : 2)) - practicePoints(difficulty, have)
  }

  /** כמה נקודות תוריד פתיחת הפתרון עכשיו */
  const halves = practiceHalves(session.profile.progress[subtopic.id] ?? EMPTY)[difficulty] ?? 0
  const solutionCost = practicePoints(difficulty, halves) - practicePoints(difficulty, halvesAfterSolution(halves))

  /** השאלה כבר נספרה כהפסד, ועכשיו נפתח גם הפתרון */
  function reveal() {
    setCharged(solutionCost)
    setOutcomes(outcomes.map((o, i) => (i === outcomes.length - 1 ? { ...o, points: o.points - solutionCost } : o)))
    saveProgress(session.user.uid, subtopic.id, afterSolution(session.profile.progress[subtopic.id], difficulty)).catch((e) =>
      setSaveError(`הנקודות לא נשמרו. ${errorText(e) ?? ''}`),
    )
  }

  function finish({ value, correct, half, shown }: Finish) {
    const before = session.profile.progress
    const answered = addResult(before[subtopic.id], { correct, difficulty, half })
    const progress = shown ? afterSolution(answered, difficulty) : answered
    if (shown) setCharged(solutionCost)
    const change = { before: gameState(before), after: gameState({ ...before, [subtopic.id]: progress }) }
    const gained = rewardBetween(change.before, change.after)
    // על כל תשובה יש הודעה קטנה. חגיגה שמורה לעליית רמה ולסקין
    if (gained.level !== null || gained.items.length > 0) setParty(change)
    setFinished(true)
    setSaveError(null)
    if (correct) setReward(gained)
    setOutcomes([...outcomes, { won: correct, points: gained.points }])
    saveAnswer({
      uid: session.user.uid,
      progress,
      subtopicId: subtopic.id,
      question,
      value,
      correct,
      hintUsed: attempt.hint,
    }).catch((e) => setSaveError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function ask() {
    setQuestion(nextQuestion(subtopic, difficulty, question)!)
    setAttempt(NEW_ATTEMPT)
    setFinished(false)
    setReward(null)
    setCharged(0)
    window.scrollTo(0, 0)
  }

  function restart() {
    setOutcomes([])
    setSummary(false)
    ask()
  }

  if (summary) return <Summary subtopic={subtopic} difficulty={difficulty} outcomes={outcomes} onAgain={restart} />

  const last = outcomes.length >= ROUND_LENGTH
  return (
    <>
      <div className="round">
        <small>
          שאלה {finished ? outcomes.length : outcomes.length + 1} מתוך {ROUND_LENGTH}
        </small>
        <span className="meter">
          <i style={{ width: `${(outcomes.length / ROUND_LENGTH) * 100}%` }} />
        </span>
      </div>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <QuestionCard
        key={`${question.templateId}/${question.seed}`}
        question={question}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={setAttempt}
        onFinish={finish}
        worth={worth}
        onReveal={reveal}
        solutionNote={solutionCost > 0 ? `פתיחת הפתרון תוריד ${formatPoints(solutionCost)} נקודות.` : null}
        after={
          <>
            {reward && <RewardNote reward={reward} />}
            {charged > 0 && <p className="muted">על פתיחת הפתרון ירדו {formatPoints(charged)} נקודות. תשובה נכונה בשאלה הבאה תחזיר אותן.</p>}
            <div className="actions">
              <button
                className="button primary"
                onClick={() => {
                  if (!last) return ask()
                  setSummary(true)
                  window.scrollTo(0, 0)
                }}
              >
                {last ? 'לסיכום הסבב' : 'לשאלה הבאה'}
              </button>
            </div>
          </>
        }
      />
      {party && (
        <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={() => setParty(null)} />
      )}
    </>
  )
}

function Summary(props: { subtopic: Subtopic; difficulty: Difficulty; outcomes: Outcome[]; onAgain: () => void }) {
  const { subtopic, difficulty, outcomes, onAgain } = props
  const { profile } = useSession()
  const wins = outcomes.filter((o) => o.won).length
  const points = outcomes.reduce((sum, o) => sum + o.points, 0)
  const plan = useStudyPlan() ?? null
  const after = afterRound(subtopic.id, difficulty, wins)
  // לא שולחים לנושא שעוד סגור בציר הלימוד של הכיתה
  const next = after && canPractice(plan, after.path.split('/')[1]!, dayOf(), profile.progress) ? after : null
  // מי שבא להתחזק והצליח ברוב השאלות, מוכן לחזור לסיפור
  const ready = wins > ROUND_LENGTH / 2 && currentMission(profile.progress)?.subtopicId === subtopic.id
  return (
    <section>
      <h2>סיימתם סבב!</h2>
      <p className="ask">
        {wins} מתוך {ROUND_LENGTH} נכונות{points > 0 ? `, ו־${formatPoints(points)} נקודות חדשות` : points < 0 ? `, וירדו ${formatPoints(-points)} נקודות על פתיחת פתרונות` : ''}.
      </p>
      <LevelCard game={gameState(profile.progress)} />
      <div className="actions">
        <BackToStory subtopicId={subtopic.id} primary={ready} />
        {next && (
          <a className={ready ? 'button' : 'button primary'} href={`#/${next.path}`}>
            {next.label}
          </a>
        )}
        <button className={next || ready ? 'button' : 'button primary'} onClick={onAgain}>
          עוד סבב
        </button>
        <a className="button quiet" href="#/practice">
          לכל הנושאים
        </a>
      </div>
    </section>
  )
}
