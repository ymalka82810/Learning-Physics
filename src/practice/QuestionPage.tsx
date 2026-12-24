import { useEffect, useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { LevelCard } from '../game/LevelCard'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, practiceHalves, practicePoints, rewardBetween, type GameState, type Reward } from '../game/rules'
import { buildQuestion, nextQuestion } from '../questions/engine'
import { DIFFICULTY_NAMES, type Difficulty, type Question, type Subtopic } from '../questions/types'
import { errorText } from '../shared/errors'
import type { SubtopicProgress } from '../shared/types'
import { Lesson } from './LessonPage'
import { addResult, afterSolution, EMPTY } from './mastery'
import { levelsOf, openLevels } from './open-levels'
import { afterRound, clearRound, isHalf, isWin, loadRound, NEW_ATTEMPT, ROUND_LENGTH, roundKey, saveRound, TRIES, type Outcome } from './round'
import { RewardNote } from './RewardNote'
import { saveAnswer, saveProgress } from './save'
import { SectionedQuestion, type Place, type SectionsResult } from './SectionedQuestion'
import { BackToStory } from '../story/BackToStory'
import { canPractice, dayOf, isStudied, storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { Loading } from '../nerdy/Loading'
import { currentMission, practiceMission, sectionPart } from '../story/story'
import { PageHead } from '../shared/PageHead'
import './practice.css'
import { extraOf } from '../understanding/logic'
import { conceptsAt, conceptsBefore } from '../understanding/by-level'
import { Quiz } from '../understanding/Quiz'
import type { Item } from '../understanding/types'
import { useAnswer } from '../understanding/useAnswer'
import type { Skins } from '../engine/vehicles'
import '../understanding/understanding.css'
import { understandingOf } from '../understanding/subtopic'

export function QuestionPage({ subtopicId, wanted }: { subtopicId: string; wanted?: string }) {
  const { user, profile } = useSession()
  const plan = useStudyPlan()
  const found = findSubtopic(subtopicId)
  const progress = profile.progress[subtopicId]
  const levels = found ? openLevels(levelsOf(found.subtopic), progress) : []
  // בפעם הראשונה בנושא ההסבר בא קודם. אחרי שראו אותו הוא רק כפתור
  const seenKey = `lesson/${user.uid}/${subtopicId}`
  const [seen, setSeen] = useState(() => !!progress?.answered || localStorage.getItem(seenKey) !== null)
  const learning = wanted === 'learn' || !seen
  // כשפתוחה רק רמה אחת אין מה לבחור, ונכנסים ישר לשאלות. רמה נעולה מתנהגת כאילו לא ביקשו רמה
  const difficulty = levels.find((d) => d === wanted) ?? (levels.length === 1 ? levels[0] : undefined)
  // הכתובת תמיד אומרת באיזו רמה נמצאים, כדי שרמה שנפתחת באמצע הסבב לא תקטע אותו
  const redirect = !learning && difficulty !== undefined && wanted !== difficulty
  useEffect(() => {
    if (redirect) location.replace(`#/practice/${subtopicId}/${difficulty}`)
  }, [redirect, subtopicId, difficulty])
  function understood() {
    localStorage.setItem(seenKey, '1')
    setSeen(true)
    location.hash = `#/practice/${subtopicId}`
    window.scrollTo(0, 0)
  }
  if (!found || levels.length === 0)
    return (
      <>
        <h1>{found?.subtopic.title ?? 'הנושא לא נמצא'}</h1>
        {found && <p>השאלות בנושא הזה עוד בהכנה.</p>}
        <a className="button" href="#/practice">
          חזרה לתרגול
        </a>
      </>
    )
  if (plan === undefined) return <Loading />
  if (!canPractice(plan, subtopicId, dayOf(), profile.progress))
    return (
      <>
        <h1>תרגול</h1>
        <p>הנושא הזה לא פתוח כרגע.</p>
        <a className="button" href="#/practice">
          לכל הנושאים
        </a>
      </>
    )
  return (
    <>
      <PageHead to="practice" place="תרגול" note={found.topic.title} title={found.subtopic.title} />
      {learning ? (
        <Lesson
          subtopic={found.subtopic}
          footer={
            <div className="actions">
              <button className="button primary" onClick={understood}>
                הבנתי, לתרגיל
              </button>
              <BackToStory subtopicId={subtopicId} />
            </div>
          }
        />
      ) : (
        <>
          <div className="actions">
            <LessonButton subtopic={found.subtopic} />
          </div>
          {/* בזמן פתרון לא מציגים את הרמה, ולא עוברים בין רמות באמצע */}
          {difficulty ? (
            <Round key={difficulty} subtopic={found.subtopic} difficulty={difficulty} />
          ) : (
            <ChooseLevel subtopicId={subtopicId} levels={levels} />
          )}
        </>
      )}
    </>
  )
}

/** ההסבר בחלון מעל התרגיל, כדי לקרוא בו בלי לאבד את המקום בשאלה */
function LessonButton({ subtopic }: { subtopic: Subtopic }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="button small" onClick={() => setOpen(true)}>
        הסבר
      </button>
      {open && (
        <dialog ref={(d) => void (d && !d.open && d.showModal())} className="lesson" aria-label="הסבר" onClose={() => setOpen(false)}>
          <Lesson
            subtopic={subtopic}
            footer={
              <div className="actions">
                <button className="button primary" onClick={() => setOpen(false)}>
                  חזרה לתרגול
                </button>
              </div>
            }
          />
        </dialog>
      )}
    </>
  )
}

