import './site.css'

/** שורה של שיחה אחת, כמו ברשימת השיחות של וואטסאפ: אות, שם, ההודעה האחרונה ומתי. */
export function TalkRow({ href, name, face = name.trim()[0], preview, time, unread }: { href: string; name: string; face?: string; preview: string; time: string; unread: boolean }) {
  return (
    <li>
      <a className="site-row" data-unread={unread || undefined} href={href}>
        <span className="site-face" aria-hidden="true">
          {face}
        </span>
        <span className="site-text">
          <strong>{name}</strong>
          <small dir="auto">{preview}</small>
        </span>
        <span className="site-meta">
          <small>{time}</small>
          {unread && <b className="menu-new">חדשה</b>}
        </span>
      </a>
    </li>
  )
}
