import { useState } from 'react'
import type { StudyPlan } from '../study/plan'
import { nextFail, nextNote } from './bag'
import { Doodle, DOODLES, type DoodleName } from './Doodle'
import './nerdy.css'

let last: DoodleName | undefined
/** ציור אקראי, אבל לא זה שהוצג הרגע */
function nextDoodle() {
  const others = DOODLES.filter((name) => name !== last)
  last = others[Math.floor(Math.random() * others.length)]!
  return last
}

/** הערת שוליים בכתב יד, כמו במחברת. בכל כניסה למסך מופיעה אחרת. failed: אחרי ניסיון שלא הצליח, משפט מעודד. */
export function NerdyNote({ failed, plan }: { failed?: boolean; plan?: StudyPlan | null }) {
  const [text] = useState(() => (failed ? nextFail() : nextNote(plan)))
  const [doodle] = useState(nextDoodle)
  return (
    <aside className="nerdy-note" aria-label="תזכורת פיזיקה">
      <Doodle name={doodle} />
      <span>{text}</span>
    </aside>
  )
}