/** לפני הסבב בוחרים מהרמות שכבר נפתחו. כל השאלות בסבב הן ברמה הזאת. */
function ChooseLevel({ subtopicId, levels }: { subtopicId: string; levels: readonly Difficulty[] }) {
  return (
    <section>
      <h2>באיזו רמה מתרגלים?</h2>
      <div className="actions">
        {levels.map((d) => (
          <a key={d} className="button" href={`#/practice/${subtopicId}/${d}`}>
            {DIFFICULTY_NAMES[d]}
          </a>
        ))}
      </div>
    </section>
  )
}

/** שאלת הבנה שהיא חלק מהסבב, לפני אחת מהשאלות עם החישוב */
function Concept({ item, skins, onward }: { item: Item; skins: Skins; onward: () => void }) {
  const { user, profile } = useSession()
  const { answer, saveError, party, closeParty } = useAnswer()
  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <Quiz
        items={[item]}
        single={onward}
        singleLabel="ממשיכים"
        storageKey={`understand/${user.uid}/${item.id}`}
        skins={skins}
        onAnswer={answer}
        note={() => (extraOf(profile.progress).extra?.[item.id] === undefined ? '' : 'על השאלה הזאת כבר קיבלתם את הנקודות.')}
      />
      {party && <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={closeParty} />}
    </>
  )
}

