import { MAX_STARS } from './story'

/** כוכב עם חמישה חודים, שכל אחד מהם שתי פאות: אחת מוארת ואחת בצל. כך הוא נראה תלת־ממדי. */
const points = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 4.6 : 11
  const a = (i * Math.PI) / 5 - Math.PI / 2
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
})
const outline = `M${points.join('L')}Z`
const facets = (odd: number) =>
  points.map((p, i) => (i % 2 === odd ? `M0 0L${p}L${points[(i + 1) % 10]}Z` : '')).join('')
const lit = facets(0)
const shade = facets(1)

/** המקום של כל כוכב בקשת. האמצעי גדול, ומצויר אחרון כדי שיהיה מקדימה */
const PLACES = [
  { at: 'translate(16 25) rotate(-16) scale(0.95)', order: 0 },
  { at: 'translate(40 17) scale(1.4)', order: 1 },
  { at: 'translate(64 25) rotate(16) scale(0.95)', order: 2 },
]

/** שלושה כוכבים מעל סרט שהוא סרגל מדידה. */
export function Stars({ count }: { count: number }) {
  return (
    <span className="stars">
      <svg viewBox="0 0 80 48" aria-hidden="true">
        {[0, 2, 1].map((i) => {
          const { at, order } = PLACES[i]!
          return (
            <g key={i} transform={at} className={order < count ? 'star-full' : 'star-empty'}>
              <path className="light" d={order < count ? lit : outline} />
              {order < count && <path className="dark" d={shade} />}
            </g>
          )
        })}
        <path className="tail" d="M10 34L1 35l4 6-4 6 12-2zM70 34l9 1-4 6 4 6-12-2z" />
        <path className="ribbon" d="M8 33q32-8 64 0v11q-32-8-64 0z" />
        {/* שנתות, ארוכה כל חמש */}
        <path className="ticks" d={Array.from({ length: 19 }, (_, i) => {
          const x = 13 + i * 3
          const t = (x - 8) / 64
          return `M${x} ${(33 - 16 * t * (1 - t)).toFixed(1)}v${i % 5 ? 2.5 : 4.5}`
        }).join('')} />
      </svg>
      <span className="sr">
        {count} מתוך {MAX_STARS} כוכבים
      </span>
    </span>
  )
}
