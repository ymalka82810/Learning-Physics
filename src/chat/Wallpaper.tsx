import { memo } from 'react'
import { doodles, fillers, formulas } from './doodles'
import { drawingPlaces, formulaPlaces, TILE } from './wallpaperPlaces'

/** מי שיוצא מקצה האריח מצויר גם בצד השני, כדי שלא ייראה תפר */
const EDGE = 80
const copies = (at: number, size: number) => [at, ...(at < EDGE ? [at + size] : []), ...(at > size - EDGE ? [at - size] : [])]
const spread = (x: number, y: number) => copies(x, TILE.width).flatMap((cx) => copies(y, TILE.height).map((cy) => [cx, cy] as const))

/** הרקע של הצ'אט: ציורים ונוסחאות של פיזיקה, בקו דק בצבע של ערכת הנושא. */
export const Wallpaper = memo(function Wallpaper() {
  return (
    <svg className="chat-wall" aria-hidden="true">
      <defs>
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
      </defs>
      <rect width="100%" height="100%" fill="url(#chat-doodles)" />
    </svg>
  )
})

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
