import type { ReactNode } from 'react'
import { written } from '../shared/notation'
import type { Chapter } from './mission'

/*
 * הציורים שעל השלבים במפה. המרכז של השלב הוא 0,0 והרדיוס שלו 50, ולכן מה שמעל y=-50 בולט מעליו.
 * באזור של המספר ובאזור של סרט התפוחים לא מציירים.
 */

const extras = {
  propeller: (
    <>
      <path fill="#e2452b" d="M-27-42q3-24 27-24t27 24q-27-13-54 0z" />
      <path fill="#ffd84a" d="M-9-47.5q1-14 9-18.5 8 4.5 9 18.5-9-2-18 0z" />
      <path d="M0-66v-9" />
      <path className="propeller" fill="#4da3e8" d="M0-75q-12-9-25-3 11 9 25 3 12 9 25 3-11-9-25-3z" />
    </>
  ),
  flask: (
    <g className="nod">
      <path fill="#fff" d="M-5-88v15l-15 23q-2 5 3 5h34q5 0 3-5L5-73v-15z" />
      <path fill="#4da3e8" stroke="none" d="M-11-62l-7 12q-2 3 2 3h32q4 0 2-3l-7-12z" />
      <path fill="none" strokeWidth="3.5" d="M-9-88H9" />
      <circle className="hop" cx="-3" cy="-54" r="2.5" fill="#fff" />
      <circle className="hop" cx="6" cy="-51" r="2" fill="#fff" />
    </g>
  ),
  glasses: (
    <g className="nod">
      <circle cx="-18" cy="-55" r="14" fill="#fff" />
      <circle cx="18" cy="-55" r="14" fill="#fff" />
      <path fill="none" strokeWidth="4" d="M-4-57q4-4 8 0M-32-57l-8 5M32-57l8 5" />
      <circle cx="-15" cy="-54" r="4" fill="#23200f" />
      <circle cx="21" cy="-54" r="4" fill="#23200f" />
    </g>
  ),
  graduate: (
    <>
      <path fill="#2d3a4a" d="M-22-62v17q22-10 44 0v-17z" />
      <path fill="#43566c" d="M-42-66L0-82l42 16L0-50z" />
      <g className="swing" style={{ transformOrigin: '36px -66px' }}>
        <path fill="none" stroke="#c98a00" strokeWidth="3" d="M0-66h36v18" />
        <path fill="#ffd84a" d="M32-49h8l2 12H30z" />
      </g>
    </>
  ),
  cloud: (
    <>
      <path className="flash" fill="#ffd84a" d="M5-66l-12 17h8l-4 13 15-18H4l7-12z" />
      <path fill="#c3d0e2" d="M-27-56c-13 0-13-17 0-17 1-15 22-18 28-6 10-8 23 0 21 10 12 0 11 13 1 13z" />
    </>
  ),
  umbrella: (
    <g className="nod">
      <path fill="none" strokeWidth="3" d="M0-80v36" />
      <path fill="#f2b632" d="M-38-56q4-28 38-28t38 28q-6-6-13 0-6-6-12 0-6-6-13 0-6-6-13 0-6-6-12 0-7-6-13 0z" />
      <path fill="#fff" d="M-13-56q2-20 13-28 11 8 13 28-6-6-13 0-6-6-13 0z" />
    </g>
  ),
  spring: (
    <g className="nod">
      <path fill="none" strokeWidth="3" d="M0-49l-9-3 18-5-18-5 18-5-9-4" />
      <circle cy="-80" r="9" fill="#e2452b" />
    </g>
  ),
  snow: (
    <>
      <path fill="#fff" d="M-43-27c-9-20 18-35 43-34s52 14 43 34c-3 8-9 6-11-1-3-6-8-5-10 0-2 6-8 5-9-1-2-7-9-7-12-1-3 5-8 4-10-1-3-6-8-5-11 1-2 6-8 6-10 0-3-5-8-3-10 1-1 5-2 5-3 2z" transform="matrix(1 0 0 0.62 0 -29)" />
      <path className="spin" fill="none" stroke="#2f8fd0" strokeWidth="3" d="M0-94v18M-8-90l16 10M8-90l-16 10" style={{ transformOrigin: '0 -85px' }} />
    </>
  ),
  woolly: (
    <>
      <path fill="#d8352a" d="M-32-44q0-36 32-36t32 36z" />
      <path fill="none" stroke="#fff" strokeWidth="4" d="M-28-59l9-7 9 7 10-7 10 7 9-7 9 7" />
      <path fill="#fff" d="M-37-50q37-13 74 0v11q-37-13-74 0z" />
      <circle className="hop" cy="-84" r="9" fill="#fff" />
    </>
  ),
  electron: (
    <g transform="rotate(-24)">
      <ellipse className="orbit" rx="66" ry="60" />
      <g className="spin" style={{ transformOrigin: '0 0' }}>
        <circle cx="63" r="7" fill="#ffd84a" />
      </g>
    </g>
  ),
  chimney: (
    <>
      <path className="smoke" fill="none" strokeWidth="3" d="M23-82c-6-6 6-9 0-16" />
      <path fill="#a9793f" d="M16-80h14v26H16z" />
      <path fill="#c4523a" d="M-48-38L0-74l48 36-7 8L0-58l-41 28z" />
    </>
  ),
  bulb: (
    <>
      <path className="flash" fill="none" stroke="#e59a0b" strokeWidth="3" d="M-24-74l-9-4M24-74l9-4M-16-90l-6-7M16-90l6-7" />
      <path fill="#ffe680" d="M-8-58c0-6-9-9-9-19 0-22 34-22 34 0 0 10-9 13-9 19z" />
      <path fill="#a8b2ba" d="M-8-58H8v11H-8z" />
      <path fill="none" d="M-5-60l-2-13 7 5 7-5-2 13" />
    </>
  ),
  balloon: (
    <g className="nod">
      <path fill="none" d="M0-49q-5-6 0-12" />
      <path fill="#7a4fc0" d="M0-61c-24-10-20-37 0-37s24 27 0 37l4 5h-8z" />
      <path fill="none" stroke="#fff" strokeWidth="3" d="M-10-81q1-8 7-9" />
    </g>
  ),
} satisfies Record<string, ReactNode>

