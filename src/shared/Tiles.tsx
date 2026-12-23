import type { ReactNode } from 'react'
import { Badge } from './Tabs'
import './tiles.css'

/** שתי משבצות גדולות לבחירה, זו לצד זו */
export function Tiles({ children }: { children: ReactNode }) {
  return <div className="tiles">{children}</div>
}

export function Tile({ href, name, picture, badge = 0, children }: { href: string; name: string; picture: ReactNode; badge?: number; children: ReactNode }) {
  return (
    <a className="tile" href={href}>
      {picture}
      <strong>{name}</strong>
      <small>{children}</small>
      <Badge count={badge} />
    </a>
  )
}
