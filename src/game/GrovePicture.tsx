import type { CSSProperties } from 'react'
import { GOALS } from '../../content/grove'
import map from '../../content/grove-map.json'
import './grove.css'

/** תמונה אחת על האי: המסגרת שלה באחוזים מהאי, והנקודה שממנה היא צומחת באחוזים מעצמה */
interface Art { x: number; y: number; w: number; h: number; ox: number; oy: number }

const goalArt = map.goals as Record<string, Art>
const smallArt = map.small as Record<string, Art>

const src = (name: string | number) => `grove/${name}.webp?v=${map.version}`

/** המקום של החלקה של יעד n, באחוזים מהאי */
export const plotAt = (n: number) => map.plots[n - 1]!
export const spotAt = (i: number) => map.spots[i]!

/** ציורי הצמחים הקטנים נעשו סביב מרכז האי, ולכן מוזזים למקום שלהם */
const placed = (art: Art, dx: number, dy: number, ground: number, more?: CSSProperties) =>
  ({ left: `${art.x + dx}%`, top: `${art.y + dy}%`, width: `${art.w}%`, height: `${art.h}%`, zIndex: Math.round(ground * 10), transformOrigin: `${art.ox}% ${art.oy}%`, ...more }) as CSSProperties

interface Props {
  /** כמה יעדים צמחו, וכמה צמחים קטנים */
  done: number
  small: number
  /** מה שמעל המספרים האלה צומח עכשיו */
  from?: number
  smallFrom?: number
  onPick?: (n: number) => void
}

/** האי: ים, אדמה וחלקות (art/render_grove.py), ועליו כל מה שכבר צמח */
export function GrovePicture({ done, small, from = done, smallFrom = small, onPick }: Props) {
  const fresh = done - from
  // הקטנים צומחים אחרי הגדולים, וכולם יחד תוך שתי שניות לכל היותר
  const step = Math.min(0.12, 2 / Math.max(1, small - smallFrom))
  const after = fresh > 0 ? fresh * 1.1 + 0.4 : 0.4
  return (
    // הריפוד הוא מים, כדי שאפשר יהיה לגרור קצת מעבר לאי
    <div className="grove-sea">
      <div className="grove-island" style={{ aspectRatio: `${map.width} / ${map.height}` }}>
        <img className="grove-base" src={src('base')} alt={done ? `במטע: ${GOALS.slice(0, done).map((g) => g.grows).join(', ')}` : 'המטע עוד ריק'} />
        {map.spots.slice(0, small).map((spot, i) => (
          <img
            key={`s${i}`}
            src={src(spot.kind)}
            alt=""
            className={i >= smallFrom ? 'growing' : undefined}
            style={placed(smallArt[spot.kind]!, spot.x - 50, spot.y - 50, spot.y, i >= smallFrom ? ({ '--delay': `${after + (i - smallFrom) * step}s` } as CSSProperties) : undefined)}
          />
        ))}
        {GOALS.slice(0, done).map(({ n }) => (
          <img
            key={n}
            src={src(n)}
            alt=""
            className={n > from ? 'growing' : undefined}
            style={placed(goalArt[n]!, 0, 0, plotAt(n).y, n > from ? ({ '--delay': `${(n - from - 1) * 1.1 + 0.4}s` } as CSSProperties) : undefined)}
          />
        ))}
        {onPick &&
          GOALS.map(({ n }) => (
            <button
              key={n}
              type="button"
              className="grove-plot"
              data-empty={n > done || undefined}
              style={{ left: `${plotAt(n).x}%`, top: `${plotAt(n).y}%` }}
              aria-label={n > done ? `חלקה ${n}, עוד ריקה` : `חלקה ${n}: ${GOALS[n - 1]!.grows}`}
              onClick={() => onPick(n)}
            >
              {n > done && <span aria-hidden="true">{n}</span>}
            </button>
          ))}
      </div>
    </div>
  )
}
