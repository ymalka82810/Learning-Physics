import type { ReactNode } from 'react'
import './me.css'

export const ICONS = {
  messages: 'M4 5h16v11H9l-5 4z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4M12 5V3',
  weak: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  apple: 'M12 8c-3-3-8-1-7 5 1 5 4 8 7 6 3 2 6-1 7-6 1-6-4-8-7-5zM12 8c0-2 1-4 3-5',
  skins: 'M3 16v-4l4-1 3-4h6l2 4 3 1v4zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  trend: 'M4 17l6-6 4 4 6-8M15 7h5v5',
  stats: 'M5 20V11M12 20V4M19 20v-6',
  medal: 'M8 3l4 7 4-7M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 13.5v4',
  theme: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18',
  wall: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  gravity: 'M12 4v14M7 13l5 5 5-5',
  notation: 'M5 6h14M5 12h9M5 18h14',
  class: 'M7 4h10v5a5 5 0 0 1-10 0zM12 14v6M8 20h8',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-6 8-6s8 1 8 6',
  about: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7v.5',
  privacy: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  terms: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7',
  account: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="menu-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

/** שורה בתפריט שפותחת מסך: סמל, שם, ומה יש שם עכשיו */
export function MenuRow(props: { href: string; icon: keyof typeof ICONS; name: string; value?: ReactNode; badge?: number; /** במקום מספר החדשות */ note?: string }) {
  const { href, icon, name, value, badge = 0, note } = props
  return (
    <li>
      <a className="menu-row" href={href}>
        <Icon name={icon} />
        <span className="menu-name">{name}</span>
        {badge > 0 ? <b className="menu-new">{note ?? (badge === 1 ? 'אחת חדשה' : `${badge} חדשות`)}</b> : <small>{value}</small>}
        <span className="menu-go" aria-hidden="true">
          ‹
        </span>
      </a>
    </li>
  )
}
