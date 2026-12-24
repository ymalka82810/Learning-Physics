import { useMemo, useState } from 'react'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins, formatPoints, gameState, sectionPoints, type GameState } from '../game/rules'
import { NerdyNote } from '../nerdy/NerdyNote'
import { addResult, countTry } from '../practice/mastery'
import { clearRound, isHalf, loadRound, saveRound } from '../practice/round'
import { saveAnswer, saveProgress } from '../practice/save'
import { SectionedQuestion, type Place, type SectionsResult } from '../practice/SectionedQuestion'
import { errorText } from '../shared/errors'
import { Apples } from './Apples'
import { useConceptStep } from './ConceptStep'
import type { Mission } from './mission'
import { finishedChapter, isCurrent, MAX_STARS, missions, missionTemplate, savedShare, sectionStars, starsOf } from './story'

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
 * ההתקדמות נשמרת בסוף הסעיף האחרון, והמקום באמצע נשמר בלשונית.
 */
export function Sections({ mission, run, seed, onAgain }: { mission: Mission; /** מספר הניסיון, מ־0 */ run: number; seed: number; onAgain: () => void }) {
  const session = useSession()
  const { subtopicId, templateId } = mission
  const { parts } = mission.sections!
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const { difficulty } = useMemo(() => missionTemplate(mission), [mission])
  const key = `story/${session.user.uid}/${templateId}`
  const [start] = useState<Place | undefined>(() => {
    const saved = loadRound(key)
    return isCurrent(saved) && saved.open.run === run ? { sections: saved.outcomes, attempt: { wrong: saved.open.wrong, hint: saved.open.hint } } : undefined
  })
  const step = useConceptStep(mission)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const keep = ({ sections, attempt }: Place) =>
    saveRound(key, { outcomes: sections, open: { templateId, seed, run, ...attempt } })

  const before = session.profile.progress
  const best = savedShare(before, mission)

  /** הנקודות על השלב אם נפתרו בו כך וכך סעיפים, בלי לרדת ממה שכבר יש */
  const pointsWith = (reached: number) => sectionPoints(difficulty, Math.max(best, reached))

  /** הניסיון נספר כבר בסעיף הראשון, כדי שמי שראה פתרון ויצא יקבל בחזרה מספרים אחרים */
  function count(index: number) {
    if (index > 0) return
    saveProgress(session.user.uid, subtopicId, countTry(before[subtopicId], templateId, run)).catch((e) =>
      setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`),
    )
  }

  function finish({ question, value, hintUsed, share, solved, parts: sectionAnswers }: SectionsResult) {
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
    }).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  const nextMission = missions[missions.indexOf(mission) + 1]
  const actions = ending?.passed && (
    <>
      <a className="button primary" href="#/story">
        {nextMission ? 'להמשיך בסיפור' : 'לסוף הסיפור'}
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
        start={start}
        onPlace={keep}
        onSection={count}
        onFinish={finish}
        step={step}
        endOnLoss
        leaving={(started) => ({
          title: 'לצאת באמצע השלב?',
          text: [
            'הנקודות והתפוחים על השלב ניתנים רק בסופו. אם תצאו עכשיו לא תקבלו אותם.',
            `המקום שלכם נשמר כל עוד האתר פתוח. אם תסגרו אותו, השלב יתחיל מההתחלה${started ? ', עם מספרים אחרים' : ''}.`,
          ],
        })}
        solutionNote={() => 'פתיחת הפתרון: בלי נקודות על הסעיף בניסיון הזה. בניסיון חוזר יהיו מספרים אחרים, ואפשר לקבל את כולן.'}
        note={({ now, next, attempt }) => {
          const gained = pointsWith(next) - pointsWith(now)
          if (gained === 0) return 'הנקודות על הסעיף הזה לא יתווספו שוב.'
          return `תשובה נכונה עכשיו מוסיפה ${formatPoints(gained)} נקודות.${isHalf(attempt) ? '' : ' רמז או טעות מורידים חצי.'}`
        }}
        after={
          ending && (
            <section className="card result">
              <p className="ask">{ending.passed ? mission.win : mission.fail}</p>
              <p>
                <Apples count={ending.stars} />
              </p>
              <p>
                פתרתם {ending.solved} מתוך {parts.length} סעיפים{gainedTotal > 0 ? `, וקיבלתם ${formatPoints(gainedTotal)} נקודות` : ''}.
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
              {!ending.passed && <NerdyNote />}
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
