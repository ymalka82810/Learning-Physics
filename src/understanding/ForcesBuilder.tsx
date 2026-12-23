import { FORCE_NAMES, type Chosen } from './logic'
import type { Diagram, Direction, ForceId } from './types'

const VECTORS: Record<Direction, [number, number]> = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }
const DIRECTIONS: Direction[] = ['left', 'up', 'down', 'right']
const ARROWS: Record<Direction, string> = { left: '←', up: '↑', down: '↓', right: '→' }
const FLAT: Record<Direction, string> = { left: 'שמאלה', up: 'למעלה', down: 'למטה', right: 'ימינה' }
const SLOPE: Record<Direction, string> = { left: 'במעלה המדרון', up: 'בניצב למדרון, החוצה', down: 'אנכית למטה', right: 'במורד המדרון' }

/** כוח הכובד תמיד אנכי. שאר הכוחות מסתובבים עם המדרון */
const turnOf = (direction: Direction, angle: number) => (direction === 'down' ? 0 : angle)

/** הציור של מה שנבחר עד עכשיו */
export function ForcesDrawing({ chosen, angle = 0 }: { chosen: Chosen; angle?: number }) {
  const entries = Object.entries(chosen) as [ForceId, Direction][]
  return (
    <svg
      className="forces-drawing"
      viewBox="-170 -120 340 240"
      role="img"
      aria-label={entries.length ? entries.map(([id, d]) => `${FORCE_NAMES[id]} ${(angle ? SLOPE : FLAT)[d]}`).join(', ') : 'הגוף, עדיין בלי כוחות'}
    >
      <g transform={`rotate(${angle})`}>
        {angle !== 0 && <path className="ground" d="M-200 26H200" />}
        <rect x="-30" y="-24" width="60" height="50" rx="4" />
      </g>
      {entries.map(([id, direction]) => {
        const turn = (turnOf(direction, angle) * Math.PI) / 180
        const [vx, vy] = VECTORS[direction]
        const dx = vx * Math.cos(turn) - vy * Math.sin(turn)
        const dy = vx * Math.sin(turn) + vy * Math.cos(turn)
        // כמה כוחות באותו כיוון מוזזים זה לצד זה
        const same = entries.filter(([, d]) => d === direction)
        const shift = (same.findIndex(([other]) => other === id) - (same.length - 1) / 2) * 30
        const [x, y] = [-dy * shift, dx * shift]
        const [ex, ey] = [x + dx * 82, y + dy * 82]
        return (
          <g key={id} className="force">
            <path d={`M${x + dx * 6} ${y + dy * 6}L${ex} ${ey}`} />
            <path className="head" d={`M${ex + dx * 10} ${ey + dy * 10}L${ex - dy * 7} ${ey + dx * 7}L${ex + dy * 7} ${ey - dx * 7}Z`} />
            <text x={ex + dx * 16} y={ey + dy * 22 + 5} textAnchor={dx > 0.5 ? 'start' : dx < -0.5 ? 'end' : 'middle'}>
              {FORCE_NAMES[id]}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** לכל כוח: לא פועל, או חץ לאחד הכיוונים */
export function ForcesBuilder({ diagram, chosen, onChange }: { diagram: Diagram; chosen: Chosen; onChange: (chosen: Chosen) => void }) {
  const names = diagram.angle ? SLOPE : FLAT
  function set(id: ForceId, direction: Direction | null) {
    const next = { ...chosen }
    if (direction) next[id] = direction
    else delete next[id]
    onChange(next)
  }
  return (
    <ul className="list forces">
      {diagram.offered.map((id) => (
        <li key={id} className="row">
          <span id={`force-${id}`}>{FORCE_NAMES[id]}</span>
          <span className="directions" dir="ltr" role="group" aria-labelledby={`force-${id}`}>
            <button type="button" className="button small" aria-pressed={!chosen[id]} onClick={() => set(id, null)}>
              אין
            </button>
            {DIRECTIONS.map((direction) => (
              <button
                key={direction}
                type="button"
                className="button small"
                aria-pressed={chosen[id] === direction}
                aria-label={names[direction]}
                title={names[direction]}
                onClick={() => set(id, direction)}
              >
                <span aria-hidden="true" style={{ rotate: `${turnOf(direction, diagram.angle ?? 0)}deg` }}>
                  {ARROWS[direction]}
                </span>
              </button>
            ))}
          </span>
        </li>
      ))}
    </ul>
  )
}
