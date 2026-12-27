import { memo } from 'react'
import { doodles, fillers, formulas } from './doodles'
import type { Wall } from './wall'
import { drawingPlaces, formulaPlaces, TILE } from './wallpaperPlaces'

/** מי שיוצא מקצה האריח מצויר גם בצד השני, כדי שלא ייראה תפר */
const EDGE = 80
const copies = (at: number, size: number) => [at, ...(at < EDGE ? [at + size] : []), ...(at > size - EDGE ? [at - size] : [])]
const spread = (x: number, y: number) => copies(x, TILE.width).flatMap((cx) => copies(y, TILE.height).map((cy) => [cx, cy] as const))

/** הרקע של הצ'אט: ציורים ונוסחאות של פיזיקה, בקו דק בצבע של ערכת הנושא. */
/** wall="apples": התפוחים מהמטע במקום ציורי הפיזיקה, ראו wall.ts */
export const Wallpaper = memo(function Wallpaper({ wall = 'physics' }: { wall?: Wall }) {
  return (
    <svg className="chat-wall" aria-hidden="true">
      <defs>
        {wall === 'apples' ? (
          <pattern id="chat-apples" width="190" height="230" patternUnits="userSpaceOnUse">
            <Apple x={38} y={46} turn={-12} color="#d5331c" />
            <Apple x={132} y={118} turn={14} color="#7fb52c" />
            <Apple x={58} y={188} turn={8} color="#e8a317" />
          </pattern>
        ) : (
          <pattern id="chat-doodles" width={TILE.width} height={TILE.height} patternUnits="userSpaceOnUse" patternTransform="scale(0.86)">
            {drawingPlaces.flatMap(([id, x, y, turn], i) =>
              spread(x, y).map(([cx, cy]) => (
                <path key={`${i}/${cx}/${cy}`} d={(doodles[id] ?? fillers[id])!.d} transform={`translate(${cx} ${cy}) rotate(${turn})`} />
              )),
            )}
            {formulaPlaces.flatMap(([index, x, y, turn]) =>
              spread(x, y).map(([cx, cy]) => (
                <g key={`${index}/${cx}/${cy}`} transform={`translate(${cx} ${cy}) rotate(${turn})`}>
                  <FormulaDrawing {...formulas[index]!} />
                </g>
              )),
            )}
          </pattern>
        )}
      </defs>
      {wall === 'apples' ? (
        <rect className="chat-apples" width="100%" height="100%" fill="url(#chat-apples)" />
      ) : (
        <rect width="100%" height="100%" fill="url(#chat-doodles)" />
      )}
    </svg>
  )
})

const Apple = ({ x, y, turn, color }: { x: number; y: number; turn: number; color: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path fill={color} stroke="none" d="M0 -8C10 -15 17 -5 14 5C11 15 4 16 0 12C-4 16 -11 15 -14 5C-17 -5 -10 -15 0 -8Z" />
    <path fill="none" stroke="#7a4a22" strokeWidth="2.5" d="M0 -9Q0 -15 4 -18" />
    <path fill="#3f9b3a" stroke="none" d="M2 -14Q9 -21 15 -16Q9 -9 2 -14Z" />
  </g>
)

function FormulaDrawing({ text, w }: (typeof formulas)[number]) {
  if (typeof text === 'string') return <text y="6">{text}</text>
  const [before, top, bottom] = text
  const x = w - 12
  return (
    <>
      <text x={-w + 2} y="6" className="start">
        {before}
      </text>
      <path d={`M${x - 11} 0h22`} />
      <text x={x} y="-5">
        {top}
      </text>
      <text x={x} y="17">
        {bottom}
      </text>
    </>
  )
}
