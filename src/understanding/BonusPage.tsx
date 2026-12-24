import { useMemo, useState } from 'react'
import { bonuses } from '../../content/understanding/bonus'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins, BONUS_DIFFICULTY, formatPoints, gameState, sectionPoints, type GameState } from '../game/rules'
import { saveProgress } from '../practice/save'
import { errorText } from '../shared/errors'
import { useLeaveWarning } from '../shared/leaveGuard'
import { Apples } from '../story/Apples'
import { MAX_STARS, missions, starsOf } from '../story/story'
import { countAnswer } from '../study/activity'
import { bonusShare, EXTRA_KEY, extraOf, withBonus, type Credit } from './logic'
import { Quiz } from './Quiz'
import type { Bonus } from './types'
import { PageHead } from '../shared/PageHead'

export function BonusPage({ bonusId }: { bonusId: string }) {
  const { profile } = useSession()
  const bonus = bonuses.find((b) => b.id === bonusId)
  const anchor = missions.find((m) => m.templateId === bonus?.after)
  if (!bonus || !anchor || starsOf(profile.progress, anchor) === 0)
    return (
      <>
        <h1>{bonus ? 'שלב הבונוס עוד נעול' : 'השלב לא נמצא'}</h1>
        <p>
          {bonus && anchor && `הוא נפתח אחרי שמקבלים תפוח בשלב ״${anchor.title}״. `}
        </p>
        <a className="button" href="#/story">
          חזרה לסיפור
        </a>
      </>
    )
  return (
    <>
      <PageHead to="story" place="סיפור" note="שלב בונוס" title={bonus.title} />
      <Play bonus={bonus} />
    </>
  )
}

function Play({ bonus }: { bonus: Bonus }) {
  const session = useSession()
  const { uid } = session.user
  const { progress } = session.profile
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const [run, setRun] = useState(0)
  const [ending, setEnding] = useState<{ before: GameState; after: GameState; starsBefore: number; stars: number; shares: { before: number; after: number } } | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const key = `bonus/${uid}/${bonus.id}`
  // מי שרענן באמצע לא רואה שוב את הפתיח
  const [started, setStarted] = useState(() => sessionStorage.getItem(key) !== null)
  const stars = extraOf(progress).stages?.[bonus.id] ?? 0
  // Quiz שומר בלשונית רק אחרי שעשו בו משהו
  const [begun, setBegun] = useState(() => sessionStorage.getItem(key) !== null)
  useLeaveWarning(
    begun && !ending
      ? {
          title: 'לצאת באמצע שלב הבונוס?',
          text: ['הנקודות והתפוחים ניתנים רק אחרי השאלה האחרונה. אם תצאו עכשיו לא תקבלו אותם.', 'המקום שלכם נשמר כל עוד האתר פתוח.'],
        }
      : null,
  )

  /** אחרי השאלה האחרונה: שומרים את הניסיון הטוב ביותר */
  function finish(credits: Credit[]) {
    const old = extraOf(progress)
    const next = withBonus(old, bonus, bonusShare(credits, bonus.items.length))
    const end = {
      before: gameState(progress),
      after: gameState({ ...progress, [EXTRA_KEY]: next }),
      starsBefore: old.stages?.[bonus.id] ?? 0,
      stars: next.stages![bonus.id]!,
      shares: { before: old.sections?.[bonus.id] ?? 0, after: next.sections![bonus.id]! },
    }
    setEnding(end)
    setCelebrating(end.stars > end.starsBefore)
    saveProgress(uid, EXTRA_KEY, next).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  function again() {
    setRun(run + 1)
    setEnding(null)
    window.scrollTo(0, 0)
  }

  if (!started)
    return (
      <>
        <p className="ask">{bonus.intro}</p>
        <p>
          {bonus.items.length} שאלות, שני ניסיונות בכל אחת. עם שלושה תפוחים מקבלים {formatPoints(sectionPoints(BONUS_DIFFICULTY, 1))} נקודות.
        </p>
        {stars > 0 && (
          <p>
            <Apples count={stars} />
          </p>
        )}
        <div className="actions">
          <button className="button primary big" onClick={() => setStarted(true)}>
            מתחילים
          </button>
        </div>
      </>
    )

  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <Quiz
        key={run}
        items={bonus.items}
        storageKey={key}
        skins={skins}
        onAnswer={(_, credit) => {
          setBegun(true)
          countAnswer(uid, credit > 0)
        }}
        onDone={finish}
        end={(all) => {
          const gained = ending ? ending.after.points - ending.before.points : 0
          return (
            <section className="card result">
              <p>
                <Apples count={ending?.stars ?? stars} />
              </p>
              <p>
                עניתם נכון על {all.filter((c) => c > 0).length} מתוך {all.length} שאלות{gained > 0 ? `, וקיבלתם ${formatPoints(gained)} נקודות` : ''}.
              </p>
              <div className="actions">
                <a className="button primary" href="#/story">
                  חזרה לסיפור
                </a>
                {(ending?.stars ?? stars) < MAX_STARS && (
                  <button className="button" onClick={again}>
                    שוב, לשלושה תפוחים
                  </button>
                )}
              </div>
            </section>
          )
        }}
      />
      {ending && celebrating && (
        <Celebration
          title={ending.stars === MAX_STARS ? 'מושלם!' : 'הצלחתם!'}
          before={ending.before}
          after={ending.after}
          stars={{ before: ending.starsBefore, after: ending.stars, max: MAX_STARS }}
          stage={{ difficulty: BONUS_DIFFICULTY, ...ending.shares }}
          closeLabel="להמשיך"
          onClose={() => setCelebrating(false)}
        />
      )}
    </>
  )
}
