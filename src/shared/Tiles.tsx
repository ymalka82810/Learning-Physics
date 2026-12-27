import type { ReactNode } from 'react'
import { Badge } from './Tabs'
import './tiles.css'

/** משבצות גדולות לבחירה, שתיים בשורה */
export function Tiles({ compact, children }: { /** משבצות קטנות, כמה בשורה */ compact?: 2 | 3; children: ReactNode }) {
  return (
    <div className="tiles" data-compact={compact}>
      {children}
    </div>
  )
}

export function Tile({ href, name, picture, badge = 0, wide, children }: { href: string; /** שורה שלמה, נמוכה יותר */ wide?: boolean; name: string; picture: ReactNode; badge?: number; children: ReactNode }) {
  return (
    <a className={wide ? 'tile wide' : 'tile'} href={href}>
      {picture}
      <strong>{name}</strong>
      <small>{children}</small>
      <Badge count={badge} />
    </a>
  )
}
