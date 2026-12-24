import { type ReactNode } from 'react'
import { pillAt } from './pill'
import { useSlidingPill } from './useSlidingPill'
import { Badge } from './Tabs'
import './navbar.css'

export interface NavTab {
  id: string
  name: string
  href: string
  picture: ReactNode
  badge: number
}

/** הסרגל התחתון. התנועה של הסימון ב־useSlidingPill. */
export function NavBar({ tabs, active }: { tabs: NavTab[]; active: string }) {
  const current = tabs.findIndex((t) => t.id === active)
  const { bar, pill, bubble, held, said, handlers } = useSlidingPill<HTMLElement>({
    current,
    shape: pillAt,
    pick: (i) => {
      window.location.hash = tabs[i]!.href
    },
  })

  return (
    <nav ref={bar} aria-label="ניווט ראשי" data-held={held !== null || undefined} {...handlers}>
      <span ref={pill} className="nav-pill" aria-hidden="true" />
      {tabs.map((t, i) => (
        <a key={t.id} href={t.href} draggable={false} aria-current={i === current ? 'page' : undefined} data-lit={i === (held ?? current) || undefined}>
          {t.picture}
          <span>{t.name}</span>
          <Badge count={t.badge} />
        </a>
      ))}
      <span ref={bubble} className="nav-bubble" aria-hidden="true">
        {tabs[said]!.name}
      </span>
    </nav>
  )
}