/** לכל פרק עיטורים משלו */
const EXTRAS: Record<Chapter['land'], (keyof typeof extras)[]> = {
  road: ['propeller', 'flask', 'glasses', 'graduate'],
  storm: ['cloud', 'umbrella', 'spring'],
  snow: ['snow', 'woolly', 'electron'],
  village: ['chimney', 'bulb', 'balloon'],
  fair: ['balloon', 'propeller', 'spring'],
}

/** שני שלבים מקבלים עיטור והשלישי נשאר חלק. place הוא המקום של השלב בתוך הפרק. */
export function extraFor(land: Chapter['land'], place: number) {
  if (place % 3 === 1) return null
  const list = EXTRAS[land]
  return list[(place - Math.floor((place + 1) / 3)) % list.length]!
}

export function Extra({ name }: { name: keyof typeof extras }) {
  return (
    <svg className="extra" viewBox="-50 -50 100 100" aria-hidden="true">
      {extras[name]}
    </svg>
  )
}

/** שנתות סביב החוגה, ארוכה כל חמש, כמו במד זווית */
const ticks = Array.from({ length: 40 }, (_, i) => {
  const a = (i * Math.PI) / 20
  const at = (r: number) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`
  return `M${at(44)}L${at(i % 5 ? 39 : 35)}`
}).join('')

/** מה שכתוב על התווית: גוף במנוחה, או נעלם שעוד לא מצאו */
const TAGS = ['v = 0', 'x = ?', 'ΣF = 0']

/** שלב נעול הוא מנעול צירופים, והחוגה שלו היא מד זווית. על חלק מהמנעולים תלויה תווית, ועל חלק עכביש שהוא מטוטלת. */
export function Lock({ place }: { place: number }) {
  return (
    <svg className="lock" viewBox="-50 -50 100 100" aria-hidden="true">
      <path className="shackle-edge" d="M-24-36v-20a24 24 0 0 1 48 0v20" />
      <path className="shackle" d="M-24-36v-20a24 24 0 0 1 48 0v20" />
      <circle className="body" r="48" />
      <path className="ticks" d={ticks} />
      <path className="keyhole" d="M0 14a6 6 0 0 1 3.5 10.900L6 34H-6l2.5-9.100A6 6 0 0 1 0 14z" />
      {place % 3 === 0 && (
        <g className="tag" transform="rotate(-7 0 52)">
          <path d="M-34 42h60l10 11-10 11h-60z" />
          <circle cx="27" cy="53" r="2.5" />
          <text x="-5" y="59">{written(TAGS[(place / 3) % TAGS.length]!)}</text>
        </g>
      )}
      {place % 3 === 2 && (
        <g className="spider">
          <path d="M34 34v34M25 66l5 6-4 6M43 66l-5 6 4 6M23 73l7 2M45 73l-7 2" />
          <circle cx="34" cy="73" r="5.5" />
        </g>
      )}
    </svg>
  )
}
