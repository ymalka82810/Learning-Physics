import { useEffect, useMemo, useState, useRef } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { LevelCard } from '../game/LevelCard'
import { Celebration } from '../game/Celebration'
import { withFeat } from '../game/feats'
import { activeSkins, gameState, PAID_PRACTICE, practiceHalves, rewardBetween, type GameState, type Reward, pts } from '../game/rules'
import { buildQuestion, nextQuestion } from '../questions/engine'
import { DIFFICULTY_NAMES, type Difficulty, type Question, type Subtopic } from '../questions/types'
import { errorText } from '../shared/errors'
import { Lesson } from './LessonPage'
import { OpenerCard, useOpener } from './Opener'
import { addResult, EMPTY } from './mastery'
import { levelsOf, openLevels } from './open-levels'
import { afterRound, clearRound, isWin, loadRound, NEW_ATTEMPT, ROUND_LENGTH, roundKey, saveRound, untouched, type Outcome } from './round'
import { RewardNote } from './RewardNote'
import { saveAnswer } from './save'
import { pointsStakes } from './QuestionCard'
import { SectionedQuestion, type Place, type SectionsResult } from './SectionedQuestion'
import { BackToStory } from '../story/BackToStory'
import { canPractice, dayOf, isStudied, storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { Loading } from '../nerdy/Loading'
import { currentMission, isChained, practiceMission } from '../story/story'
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
  // שאלת הניחוש באה לפני ההסבר, פעם אחת. הכתובת guess פותחת אותה שוב
  const { opener, waiting, remember, done } = useOpener(subtopicId)
  const guessing = opener !== undefined && (waiting || wanted === 'guess')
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
      {guessing ? (
        <OpenerCard
          opener={opener}
          onChoose={remember}
          onward={() => {
            done()
            location.hash = `#/practice/${subtopicId}/learn`
          }}
          onwardLabel="להסבר ולנוסחאות"
        />
      ) : learning ? (
        <Lesson
          subtopic={found.subtopic}
          footer={
            <div className="actions">
              <button className="button primary" onClick={understood}>
                הבנתי, לתרגיל
              </button>
              <BackToStory subtopicId={subtopicId} />
              {opener && (
                <a className="button quiet" href={`#/practice/${subtopicId}/guess`}>
                  לשאלת הניחוש
                </a>
              )}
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
  const { user } = useSession()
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
  // שאלה שיצאו ממנה באמצע לא ממשיכים: מתחילים שאלה חדשה. השאלות שכבר נגמרו בסבב נשארות
  const [saved] = useState(() => untouched(loadRound(key)))
  const [outcomes, setOutcomes] = useState<Outcome[]>(saved.outcomes)
  const [question, setQuestion] = useState<Question>(() => {
    const source = subtopic.templates.find((t) => t.id === saved.open?.templateId)
    return source && saved.open ? buildQuestion(source, saved.open.seed) : nextQuestion(subtopic, difficulty)!
  })
  const [place, setPlace] = useState<Place>({ sections: saved.open?.sections ?? [], attempt: saved.open ?? NEW_ATTEMPT })
  /** כמה נקודות ירדו בשאלה הזאת על פתיחת פתרונות, לפני שהיא נגמרה */
  const [result, setResult] = useState<{ won: boolean; solved: number; reward: Reward } | null>(null)
  const [summary, setSummary] = useState(saved.outcomes.length >= ROUND_LENGTH)
  const [party, setParty] = useState<{ before: GameState; after: GameState; title: string } | null>(null)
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
  const [concepts, setConcepts] = useState(() => conceptsFor(saved.outcomes.length))

  useEffect(() => {
    if (summary) return clearRound(key)
    const { templateId, seed } = question
    const { wrong, hint } = place.attempt
    saveRound(key, { outcomes, open: result ? null : { templateId, seed, wrong, hint, sections: place.sections } })
  }, [key, summary, outcomes, question, place, result])

  const finished = useRef(outcomes)
  finished.current = outcomes
  // יציאה מהמסך מוחקת את השאלה הפתוחה
  useEffect(
    () => () => {
      if (finished.current.length < ROUND_LENGTH && sessionStorage.getItem(key)) saveRound(key, { outcomes: finished.current, open: null })
    },
    [key],
  )

  const progress = session.profile.progress[subtopic.id] ?? EMPTY
  function finish({ question: section, correct: lastRight, value, hintUsed, share, solved, outcomes: done, parts: sectionAnswers }: SectionsResult) {
    const before = session.profile.progress
    const won = isWin(share)
    const answered = addResult(progress, { correct: won, difficulty, half: share < 1, share })
    const change = { before: gameState(before), after: gameState({ ...before, [subtopic.id]: answered }) }
    const gained = rewardBetween(change.before, change.after)
    // על כל שאלה יש הודעה קטנה. חגיגה שמורה לעליית רמה ולסקין
    if (gained.level !== null || gained.items.length > 0 || gained.upgrades.length > 0) setParty({ ...change, title: lastRight ? 'כל הכבוד!' : 'יש לכם משהו חדש' })
    setSaveError(null)
    setResult({ won, solved, reward: { ...gained, points: change.after.points - change.before.points } })
    setOutcomes([...outcomes, { won, points: gained.points }])
    saveAnswer({
      uid: session.user.uid,
      progress: answered,
      subtopicId: subtopic.id,
      question: section,
      value,
      correct: won,
      hintUsed,
      parts: sectionAnswers,
      feats: withFeat(before, { outcomes: done }),
    }).catch((e) => setSaveError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function ask(at = outcomes.length) {
    setConcepts(conceptsFor(at))
    // השאלה השנייה בסבב היא מתגלגלת, אם יש כזאת ברמה. בשאר מגרילים מכל הסוגים
    setQuestion(nextQuestion(subtopic, difficulty, question, at === 1 ? (t) => isChained(t.id) : undefined)!)
    setPlace({ sections: [], attempt: NEW_ATTEMPT })
    setResult(null)
    window.scrollTo(0, 0)
  }

  function restart() {
    setOutcomes([])
    setSummary(false)
    ask(0)
  }

  if (summary) return <Summary subtopic={subtopic} difficulty={difficulty} outcomes={outcomes} onAgain={restart} />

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
          onFinish={finish}
          stakes={(practiceHalves(progress)[difficulty] ?? 0) < PAID_PRACTICE * 2 ? pointsStakes('הסעיף', 'בפעם הבאה תקבלו שאלה באותו סגנון, ואז אפשר לקבל את הנקודות.') : undefined}
          leaving={() => ({
            title: 'לצאת באמצע השאלה?',
            text: ['אם תצאו עכשיו, כל ההתקדמות בשאלה הזאת תימחק.', 'כשתחזרו, תקבלו שאלה חדשה.'],
          })}
          after={
            result && (
              <>
                <p className="ask">
                  פתרתם {result.solved} מתוך {parts.length} {mission.chain ? 'תשובות' : 'סעיפים'}.
                </p>
                {result.won ? (
                  <RewardNote reward={result.reward} />
                ) : (
                  result.reward.points > 0 && <p>קיבלתם {pts(result.reward.points)}.</p>
                )}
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
        <Celebration {...party} closeLabel="להמשיך" onClose={() => setParty(null)} />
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
        הצלחתם ב־{wins} מתוך {outcomes.length} שאלות{points > 0 ? `, ו־${pts(points)} חדשות` : points < 0 ? `, וירדו ${pts(-points)} על פתיחת פתרונות` : ''}.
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
