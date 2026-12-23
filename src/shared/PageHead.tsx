import './pagehead.css'

/** כפתור החזרה של כל המסכים. to הוא הכתובת אחרי #/, ו־place אומר לקורא מסך לאן חוזרים. */
export function BackButton({ to, place }: { to: string; place?: string }) {
  return (
    <a className="back" href={`#/${to}`} aria-label={place ? `חזרה: ${place}` : 'חזרה'}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 12.4c5-.7 10-.6 15.4-.3M13.2 5.8c1.8 2.3 3.9 4.4 6.4 6.3-2.6 1.6-4.8 3.6-6.6 6.1" />
      </svg>
    </a>
  )
}

/** ראש של מסך פנימי: חזרה, הכותרת, ומעליה באיזה חלק נמצאים */
export function PageHead({ to, place, note, title }: { to: string; place?: string; note?: string; title: string }) {
  return (
    <header className="page-head">
      <BackButton to={to} place={place} />
      <div>
        {note && <small>{note}</small>}
        <h1>{title}</h1>
      </div>
    </header>
  )
}
