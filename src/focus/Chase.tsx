import './focus.css'

/** ניוטון רץ אחרי תפוח מקפץ, מצד לצד. בקצה שניהם מסתובבים וחוזרים. */
export function Chase() {
  return (
    <div className="chase" dir="ltr" aria-hidden="true">
      <svg viewBox="0 0 100 40">
        <g className="chase-body">
          <path className="leg back" d="M22 27l-1 6 1 5h4" />
          <path className="leg" d="M22 27l1 6-1 5h4" />
          <path className="coat" d="M20 16c-3 4-5 9-8 13l14-1c1-5 1-9-1-12z" />
          <path d="M24 19l10-3m-10 5l9 1" />
          <path className="wig" d="M17 15c-4 0-5-4-3-6-2-4 2-8 5-6 2-3 8-3 9 1l-4 3-1 8z" />
          <path className="face" d="M22 6c4-2 8 0 8 4s-2 6-5 6-5-2-4-5z" />
          <path d="M27 9v1M30 10l2 1-2 1" />
        </g>
        <g className="chase-hop">
          <path className="apple" d="M70 9c-5-4-9 0-8 5 1 4 4 7 8 5 4 2 7-1 8-5 1-5-3-9-8-5z" />
          <path d="M70 9c0-3 1-4 3-5" />
        </g>
      </svg>
    </div>
  )
}
