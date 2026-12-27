import type { ReactNode } from 'react'
import { Doodle, type DoodleName } from '../nerdy/Doodle'
import './framed.css'

/** עמוד בסגנון האתר: הכרטיסים, הרשימות והכותרות שבתוכו מקבלים מסגרת דיו וכתב יד */
export function Framed({ children }: { children: ReactNode }) {
  return <div className="framed-page">{children}</div>
}

/** כשאין עדיין מה להראות: ציור ושורה אחת */
export function Empty({ picture, children }: { picture: DoodleName; children: ReactNode }) {
  return (
    <div className="empty-page">
      <Doodle name={picture} />
      <p>{children}</p>
    </div>
  )
}
