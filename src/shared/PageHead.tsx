import './pagehead.css'
import { goBack } from './router'

/**
 * כפתור החזרה של כל המסכים. to הוא הכתובת אחרי #/, ו־place אומר לקורא מסך לאן חוזרים.
 * came: מסך שמגיעים אליו מכמה מקומות. חוזרים למקום שממנו באו, ו־to רק אם נפתח ישר.
 */
export function BackButton({ to, place, came }: { to: string; place?: string; came?: boolean }) {
  return (
    <a
      className="back"
      href={`#/${to}`}
      aria-label={place && !came ? `חזרה: ${place}` : 'חזרה'}
      onClick={(e) => goBack(to, came) && e.preventDefault()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 12.4c5-.7 10-.6 15.4-.3M13.2 5.8c1.8 2.3 3.9 4.4 6.4 6.3-2.6 1.6-4.8 3.6-6.6 6.1" />
      </svg>
    </a>
  )
}

/** ראש של מסך פנימי: חזרה, הכותרת, ומעליה באיזה חלק נמצאים */
export function PageHead({ to, place, note, title, came }: { to: string; place?: string; note?: string; title: string; came?: boolean }) {
  return (
    <header className="page-head">
      <BackButton to={to} place={place} came={came} />
      <div>
        {note && <small>{note}</small>}
        <h1>{title}</h1>
      </div>
    </header>
  )
}
