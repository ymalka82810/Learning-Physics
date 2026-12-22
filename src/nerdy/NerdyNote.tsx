import { useState } from 'react'
import { nerdyNotes, pick } from '../../content/nerdy'
import { Doodle, DOODLES } from './Doodle'
import './nerdy.css'

/** הערת שוליים בכתב יד, כמו במחברת. בכל כניסה למסך מופיעה אחרת. */
export function NerdyNote() {
  const [text] = useState(() => pick(nerdyNotes))
  const [doodle] = useState(() => DOODLES[Math.floor(Math.random() * DOODLES.length)]!)
  return (
    <aside className="nerdy-note" aria-label="תזכורת פיזיקה">
      <Doodle name={doodle} />
      <span>{text}</span>
    </aside>
  )
}
