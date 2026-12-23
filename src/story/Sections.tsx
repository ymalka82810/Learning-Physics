import { useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, sectionPoints, type GameState } from '../game/rules'
import { NerdyNote } from '../nerdy/NerdyNote'
import { addResult, EMPTY, markSeen } from '../practice/mastery'
import { QuestionCard, type Finish } from '../practice/QuestionCard'
import { clearRound, isHalf, loadRound, NEW_ATTEMPT, saveRound, type Attempt, type Outcome } from '../practice/round'
import { saveAnswer, saveProgress } from '../practice/save'
import { buildQuestion } from '../questions/engine'
import { errorText } from '../shared/errors'
import { Formula } from '../questions/Formula'
import { Apples } from './Apples'
import type { Mission } from './mission'
import { findings, finishedChapter, isCurrent, MAP_SEED, MAX_STARS, missions, missionTemplate, reachableStars, savedShare, sceneIsOpen, sectionCredit, sectionQuestion, sectionShare, sectionStars, starsOf } from './story'

const LETTERS = 'אבגדהוזחטי'

interface Ending {
  starsBefore: number
  stars: number
  before: GameState
  after: GameState
  chapterDone: string | null
}

/**
 * שלב עם סעיפים. לכל סעיף שני ניסיונות, ואחרי שהוא נגמר רואים את הפתרון וממשיכים.
 * ההתקדמות נשמרת בסוף הסעיף האחרון, והמקום באמצע נשמר בלשונית.
 */
