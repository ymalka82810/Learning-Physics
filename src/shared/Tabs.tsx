export interface Tab {
  path: string
  name: string
  current: boolean
  badge?: number
}

/** מעבר בין העמודים של אותו אזור. כל עמוד הוא כתובת, ולכן גם ״אחורה״ בטלפון עובד. */
export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map((t) => (
        <a key={t.path} href={`#/${t.path}`} aria-current={t.current ? 'page' : undefined}>
          {t.name}
          <Badge count={t.badge} />
        </a>
      ))}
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
