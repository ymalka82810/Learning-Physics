import { useState, type ReactNode } from 'react'
import './play.css'

/*
 * דמויות מפורסמות מהפיזיקה והמתמטיקה, כל אחת עם מה שהיא מוכרת בגללו.
 * מצוירות בקו, כמו שרבוט בשולי מחברת. הרגליים בנקודה y=56.
 */
const people: Record<string, ReactNode> = {
  // ניוטון: תפוח נופל לו על הראש
  newton: (
    <>
      <path className="coat blue" d="M13 30c-2 6-4 12-5 18h24c-1-6-3-12-5-18z" />
      <path className="hair grey" d="M12 29c-5-1-5-6-3-8-3-5 1-10 5-9 3-5 10-5 12 0 4-1 8 4 5 9 2 2 2 7-3 8l-2-7H14z" />
      <circle className="face" cx="20" cy="21" r="7" />
      <path d="M17 20v1M23 20v1M17 25q3 2 6 0" />
      <g className="falling">
        <path className="apple" d="M20-2c-3-2-6 0-5 3s3 5 5 4c2 1 4-1 5-4s-2-5-5-3z" />
      </g>
    </>
  ),
  // איינשטיין: שיער פרוע ולשון בחוץ
  einstein: (
    <>
      <path className="coat brown" d="M13 30l-4 18h22l-4-18z" />
      <path className="hair white" d="M13 25l-8 1 5-4-6-4 7-1-4-7 8 3 0-8 5 6 4-7 2 8 7-4-3 8 8 1-6 4 6 5-8-1z" />
      <circle className="face" cx="20" cy="21" r="7.5" />
      <path d="M16.5 19.5v1M23.5 19.5v1" />
      <path className="hair grey" d="M14 24q6-3 12 0-6 1-12 0z" />
      <path className="tongue" d="M18 26q2 7 4 0z" />
      <text className="says" x="33" y="12">E=mc²</text>
    </>
  ),
  // ארכימדס: ״תנו לי נקודת משען ואזיז את העולם״
  archimedes: (
    <>
      <path className="coat white" d="M13 29l-4 19h22l-4-19z" />
      <path d="M15 30l10 17" />
      <circle className="face" cx="20" cy="20" r="7" />
      <path className="hair grey" d="M13 19c-1-9 15-9 14 0l-3-4h-8zM14 24c0 10 12 10 12 0-3 3-9 3-12 0z" />
      <path d="M17 19v1M23 19v1" />
      <g className="lever">
        <path d="M24 38l26-6" />
        <circle className="globe" cx="47" cy="27" r="5" />
      </g>
      <path d="M38 36l-3 6h6z" />
    </>
  ),
  // גלילאו: שני כדורים, כבד וקל, נופלים יחד
  galileo: (
    <>
      <path className="coat dark" d="M13 29l-5 19h24l-5-19z" />
      <circle className="face" cx="20" cy="20" r="7" />
      <path className="hair brown" d="M13 17c2-9 12-9 14 0-5-3-9-3-14 0zM15 24c1 12 9 12 10 0-3 2-7 2-10 0z" />
      <path d="M17 20v1M23 20v1M26 34l12-4" />
      <g className="falling">
        <circle className="globe" cx="36" cy="33" r="4" />
        <circle className="apple" cx="45" cy="33" r="2.5" />
      </g>
    </>
  ),
  // פיתגורס: מסתובב עם משולש
  pythagoras: (
    <>
      <path className="coat green" d="M13 29l-4 19h22l-4-19z" />
      <circle className="face" cx="20" cy="20" r="7" />
      <path className="hair white" d="M12 18c3-11 13-11 16 0zM14 24c0 13 12 13 12 0-3 3-9 3-12 0z" />
      <path d="M17 20v1M23 20v1M27 35l8-3" />
      <g className="spin">
        <path className="ruler" d="M33 36V20l14 16zM33 32h4v4" />
      </g>
    </>
  ),
  // מארי קירי: מבחנה זוהרת
  curie: (
    <>
      <path className="coat dark" d="M13 29l-4 19h22l-4-19z" />
      <path className="hair brown" d="M12 20c-2-13 18-13 16 0l-2-3H14z" />
      <circle className="face" cx="20" cy="21" r="7" />
      <path d="M17 20v1M23 20v1M17 25q3 2 6 0" />
      <path className="globe" d="M34 26v6l-5 10h15l-5-10v-6z" />
    </>
  ),
  // קפלר: כוכב לכת במסלול אליפטי
  kepler: (
    <>
      <path className="coat brown" d="M13 29l-4 19h22l-4-19z" />
      <circle className="face" cx="20" cy="20" r="7" />
      <path className="hair brown" d="M13 17c2-9 12-9 14 0-5-3-9-3-14 0zM16 25q4 7 8 0z" />
      <path d="M17 20v1M23 20v1" />
      <ellipse cx="40" cy="28" rx="12" ry="7" fill="none" />
      <circle className="apple" cx="35" cy="28" r="3" />
      <circle className="globe" cx="51" cy="27" r="2.5" />
    </>
  ),
  // הוק: קפיץ
  hooke: (
    <>
      <path className="coat green" d="M13 29l-4 19h22l-4-19z" />
      <circle className="face" cx="20" cy="20" r="7" />
      <path className="hair grey" d="M13 19c-2-11 16-11 14 0l-3-4h-8z" />
      <path d="M17 20v1M23 20v1M26 34h9M35 8h12M41 8v4l-5 2 10 4-10 4 10 4-5 2v4" fill="none" />
      <rect className="coat blue" x="35" y="32" width="12" height="9" />
    </>
  ),
}

const names = Object.keys(people)

export function Figure({ who }: { who: string }) {
  return (
    <svg viewBox="-2 -6 56 64" className="figure">
      <g className="legs">
        <path d="M17 48l-2 8h-4" />
        <path d="M23 48l2 8h4" />
      </g>
      {people[who]}
    </svg>
  )
}

/** רצועה שמתרוצצות בה כמה דמויות, שונות בכל פעם שהיא נפתחת. */
export function Scientists({ count = 2 }: { count?: number }) {
  const [cast] = useState(() => [...names].sort(() => Math.random() - 0.5).slice(0, count))
  return (
    <div className="scientists" dir="ltr" aria-hidden="true">
      {cast.map((who, i) => (
        <div key={who} className="runner" style={{ animationDuration: `${9 + i * 4}s`, animationDelay: `${-i * 5 - Math.random() * 4}s` }}>
          <Figure who={who} />
        </div>
      ))}
    </div>
  )
}
