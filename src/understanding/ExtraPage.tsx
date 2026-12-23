import { useState } from 'react'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { EXTRA_POINTS, formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { dayOf, isStudied, type StudyPlan } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { extraOf } from './logic'
import { Run } from './Run'
import './understanding.css'
import type { Skill } from './types'
import { PageHead } from '../shared/PageHead'

/** רק שאלות על מה שפתוח לכיתה. סוג שאין בו אף שאלה כזאת לא מופיע */
function openSkills(plan: StudyPlan | null) {
  const day = dayOf()
  return skills.map((skill) => ({ ...skill, items: skill.items.filter((i) => isStudied(plan, i.subtopicId, day)) })).filter((skill) => skill.items.length > 0)
}

export function ExtraPage({ skillId }: { skillId?: string }) {
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  return <Loaded plan={plan} skillId={skillId} />
}

function Loaded({ plan, skillId }: { plan: StudyPlan | null; skillId?: string }) {
  const { progress } = useSession().profile
  const open = openSkills(plan)
  const skill = open.find((s) => s.id === skillId)
  const answered = extraOf(progress).extra ?? {}
  if (skill)
    return (
      <>
        <PageHead to="practice/types" place="שאלות הבנה" note="שאלות הבנה" title={skill.title} />
        <Practice key={skill.id} skill={skill} />
      </>
    )
  return (
    <>
      <PageHead to="practice" place="תרגול" title="שאלות הבנה" />
      <p className="muted">
        מה שמקשה בפיזיקה לפני החישוב. כל שאלה נותנת נקודות פעם אחת: {formatPoints(EXTRA_POINTS)} בניסיון הראשון, וחצי בשני.
      </p>
      {open.length === 0 && <p>עוד לא נפתחו נושאים בכיתה.</p>}
      <ul className="list">
        {open.map((s) => (
          <li key={s.id}>
            <a className="row" href={`#/practice/types/${s.id}`}>
              <span>
                <strong>{s.title}</strong>
                <small>{s.about}</small>
              </span>
              <small className="count">
                {s.items.filter((i) => answered[i.id] !== undefined).length} מתוך {s.items.length}
              </small>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

function Practice({ skill }: { skill: Skill }) {
  const session = useSession()
  /** קודם השאלות שעוד לא ענו עליהן. הסדר נקבע בכניסה, ולא משתנה תוך כדי */
  const [items] = useState(() => {
    const seen = extraOf(session.profile.progress).extra ?? {}
    return [...skill.items].sort((a, b) => Number(seen[a.id] !== undefined) - Number(seen[b.id] !== undefined))
  })
  return (
    <Run
      items={items}
      storageKey={`extra/${session.user.uid}/${skill.id}`}
      end={(_, again) => (
        <div className="actions">
          <a className="button primary" href="#/practice/types">
            לנושא אחר
          </a>
          <button className="button" onClick={again}>
            שוב
          </button>
        </div>
      )}
    />
  )
}
