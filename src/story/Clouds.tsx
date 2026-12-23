import type { CSSProperties } from 'react'
import './clouds.css'

/** גובה גוש העננים שבקצה המפה, בפיקסלים */
export const BANK = 340

/** המרחק בין ענן לענן בצדדים, לאורך הדרך */
const GAP = 96

function Cloud({ x, y, width, drift = 0 }: { x: number; y: number; width: number; drift?: number }) {
  return (
    <svg className="fog-cloud" viewBox="0 0 200 110" style={{ left: `${x}%`, bottom: y, width, '--delay': `${-drift}s` } as CSSProperties}>
      <path d="M38 96C16 98 4 84 9 69C13 57 24 53 34 55C30 36 46 22 64 27C70 10 92 2 110 10C122 16 128 24 130 32C146 22 170 30 170 52C188 50 198 66 191 80C185 93 170 98 156 95C146 107 124 108 112 99C98 110 74 108 66 97C58 102 46 102 38 96Z" />
    </svg>
  )
}

/**
 * העננים על המפה. from ו־to הם התחתית והראש של השלבים בפרק המעונן, בפיקסלים מלמטה:
 * מתחילים בעננים קטנים בצדדים, הם גדלים ונכנסים פנימה ככל שעולים, ומעל to הכול מכוסה.
 */
export function Clouds({ from, to }: { from: number; to: number }) {
  const count = Math.floor((to - from) / GAP)
  return (
    <div className="fog" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5) / count
        const width = 90 + 170 * t * t
        const inward = 34 * t * t
        const y = from + i * GAP
        return [
          <Cloud key={`l${i}`} x={inward - 3} y={y} width={width} drift={i * 1.7} />,
          <Cloud key={`r${i}`} x={103 - inward} y={y + GAP / 2} width={width} drift={i * 2.3} />,
        ]
      })}
      <div className="fog-bank" style={{ bottom: to - 10 }} />
      {/* השוליים התחתונים של הגוש, ומעליהם עוד שורות, כדי שייראה כמו ענן ולא כמו קיר */}
      {[-60, 10, 85, 165, 250].map((up, row) =>
        [0, 1, 2, 3].map((i) => <Cloud key={`${row}-${i}`} x={i * 33 + (row % 2) * 14 - 6} y={to + up + (i % 2) * 18} width={210} drift={row * 2 + i} />),
      )}
    </div>
  )
}