export function Sections({ mission, onAgain }: { mission: Mission; onAgain: () => void }) {
  const session = useSession()
  const { subtopicId, templateId } = mission
  const { parts, intro } = mission.sections!
  const { subtopic } = findSubtopic(subtopicId)!
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const source = useMemo(() => missionTemplate(mission), [mission])
  const key = `story/${session.user.uid}/${templateId}`
  const [saved] = useState(() => loadRound(key))
  /** מה קרה בכל סעיף שנגמר */
  const [outcomes, setOutcomes] = useState<Outcome[]>(isCurrent(saved) ? saved.outcomes : [])
  const [index, setIndex] = useState(() => Math.min(outcomes.length, parts.length - 1))
  const [attempt, setAttempt] = useState<Attempt>(isCurrent(saved) ? saved.open : NEW_ATTEMPT)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const question = useMemo(() => sectionQuestion(mission, index), [mission, index])
  const opening = useMemo(() => buildQuestion({ ...source, text: intro }, MAP_SEED).text, [source, intro])

  const keep = (done: Outcome[], current: Attempt) =>
    saveRound(key, { outcomes: done, open: { templateId, seed: MAP_SEED, wrong: current.wrong, hint: current.hint } })

  const before = session.profile.progress
  const best = savedShare(before, mission)
  const solved = outcomes.filter((o) => o.won).length
  /** בשלב עם סעיפים points הוא הזיכוי על הסעיף: 1, חצי או 0 */
  const credits = outcomes.map((o) => o.points)
  const share = sectionShare(mission, credits)
  /** סעיפים שהפתרון שלהם כבר נראה. המספרים קבועים, ולכן אפשר היה להעתיק אותו */
  const seen = before[subtopicId]?.seen?.[templateId] ?? []
  const reachable = reachableStars(mission, source.difficulty, seen)

  /** הנקודות על השלב אם נפתרו בו כך וכך סעיפים, בלי לרדת ממה שכבר יש */
  const pointsWith = (reached: number) => sectionPoints(source.difficulty, Math.max(best, reached))

  function finish({ value, correct, half }: Finish) {
    const done = [...outcomes, { won: correct, points: correct ? sectionCredit(seen, index, half) : 0 }]
    setOutcomes(done)
    const old = correct ? (before[subtopicId] ?? EMPTY) : markSeen(before[subtopicId], templateId, index)
    if (done.length < parts.length) {
      // נשמר מיד, כדי שיציאה באמצע השלב לא תמחק את זה
      if (!correct) saveProgress(session.user.uid, subtopicId, old).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
      return keep(done, NEW_ATTEMPT)
    }

    clearRound(key)
    const reached = sectionShare(mission, done.map((o) => o.points))
    const earned = sectionStars(source.difficulty, reached)
    const starsBefore = starsOf(before, mission)
    const stars = Math.max(starsBefore, earned)
    const passed = earned > 0
    const progress = addResult(old, { correct: passed, difficulty: source.difficulty, half: reached < 1, story: true })
    progress.sections = { ...old.sections, [templateId]: Math.max(best, reached) }
    if (stars > 0) progress.stages = { ...old.stages, [templateId]: stars }
    const all = { ...before, [subtopicId]: progress }
    const ended = { starsBefore, stars, before: gameState(before), after: gameState(all), chapterDone: finishedChapter(before, all)?.title ?? null }
    setEnding(ended)
    setCelebrating(passed)
    saveAnswer({
      uid: session.user.uid,
      progress,
      subtopicId,
      question,
      value,
      correct: passed,
      hintUsed: attempt.hint,
    }).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function onward() {
    const next = [...outcomes]
    setIndex(next.length)
    setAttempt(NEW_ATTEMPT)
    keep(next, NEW_ATTEMPT)
    window.scrollTo(0, 0)
  }

  const answered = outcomes.length > index
  const passed = sectionStars(source.difficulty, share) > 0
  const nextMission = missions[missions.indexOf(mission) + 1]
  const actions = ending && passed && (
    <>
      <a className="button primary" href="#/">
        {nextMission ? 'להמשיך במפה' : 'לסוף המפה'}
      </a>
      {ending.stars < reachable && (
        <button className="button" onClick={onAgain}>
          {reachable === MAX_STARS ? 'שוב, לשלושה תפוחים' : 'שוב, לעוד תפוח'}
        </button>
      )}
    </>
  )
  /** מה תוסיף תשובה נכונה עכשיו: מלאה, או חצי אחרי רמז או טעות */
  const gained = pointsWith(sectionShare(mission, [...credits.slice(0, index), sectionCredit(seen, index, isHalf(attempt))])) - pointsWith(share)
  const gainedTotal = ending ? ending.after.points - ending.before.points : 0

  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <p className="ask">{opening}</p>
      <div className="round">
        <small>
          סעיף {LETTERS[index]} מתוך {parts.length} סעיפים. נפתרו {solved}.
        </small>
        <span className="meter">
          <i style={{ width: `${(outcomes.length / parts.length) * 100}%` }} />
        </span>
      </div>
      {index > 0 && (
        <section className="card">
          <strong>מה כבר מצאנו</strong>
          <ul>
            {findings(mission, question.numbers, index).map((step, i) => (
              <li key={i}>
                {LETTERS[i]}. {step.text}{' '}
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
      <QuestionCard
        key={index}
        question={question}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={(next) => {
          setAttempt(next)
          keep(outcomes, next)
        }}
        onFinish={finish}
        endOnLoss
        solutionNote={seen.includes(index) ? null : 'אחרי שרואים את הפתרון, הסעיף הזה יהיה שווה רק חצי גם בניסיון הבא.'}
        sceneOpen={sceneIsOpen(mission, outcomes.length)}
        note={gained > 0 ? `תשובה נכונה עכשיו מוסיפה ${formatPoints(gained)} נקודות.${seen.includes(index) ? ' כבר ראיתם את הפתרון של הסעיף, ולכן הוא שווה חצי.' : isHalf(attempt) ? '' : ' רמז או טעות מורידים חצי.'}` : 'הנקודות על הסעיף הזה לא יתווספו שוב.'}
        after={
          !answered ? null : !ending ? (
            <div className="actions">
              <button className="button primary" onClick={onward}>
                לסעיף הבא
              </button>
            </div>
          ) : (
            <section className="card result">
              <p className="ask">{passed ? mission.win : mission.fail}</p>
              <p>
                <Apples count={ending.stars} />
              </p>
              <p>
                פתרתם {solved} מתוך {parts.length} סעיפים{gainedTotal > 0 ? `, וקיבלתם ${formatPoints(gainedTotal)} נקודות` : ''}.
              </p>
              <div className="actions">
                {actions || (
                  <>
                    <a className="button primary" href={`#/practice/${subtopicId}/learn`}>
                      להתחזק בתרגול
                    </a>
                    <button className="button" onClick={onAgain}>
                      לנסות שוב
                    </button>
                  </>
                )}
              </div>
              {!passed && <NerdyNote />}
            </section>
          )
        }
      />
      {ending && celebrating && (
        <Celebration
          title={ending.chapterDone ? `סיימתם את ${ending.chapterDone.split(':')[0]}!` : ending.stars === MAX_STARS ? 'מושלם!' : 'הצלחתם!'}
          grand={ending.chapterDone !== null}
          before={ending.before}
          after={ending.after}
          stars={{ before: ending.starsBefore, after: ending.stars, max: MAX_STARS }}
          text={mission.win}
          actions={actions}
          closeLabel="לראות את הפתרון"
          onClose={() => {
            setCelebrating(false)
            requestAnimationFrame(() => document.querySelector('.solution')?.scrollIntoView({ block: 'start' }))
          }}
        />
      )}
    </>
  )
}
