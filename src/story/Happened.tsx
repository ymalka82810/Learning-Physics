import type { ReactNode } from 'react'
import type { Chapter } from './mission'

/** גשם באלכסון מתחת לענן */
const rain = (x: number) => (
  <path className="rain" d={[0, 14, 28, 42].map((d) => `M${x + d} 34l-5 11`).join('')} />
)
const cloud = (x: number, y: number) => (
  <path className="cloud" d={`M${x} ${y + 20}c-12 0-12-16 1-15 0-13 21-16 25-4 9-9 24-1 19 9 10 0 9 11-1 10z`} />
)
const house = (x: number, y: number) => (
  <>
    <path className="wall" d={`M${x} ${y}v-14h20v14z`} />
    <path className="roof" d={`M${x - 4} ${y - 13}l14-12 14 12z`} />
    <path className="window" d={`M${x + 7} ${y - 9}h6v6h-6z`} />
  </>
)

/** ציור של מה שקרה בכל פרק */
const pictures: Record<Chapter['land'], ReactNode> = {
  // ענן, ברק, סלעים על הכביש, והכפר בראש ההר מעבר להם
  road: (
    <>
      <path className="hill" d="M150 82L218 26l52 56z" />
      {house(208, 34)}
      <path d="M0 82h280M0 94h180" />
      <path className="rock" d="M112 94l6-18 13-5 12 10 4 13zM138 94l8-9 10 9z" />
      {cloud(58, 8)}
      {rain(48)}
      <path className="bolt" d="M112 30l-10 18h9l-6 18 19-24h-10l7-12z" />
      <path className="truck" d="M18 92V72h34v20M52 77h13l8 9v6H52M26 96a4 4 0 1 0 .1 0M62 96a4 4 0 1 0 .1 0" />
    </>
  ),
  // עץ שנשבר, רוח, ומכונית שמנסה לעבור לפניו
  storm: (
    <>
      <path d="M0 92h280" />
      {cloud(178, 6)}
      {rain(170)}
      <g className="falling-tree">
        <path className="trunk" d="M132 92l6-44 8 1-4 43z" />
        <path className="leaves" d="M142 50c-22 2-24-24-4-26 2-16 30-16 30 2 18 4 10 30-8 24-4 8-12 8-18 0z" />
      </g>
      <path className="wind" d="M14 24h46c10 0 8-12 0-9M22 40h62c12 0 10 13 0 10M12 56h38" />
      <path className="truck" d="M34 88V76h16l8-9h22l9 9h10v12M48 91a5 5 0 1 0 .1 0M86 91a5 5 0 1 0 .1 0" />
    </>
  ),
  // הרים, שלג, ומזחלת עם ארגז שנמשכת בחבל
  snow: (
    <>
      <path className="hill" d="M0 92L58 24l28 34 30-40 62 74z" />
      <path className="cap" d="M45 39l13-15 12 15-7-3-6 6-5-6zM105 33l11-15 13 16-8-3-5 7-4-7z" />
      <path d="M0 92h280" />
      <path className="box" d="M196 66h30v20h-30z" />
      <path className="truck" d="M188 88h46c10 0 12-10 4-10M196 86v2M224 86v2" />
      <path d="M188 84L162 70M155 58a5 5 0 1 0 .1 0M155 68v14l-7 10M155 82l8 10M155 72l8-2" />
      <path className="flakes" d="M30 14v8M26 18h8M236 20v8M232 24h8M262 48v8M258 52h8M190 38v8M186 42h8" />
    </>
  ),
  // גלגל ענק, דגלים ובית
  fair: (
    <>
      <path d="M0 92h280" />
      <circle cx="96" cy="48" r="34" />
      <path d="M96 14v68M62 48h68M72 24l48 48M120 24L72 72M96 48L76 92M96 48l20 44" />
      <path className="lamp" d="M96 10a5 5 0 1 0 .1 0M58 44a5 5 0 1 0 .1 0M134 44a5 5 0 1 0 .1 0M96 78a5 5 0 1 0 .1 0" />
      {house(206, 92)}
      <path d="M150 18q44 16 118 0" />
      <path className="roof" d="M164 23l5 12 6-10zM194 27l4 12 7-11zM226 26l5 12 6-13z" />
    </>
  ),
  // בתי הכפר, פנס, וארגז שיורד ברמפה
  village: (
    <>
      <path d="M0 92h280" />
      {house(24, 92)}
      {house(58, 92)}
      {house(92, 92)}
      <path className="ramp" d="M150 92l90-42v42z" />
      <path className="box" d="M192 52l20-9 9 19-20 9z" />
      <path d="M186 68l-9 4M126 92V52l12-4" />
      <circle className="lamp" cx="140" cy="52" r="6" />
      <path className="smoke" d="M36 62c-6-6 6-8 0-16M104 62c-6-6 6-8 0-16" />
    </>
  ),
}

/** מה קרה ולמה, בתחילת כל פרק במפה: ציור ושני משפטים. */
export function Happened({ chapter }: { chapter: Chapter }) {
  return (
    <figure className="happened">
      <svg viewBox="0 0 280 108" aria-hidden="true">
        {pictures[chapter.land]}
      </svg>
      <figcaption>{chapter.happened}</figcaption>
    </figure>
  )
}
