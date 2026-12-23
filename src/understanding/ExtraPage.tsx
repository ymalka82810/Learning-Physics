import { useMemo, useState } from 'react'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { CARDS, hasCard } from '../game/awards'
import { CardView } from '../me/AwardsPage'
import { activeSkins, EXTRA_POINTS, formatPoints, gameState, type GameState } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { saveProgress } from '../practice/save'
import { errorText } from '../shared/errors'
import { countAnswer } from '../study/activity'
import { canPractice, dayOf, type StudyPlan } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { EXTRA_KEY, extraOf, withAnswer, type Credit } from './logic'
import { Quiz } from './Quiz'
import './understanding.css'
import type { Item, Skill } from './types'

/** רק שאלות על מה שפתוח בתרגול לפי ציר הלימוד */
function useOpenSkills(plan: StudyPlan | null) {
  const { progress } = useSession().profile
  const day = dayOf()
  return skills.map((skill) => ({ ...skill, items: skill.items.filter((i) => canPractice(plan, i.subtopicId, day, progress)) }))
}

export function ExtraPage({ skillId }: { skillId?: string }) {
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  return <Loaded plan={plan} skillId={skillId} />
}

function Loaded({ plan, skillId }: { plan: StudyPlan | null; skillId?: string }) {
  const { progress } = useSession().profile
  const open = useOpenSkills(plan)
  const skill = open.find((s) => s.id === skillId)
  const answered = extraOf(progress).extra ?? {}
  if (skill && skill.items.length > 0)
    return (
      <>
        <p className="crumb">
          <a href="#/practice">תרגול</a> / <a href="#/practice/extra">תרגול השלמות</a>
        </p>
        <h1>{skill.title}</h1>
        <Practice skill={skill} />
      </>
    )
  return (
    <>
      <p className="crumb">
        <a href="#/practice">תרגול</a>
      </p>
      <h1>תרגול השלמות</h1>
      <p className="muted">
        מה שמקשה בפיזיקה לפני החישוב. כל שאלה נותנת נקודות פעם אחת: {formatPoints(EXTRA_POINTS)} בניסיון הראשון, וחצי בשני.
      </p>
      <ul className="list">
        {open.map((s) => (
          <li key={s.id}>
            {s.items.length > 0 ? (
              <a className="row" href={`#/practice/extra/${s.id}`}>
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.about}</small>
                </span>
                <small className="count">
                  {s.items.filter((i) => answered[i.id] !== undefined).length} מתוך {s.items.length}
                </small>
              </a>
            ) : (
              <span className="row muted">
                <span>{s.title}</span>
                <small>עוד לא נלמד</small>
              </span>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function Practice({ skill }: { skill: Skill }) {
  const session = useSession()
  const { uid } = session.user
  const progress = session.profile.progress
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  /** קודם השאלות שעוד לא ענו עליהן. הסדר נקבע בכניסה, ולא משתנה תוך כדי */
  const [items] = useState(() => {
    const seen = extraOf(progress).extra ?? {}
    return [...skill.items].sort((a, b) => Number(seen[a.id] !== undefined) - Number(seen[b.id] !== undefined))
  })
  const card = CARDS.find((c) => c.skillId === skill.id)
  const [round, setRound] = useState(0)
  const [party, setParty] = useState<{ before: GameState; after: GameState } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  function answer(item: Item, credit: Credit) {
    countAnswer(uid, credit > 0)
    const old = extraOf(progress)
    const next = withAnswer(old, item.id, credit)
    if (next === old) return
    const change = { before: gameState(progress), after: gameState({ ...progress, [EXTRA_KEY]: next }) }
    if (change.after.level > change.before.level) setParty(change)
    saveProgress(uid, EXTRA_KEY, next).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <Quiz
        key={round}
        items={items}
        storageKey={`extra/${uid}/${skill.id}`}
        skins={skins}
        onAnswer={answer}
        note={(item) => (extraOf(progress).extra?.[item.id] === undefined ? '' : 'על השאלה הזאת כבר קיבלתם את הנקודות. עכשיו לתרגול.')}
        end={(credits) => (
          <section>
            {card && hasCard(progress, card) && <CardView card={card} />}
            <p className="ask">
              עניתם נכון על {credits.filter((c) => c > 0).length} מתוך {credits.length} שאלות.
            </p>
            <div className="actions">
              <a className="button primary" href="#/practice/extra">
                לנושא אחר
              </a>
              <button className="button" onClick={() => setRound(round + 1)}>
                שוב
              </button>
            </div>
          </section>
        )}
      />
      {party && <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={() => setParty(null)} />}
    </>
  )
}
