import { useState } from 'react'
import { loadingLines, pick } from '../../content/nerdy'
import './nerdy.css'

/** טעינה קצרה בתוך מסך: תפוח שנופל וקופץ, ומשפט חנוני. */
export function Loading() {
  const [line] = useState(() => pick(loadingLines))
  return (
    <p className="loading" role="status">
      <svg viewBox="0 0 40 64" aria-hidden="true">
        <path d="M4 60h32" />
        <g className="loading-apple">
          <path className="apple" d="M20 12c-7-5-13 0-12 7 1 6 6 11 12 8 6 3 11-2 12-8 1-7-5-12-12-7z" />
          <path d="M20 12c0-4 2-6 5-7" />
        </g>
      </svg>
      <span>{line}…</span>
    </p>
  )
}
