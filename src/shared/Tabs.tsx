import { fillAt } from './pill'
import { go } from './router'
import { useSlidingPill } from './useSlidingPill'
import './navbar.css'
export interface Tab {
  path: string
  name: string
  current: boolean
  badge?: number
}

/**
 * מעבר בין העמודים של אותו אזור. כל עמוד הוא כתובת, ולכן גם ״אחורה״ בטלפון עובד.
 * זז כמו הסרגל התחתון: הסימון רץ אחרי האצבע, והמסך מתחלף כשמרימים אותה.
 */
export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const { bar, pill, bubble, held, said, handlers } = useSlidingPill<HTMLDivElement>({
    current: tabs.findIndex((t) => t.current),
    shape: fillAt,
    pick: (i) => go(tabs[i]!.path),
    labels: tabs.map((t) => `${t.name} ${t.badge ?? 0}`).join(),
  })
  const lit = (i: number, t: Tab) => (held === null ? t.current : held === i) || undefined

  return (
    <div ref={bar} className="tabs" role="group" aria-label={label} data-held={held !== null || undefined} {...handlers}>
      <span ref={pill} className="tabs-pill" aria-hidden="true" />
      {tabs.map((t, i) => (
        <a key={t.path} href={`#/${t.path}`} draggable={false} aria-current={t.current ? 'page' : undefined} data-lit={lit(i, t)}>
          {t.name}
          <Badge count={t.badge} />
        </a>
      ))}
      <span ref={bubble} className="nav-bubble" aria-hidden="true">
        {tabs[said]?.name}
      </span>
    </div>
  )
}

export function Badge({ count = 0 }: { count?: number }) {
  if (count === 0) return null
  return (
    <b className="badge">
      {count}
      <span className="sr"> חדשות</span>
    </b>
  )
}