/** סבב של כמה שאלות עם סעיפים, וסיכום. מה שקרה עד עכשיו נשמר בלשונית. */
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
  const [place, setPlace] = useState<Place>({ sections: saved.open?.sections ?? [], attempt: saved.open ?? NEW_ATTEMPT })
  /** כמה נקודות ירדו בשאלה הזאת על פתיחת פתרונות, לפני שהיא נגמרה */
  const [spent, setSpent] = useState(saved.open?.spent ?? 0)
  const [result, setResult] = useState<{ won: boolean; solved: number; reward: Reward } | null>(null)
  const [summary, setSummary] = useState(saved.outcomes.length >= ROUND_LENGTH)
  const [party, setParty] = useState<{ before: GameState; after: GameState } | null>(null)
  /** כמה נקודות ירדו על פתיחת הפתרון, ובאיזה סעיף */
  const [charged, setCharged] = useState<{ index: number; points: number } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const mission = useMemo(() => practiceMission(question.templateId), [question])
  const { parts } = mission.sections!

  /** שאלות ההבנה של הרמה שעוד לא ענו עליהן, ומגיע תורן לפני השאלה שמספרה at */
  function conceptsFor(at: number) {
    const answered = extraOf(session.profile.progress).extra ?? {}
    const own = conceptsAt(understandingOf(subtopic.id), levelsOf(subtopic), difficulty)
    return conceptsBefore(own, at, ROUND_LENGTH).filter((i) => answered[i.id] === undefined)
  }
  // מי שכבר התחיל את החישוב לא נעצר באמצע. נקבע כשהשאלה נשאלת, כדי שההסבר יישאר על המסך אחרי התשובה
  const [concepts, setConcepts] = useState(() => (saved.open?.sections?.length ? [] : conceptsFor(saved.outcomes.length)))

  useEffect(() => {
    if (summary) return clearRound(key)
    const { templateId, seed } = question
    const { wrong, hint } = place.attempt
    saveRound(key, { outcomes, open: result ? null : { templateId, seed, wrong, hint, sections: place.sections, spent } })
  }, [key, summary, outcomes, question, place, spent, result])

  const progress = session.profile.progress[subtopic.id] ?? EMPTY
  const pointsOf = (p: SubtopicProgress) => practicePoints(difficulty, practiceHalves(p)[difficulty] ?? 0)
  const opened = (p: SubtopicProgress, index: number) => afterSolution(p, difficulty, sectionPart(mission, index))
  /** כמה נקודות תוריד פתיחת הפתרון של הסעיף עכשיו */
  const solutionCost = (index: number) => pointsOf(progress) - pointsOf(opened(progress, index))

  /** פתחו פתרון של סעיף. נשמר מיד, כדי שיציאה באמצע השאלה לא תבטל את זה */
  function charge(index: number) {
    const cost = solutionCost(index)
    setCharged({ index, points: cost })
    // אחרי הסעיף האחרון השאלה כבר נספרה
    if (result) setOutcomes(outcomes.map((o, i) => (i === outcomes.length - 1 ? { ...o, points: o.points - cost } : o)))
    else setSpent(spent + cost)
    saveProgress(session.user.uid, subtopic.id, opened(progress, index)).catch((e) =>
      setSaveError(`הנקודות לא נשמרו. ${errorText(e) ?? ''}`),
    )
  }

  function finish({ question: section, value, shown, hintUsed, share, solved, parts: sectionAnswers }: SectionsResult) {
    const before = session.profile.progress
    const won = isWin(share)
    const answered = addResult(progress, { correct: won, difficulty, half: share < 1, share })
    const lastIndex = parts.length - 1
    const next = shown ? opened(answered, lastIndex) : answered
    if (shown) setCharged({ index: lastIndex, points: pointsOf(answered) - pointsOf(next) })
    const answeredState = gameState({ ...before, [subtopic.id]: answered })
    const change = { before: gameState(before), after: gameState({ ...before, [subtopic.id]: next }) }
    const gained = rewardBetween(change.before, change.after)
    // על כל שאלה יש הודעה קטנה. חגיגה שמורה לעליית רמה ולסקין
    if (gained.level !== null || gained.items.length > 0 || gained.upgrades.length > 0) setParty(change)
    setSaveError(null)
    setResult({ won, solved, reward: { ...gained, points: answeredState.points - change.before.points } })
    setOutcomes([...outcomes, { won, points: gained.points - spent }])
    saveAnswer({
      uid: session.user.uid,
      progress: next,
      subtopicId: subtopic.id,
      question: section,
      value,
      correct: won,
      hintUsed,
      parts: sectionAnswers,
    }).catch((e) => setSaveError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function ask(at = outcomes.length) {
    setConcepts(conceptsFor(at))
    setQuestion(nextQuestion(subtopic, difficulty, question)!)
    setPlace({ sections: [], attempt: NEW_ATTEMPT })
    setSpent(0)
    setResult(null)
    setCharged(null)
    window.scrollTo(0, 0)
  }

  function restart() {
    setOutcomes([])
    setSummary(false)
    ask(0)
  }

  if (summary) return <Summary subtopic={subtopic} difficulty={difficulty} outcomes={outcomes} onAgain={restart} />

  const chargeNote = (index: number) =>
    charged?.index === index && charged.points > 0 && <p className="muted">על פתיחת הפתרון ירדו {formatPoints(charged.points)} נקודות. תשובות נכונות יחזירו אותן.</p>

  const last = outcomes.length >= ROUND_LENGTH
  return (
    <>
      <p className="muted">
        שאלה {result ? outcomes.length : outcomes.length + 1} מתוך {ROUND_LENGTH}
      </p>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      {concepts[0] ? (
        <Concept
          key={concepts[0].id}
          item={concepts[0]}
          skins={skins}
          onward={() => {
            setConcepts(concepts.slice(1))
            window.scrollTo(0, 0)
          }}
        />
      ) : (
        <SectionedQuestion
          key={`${question.templateId}/${question.seed}`}
          mission={mission}
          from="practice"
          seed={question.seed}
          skins={skins}
          start={place}
          onPlace={setPlace}
          onSection={(index, { shown }) => shown && charge(index)}
          onReveal={charge}
          onFinish={finish}
          leaving={() => ({
            title: 'לצאת באמצע השאלה?',
            text: ['הנקודות על השאלה ניתנות רק בסופה. אם תצאו עכשיו לא תקבלו אותן.', 'השאלה מחכה לכם כל עוד האתר פתוח. אם תסגרו אותו, תתחילו שאלה חדשה.'],
          })}
          note={({ now, next, attempt }) => {
            if (attempt.wrong.length >= TRIES) return 'נגמרו הניסיונות לנקודות בסעיף הזה. אפשר להמשיך לנסות, או לראות את הפתרון.'
            const have = practiceHalves(progress)[difficulty] ?? 0
            const gained = practicePoints(difficulty, have + next * 2) - practicePoints(difficulty, have + now * 2)
            if (gained === 0) return 'את הנקודות כאן כבר קיבלתם. עכשיו משחקים בשביל הפיזיקה.'
            return `תשובה נכונה עכשיו שווה ${formatPoints(gained)} נקודות, בסוף השאלה.${isHalf(attempt) ? '' : ' רמז או טעות מורידים חצי.'}`
          }}
          solutionNote={(index) => {
            const cost = solutionCost(index)
            return cost > 0 ? `פתיחת הפתרון תוריד ${formatPoints(cost)} נקודות.` : null
          }}
          aside={chargeNote}
          after={
            result && (
              <>
                <p className="ask">
                  פתרתם {result.solved} מתוך {parts.length} סעיפים.
                </p>
                {result.won ? (
                  <RewardNote reward={result.reward} />
                ) : (
                  result.reward.points > 0 && <p>קיבלתם {formatPoints(result.reward.points)} נקודות.</p>
                )}
                {chargeNote(parts.length - 1)}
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
            )
          }
        />
      )}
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
  const levels = openLevels(levelsOf(subtopic), profile.progress[subtopic.id])
  const after = afterRound(subtopic.id, difficulty, wins, levels)
  // לא שולחים לנושא שעוד סגור בציר הלימוד של הכיתה
  const next = after && (after.path.split('/')[1] === subtopic.id || isStudied(plan, after.path.split('/')[1]!, dayOf())) ? after : null
  // מי שבא להתחזק והצליח ברוב השאלות, מוכן לחזור לסיפור
  const ready = storyShown(plan) && wins > ROUND_LENGTH / 2 && currentMission(profile.progress)?.subtopicId === subtopic.id
  return (
    <section>
      <h2>סיימתם סבב!</h2>
      <p className="ask">
        הצלחתם ב־{wins} מתוך {outcomes.length} שאלות{points > 0 ? `, ו־${formatPoints(points)} נקודות חדשות` : points < 0 ? `, וירדו ${formatPoints(-points)} נקודות על פתיחת פתרונות` : ''}.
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
        {levels.length > 1 && (
          <a className="button quiet" href={`#/practice/${subtopic.id}`}>
            לבחור רמה
          </a>
        )}
        <a className="button quiet" href="#/practice">
          לכל הנושאים
        </a>
      </div>
    </section>
  )
}
