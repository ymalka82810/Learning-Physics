import { useState } from 'react'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { dayOf, isStudied, type StudyPlan } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { extraOf } from './logic'
import { Run } from './Run'
import './understanding.css'
import { Doodle, DOODLES } from '../nerdy/Doodle'
import { Empty } from '../shared/Framed'
import { Tile, Tiles } from '../shared/Tiles'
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
      {open.length === 0 && <Empty picture="atom">עוד לא נפתחו נושאים בכיתה.</Empty>}
      <Tiles compact={2}>
        {open.map((s, i) => (
          <Tile key={s.id} href={`#/practice/types/${s.id}`} name={s.title} picture={<Doodle name={DOODLES[i % DOODLES.length]!} />}>
            {s.items.filter((item) => answered[item.id] !== undefined).length} מתוך {s.items.length}
          </Tile>
        ))}
      </Tiles>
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
