import { useState } from 'react'
import { useSession } from '../account/session'
import { isStudent } from '../game/card'
import './chat.css'
import { hasApples, useWall, WALLS, type Wall } from './wall'
import { Wallpaper } from './Wallpaper'

/** שיחה לדוגמה, כדי לראות איך הודעות נראות על כל רקע */
const SAMPLE = [
  { name: 'ניוטון', text: 'מישהו ראה את התפוח שלי?', time: '10:02' },
  { mine: true, text: 'הוא נפל. בתאוצה g, כמובן.', time: '10:03' },
  { name: 'ניוטון', text: 'רגע, אני רושם את זה.', time: '10:04' },
]

/**
 * בחירת הרקע לצ'אט הכיתה. כל אחד רואה כאן את כל הרקעים על שיחה לדוגמה, גם רקע שעוד לא זכה בו.
 * לחיצה על רקע שזכו בו גם בוחרת אותו.
 */
export function WallPage() {
  const { profile, role } = useSession()
  const [wall, setWall] = useWall(profile.awards)
  const student = isStudent(role, profile)
  // למורה מוצג בצ'אט תמיד רקע הפיזיקה, ראו ChatPage
  const used: Wall = student ? wall : 'physics'
  const [shown, setShown] = useState<Wall>(used)
  const open = (id: Wall) => id === 'physics' || (student && hasApples(profile.awards))

  function pick(id: Wall) {
    setShown(id)
    if (student && open(id)) setWall(id)
  }

  return (
    <>
      <div className="wall-preview" role="img" aria-label={`שיחה לדוגמה על רקע ${WALLS.find((w) => w.id === shown)!.name}`}>
        <Wallpaper wall={shown} />
        {SAMPLE.map((m) => (
          <div key={m.time} className="msg" data-first data-mine={m.mine}>
            <div className="msg-box">
              {m.name && <strong className="msg-name">{m.name}</strong>}
              <p>{m.text}</p>
              <small className="msg-time">{m.time}</small>
            </div>
          </div>
        ))}
      </div>
      <ul className="wall-pick">
        {WALLS.map(({ id, name }) => (
          <li key={id}>
            <button type="button" aria-pressed={shown === id} onClick={() => pick(id)}>
              <span className="wall-thumb">
                <Wallpaper wall={id} />
              </span>
              <strong>{name}</strong>
              <small>{id === used ? 'הרקע שלך עכשיו' : open(id) ? 'לחיצה בוחרת' : student ? 'לצפייה. נפתח ביעד השני במטע הכיתה' : 'לצפייה. פרס לתלמידים ביעד השני במטע'}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="muted">{student ? 'הרקע מופיע בצ׳אט הכיתה, ורק אצלכם במכשיר הזה.' : 'בצ׳אטים של מורה מופיע תמיד רקע הפיזיקה.'}</p>
    </>
  )
}
