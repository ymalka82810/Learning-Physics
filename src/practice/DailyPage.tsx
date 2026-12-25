import { useEffect, useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { LevelCard } from '../game/LevelCard'
import { streakOf } from '../game/awards'
import { activeSkins, dailyPoints, formatPoints, gameState, rewardBetween, type GameState, type Reward } from '../game/rules'
import { withFeat } from '../game/feats'
import { Loading } from '../nerdy/Loading'
import { buildQuestion } from '../questions/engine'
import { siteHelp } from '../help/help'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import type { Daily } from '../shared/types'
import { dayOf } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { drawDaily, reviewDay } from './daily'
import { addResult } from './mastery'
import { pointsStakes, QuestionCard, type Finish } from './QuestionCard'
import { RewardNote } from './RewardNote'
import { clearRound, loadRound, NEW_ATTEMPT, saveRound, type Attempt } from './round'
import { saveAnswer } from './save'
import { PageHead } from '../shared/PageHead'

/** החזרה היומית: שלוש שאלות משלושה נושאים שהכיתה למדה, פעם ביום. */
export function DailyPage() {
  const plan = useStudyPlan()
  const { user, profile } = useSession()
  // נקבע בכניסה, כדי שחצות או שינוי בציר לא יחליפו שאלה באמצע
  const [opened] = useState(() => dayOf())
  const day = reviewDay(opened, profile.daily, dayOf())
  const [daily, setDaily] = useState<Daily | null>(null)
  const fresh = useMemo<Daily | null>(() => {
    if (plan === undefined) return null
    if (profile.daily?.day === day) return profile.daily
    const streak = streakOf(profile.daily, day)
    return { day, questions: drawDaily(user.uid, day, plan), results: [], ...(streak > 0 && { streak }) }
  }, [plan, profile.daily, day, user.uid])
  // מה שנענה בינתיים בלשונית או במכשיר אחר כבר שמור, ולא עונים עליו שוב
  const own = daily?.day === day ? daily : null
  const now = own && fresh && fresh.results.length > own.results.length ? fresh : (own ?? fresh)
  useEffect(() => {
    if (!own && fresh) setDaily(fresh)
  }, [own, fresh])

  return (
    <>
      <PageHead to="practice" place="תרגול" title="החזרה היומית" />
      {now && streakOf(now, day) > 1 && <p className="streak"><strong>{streakOf(now, day)} ימים ברצף</strong></p>}
      {!now ? (
        <Loading />
      ) : now.questions.length === 0 ? (
        <p>עוד לא נפתחו נושאים בכיתה. אחרי שייפתחו, תחכה כאן חזרה חדשה בכל יום.</p>
      ) : (
        <Questions key={day} daily={now} onChange={setDaily} />
      )}
    </>
  )
}

function Questions({ daily, onChange }: { daily: Daily; onChange: (daily: Daily) => void }) {
  const session = useSession()
  const { uid } = session.user
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  /** השאלה שמוצגת. נשארת במקומה גם אחרי התשובה, עד שממשיכים */
  const [at, setAt] = useState(daily.results.length)
  const total = daily.questions.length
  if (at >= total) return <Summary daily={daily} />
  return (
    <DailyQuestionView
      key={at}
      daily={daily}
      at={at}
      uid={uid}
      skins={skins}
      onChange={onChange}
      onNext={() => {
        setAt(at + 1)
        window.scrollTo(0, 0)
      }}
    />
  )
}

function DailyQuestionView(props: {
  daily: Daily
  at: number
  uid: string
  skins: ReturnType<typeof activeSkins>
  onChange: (daily: Daily) => void
  onNext: () => void
}) {
  const { daily, at, uid, skins, onChange, onNext } = props
  const { profile } = useSession()
  const { subtopicId, templateId, seed } = daily.questions[at]!
  const { subtopic } = findSubtopic(subtopicId)!
  const question = useMemo(() => buildQuestion(subtopic.templates.find((t) => t.id === templateId)!, seed), [subtopic, templateId, seed])
  // רענון באמצע שאלה לא מחזיר את הניסיונות
  const key = `daily/${uid}/${daily.day}/${at}`
  const [attempt, setAttempt] = useState<Attempt>(() => loadRound(key).open ?? NEW_ATTEMPT)
  const [reward, setReward] = useState<Reward | null>(null)
  const [party, setParty] = useState<{ before: GameState; after: GameState } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const total = daily.questions.length
  const finished = daily.results.length > at
  useLeaveWarning(
    !finished && (at > 0 || attempt.wrong.length > 0 || attempt.hint)
      ? { title: 'לצאת מהחזרה היומית?', text: ['עוד לא סיימתם, ועל שאלה שלא עניתם אין נקודות.', 'אפשר לחזור ולהמשיך עד סוף היום. מחר תהיה חזרה חדשה.'] }
      : null,
  )

  useEffect(() => {
    if (finished) clearRound(key)
    else saveRound(key, { outcomes: [], open: { templateId, seed, wrong: attempt.wrong, hint: attempt.hint } })
  }, [key, finished, attempt, templateId, seed])

  function finish({ value, correct, half, units }: Finish) {
    if (finished) return
    const before = profile.progress
    const progress = addResult(before[subtopicId], { correct, difficulty: question.difficulty, half, daily: true })
    const change = { before: gameState(before), after: gameState({ ...before, [subtopicId]: progress }) }
    const gained = rewardBetween(change.before, change.after)
    if (gained.level !== null || gained.items.length > 0 || gained.upgrades.length > 0) setParty(change)
    if (correct) setReward(gained)
    const next = { ...daily, results: [...daily.results, correct ? (half ? 1 : 2) : 0] }
    onChange(next)
    saveAnswer({ uid, progress, subtopicId, question, value, correct, hintUsed: attempt.hint, daily: next, feats: withFeat(before, { outcomes: [{ won: correct, points: correct ? (half ? 0.5 : 1) : 0, hint: attempt.hint, units }] }) }).catch((e) =>
      setSaveError(`התשובה לא נשמרה. ${errorText(e) ?? ''}`),
    )
  }

  return (
    <>
      <div className="round">
        <small>
          שאלה {at + 1} מתוך {total}: {subtopic.title}
        </small>
        <span className="meter">
          <i style={{ width: `${(daily.results.length / total) * 100}%` }} />
        </span>
      </div>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <QuestionCard
        question={question}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={setAttempt}
        onFinish={finish}
        stakes={pointsStakes('השאלה', 'מחר תהיה חזרה חדשה עם שאלות נוספות.')}
        help={siteHelp('single', subtopicId, question)}
        after={
          <>
            {reward && <RewardNote reward={reward} />}
            <div className="actions">
              <button className="button primary" onClick={onNext}>
                {at + 1 < total ? 'לשאלה הבאה' : 'לסיכום'}
              </button>
            </div>
          </>
        }
      />
      {party && <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={() => setParty(null)} />}
    </>
  )
}

const RESULTS = ['לא נפתר', 'נכון, עם עזרה', 'נכון']

function Summary({ daily }: { daily: Daily }) {
  const { profile } = useSession()
  const points = dailyPoints(daily.results.reduce((a, b) => a + b, 0))
  return (
    <section>
      <p className="ask">סיימתם את החזרה להיום, וקיבלתם {formatPoints(points)} נקודות. מחר מחכות שאלות חדשות.</p>
      <ul className="list">
        {daily.questions.map((q, i) => (
          <li key={i}>
            <a className="row" href={`#/practice/${q.subtopicId}/learn`}>
              <span>{findSubtopic(q.subtopicId)!.subtopic.title}</span>
              <small>{RESULTS[daily.results[i]!]}</small>
            </a>
          </li>
        ))}
      </ul>
      <LevelCard game={gameState(profile.progress)} />
      <div className="actions">
        <a className="button primary" href="#/practice">
          לכל הנושאים
        </a>
      </div>
    </section>
  )
}
