import { useEffect, useMemo, useState } from 'react'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, type GameState } from '../game/rules'
import { withFeat } from '../game/feats'
import { NerdyNote } from '../nerdy/NerdyNote'
import { addResult, countTry } from '../practice/mastery'
import { clearRound, isHalf, saveRound } from '../practice/round'
import { saveAnswer, saveProgress } from '../practice/save'
import { pointsStakes } from '../practice/QuestionCard'
import { SectionedQuestion, type Place, type SectionsResult } from '../practice/SectionedQuestion'
import { errorText } from '../shared/errors'
import { Apples } from './Apples'
import { useConceptStep } from './ConceptStep'
import type { Mission } from './mission'
import { finishedChapter, mainMissions, MAX_STARS, missionTemplate, savedShare, sectionStars, starsOf } from './story'
import { worldOf } from './world'

interface Ending {
  passed: boolean
  /** כמה סעיפים נפתרו */
  solved: number
  starsBefore: number
  stars: number
  before: GameState
  after: GameState
  /** החלק מנקודות השלב לפני ואחרי */
  shares: { before: number; after: number }
  chapterDone: string | null
}

/**
 * שלב עם סעיפים. לכל סעיף שני ניסיונות, ואחרי שהוא נגמר רואים את הפתרון וממשיכים.
 * ההתקדמות נשמרת בסוף הסעיף האחרון, ומי שיוצא באמצע מתחיל מההתחלה.
 */
export function Sections({ mission, run, seed, onAgain }: { mission: Mission; /** מספר הניסיון, מ־0 */ run: number; seed: number; onAgain: () => void }) {
  const session = useSession()
  const { subtopicId, templateId } = mission
  const { parts } = mission.sections!
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const { difficulty } = useMemo(() => missionTemplate(mission), [mission])
  const key = `story/${session.user.uid}/${templateId}`
  // מי שיוצא באמצע מאבד הכול, גם אחרי רענון. לכן המקום לא משוחזר, ונמחק ביציאה
  useEffect(() => () => clearRound(key), [key])
  const step = useConceptStep(mission)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  /** המקום נרשם כדי שקישור עזרה לא יפתח את הפתרון של שאלה שעוד פתוחה */
  const keep = ({ sections, attempt }: Place) => {
    saveRound(key, { outcomes: sections, open: { templateId, seed, run, ...attempt } })
    // גם רמז או טעות סופרים ניסיון, כדי שיציאה וחזרה לא ימחקו אותם עם אותם מספרים
    if (sections.length === 0 && isHalf(attempt)) count(0)
  }

  const before = session.profile.progress
  const best = savedShare(before, mission)


  /** הניסיון נספר כבר בסעיף הראשון, כדי שמי שראה פתרון ויצא יקבל בחזרה מספרים אחרים */
  function count(index: number) {
    if (index > 0) return
    saveProgress(session.user.uid, subtopicId, countTry(before[subtopicId], templateId, run)).catch((e) =>
      setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`),
    )
  }

  function finish({ question, value, hintUsed, share, solved, outcomes, parts: sectionAnswers }: SectionsResult) {
    clearRound(key)
    const earned = sectionStars(difficulty, share)
    const starsBefore = starsOf(before, mission)
    const stars = Math.max(starsBefore, earned)
    const passed = earned > 0
    const old = countTry(before[subtopicId], templateId, run)
    const progress = addResult(old, { correct: passed, difficulty, half: share < 1, story: true })
    progress.sections = { ...old.sections, [templateId]: Math.max(best, share) }
    if (stars > 0) progress.stages = { ...old.stages, [templateId]: stars }
    const all = { ...before, [subtopicId]: progress }
    setEnding({ passed, solved, starsBefore, stars, before: gameState(before), after: gameState(all), shares: { before: best, after: savedShare(all, mission) }, chapterDone: finishedChapter(before, all)?.title ?? null })
    setCelebrating(passed)
    saveAnswer({
      uid: session.user.uid,
      progress,
      subtopicId,
      question,
      value,
      correct: passed,
      hintUsed,
      parts: sectionAnswers,
      feats: withFeat(before, { outcomes, stage: { mission, stars: earned, run } }),
    }).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  const world = worldOf(templateId)
  const nextMission = mainMissions[mainMissions.indexOf(mission) + 1]
  const actions = ending?.passed && (
    <>
      <a className="button primary" href={`#/${world?.path ?? 'story'}`}>
        {world ? `חזרה ל${world.name}` : nextMission ? 'להמשיך בסיפור' : 'לסוף הסיפור'}
      </a>
      {ending.stars < MAX_STARS && (
        <button className="button" onClick={onAgain}>
          שוב, לשלושה תפוחים
        </button>
      )}
    </>
  )
  const gainedTotal = ending ? ending.after.points - ending.before.points : 0

  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <SectionedQuestion
        mission={mission}
        from="story"
        seed={seed}
        skins={skins}
        onPlace={keep}
        onSection={count}
        onFinish={finish}
        step={step}
        endOnLoss
        stakes={best < 1 ? pointsStakes('הסעיף', 'בניסיון חוזר תקבלו שאלה באותו סגנון עם מספרים אחרים, ואז אפשר לקבל את הנקודות.') : undefined}
        leaving={(started) => ({
          title: 'לצאת באמצע השלב?',
          text: [
            'אם תצאו עכשיו, כל ההתקדמות בשלב תימחק.',
            `כשתחזרו, השלב יתחיל מההתחלה${started ? ', עם מספרים אחרים' : ''}.`,
          ],
        })}
        after={
          ending && (
            <section className="card result">
              <p className="ask">{ending.passed ? mission.win : mission.fail}</p>
              <p>
                <Apples count={ending.stars} />
              </p>
              <p>
                פתרתם {ending.solved} מתוך {parts.length} {mission.chain ? 'תשובות' : 'סעיפים'}{gainedTotal > 0 ? `, וקיבלתם ${formatPoints(gainedTotal)} נקודות` : ''}.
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
              {!ending.passed && <NerdyNote failed />}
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
          stage={{ difficulty, ...ending.shares }}
          text={mission.win}
          story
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
