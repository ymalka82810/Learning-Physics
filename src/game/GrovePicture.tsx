import { useEffect, useRef, useState, type CSSProperties } from 'react'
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

/** תוספת על האי: המסגרת שלה באחוזים מהאי. ground קובע מי לפני מי, ו־delay רק למה שצומח עכשיו */
interface Sprite { key: string; src: string; art: Art; left: number; top: number; ground: number; delay?: number }

const style = ({ art, left, top, ground, delay }: Sprite) =>
  ({ left: `${left}%`, top: `${top}%`, width: `${art.w}%`, height: `${art.h}%`, zIndex: Math.round(ground * 10), transformOrigin: `${art.ox}% ${art.oy}%`, '--delay': `${delay}s` }) as CSSProperties

const load = (url: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image()
    image.onload = () => done(image)
    image.onerror = fail
    image.src = url
  })

/** סינון רשת שחוסם תמונה מחזיר במקומה נקודה לבנה אחת, ומתיחה שלה נראית כריבוע לבן. כזאת לא מציגים */
const blocked = (image: HTMLImageElement) => image.naturalWidth === 1

/**
 * מצייר את הים ואת כל מה שכבר צמח כתמונה אחת. כשכל צמח היה תמונה שקופה משלו,
 * היו טלפונים שציירו חלק מהם כריבוע לבן. willReadFrequently: הציור נעשה במעבד ולא בכרטיס הגרפי.
 */
function usePainted(sprites: Sprite[]) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [painted, setPainted] = useState<ReadonlySet<string>>()
  const [failed, setFailed] = useState(false)
  const keys = sprites.map((s) => s.key).join()
  useEffect(() => {
    let current = true
    const ordered = [...sprites].sort((a, b) => a.ground - b.ground)
    Promise.all([src('base'), ...ordered.map((s) => s.src)].map(load)).then(
      ([base, ...images]) => {
        const ink = canvas.current?.getContext('2d', { alpha: false, willReadFrequently: true })
        if (!current) return
        if (!ink) return setFailed(true)
        ink.drawImage(base!, 0, 0, map.width, map.height)
        ordered.forEach(({ art, left, top }, i) => {
          if (!blocked(images[i]!)) ink.drawImage(images[i]!, (left * map.width) / 100, (top * map.height) / 100, (art.w * map.width) / 100, (art.h * map.height) / 100)
        })
        setPainted(new Set(ordered.map((s) => s.key)))
      },
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [keys])
  return { canvas, painted: failed ? undefined : painted, failed }
}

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
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  // ציורי הצמחים הקטנים נעשו סביב מרכז האי, ולכן מוזזים למקום שלהם
  const sprites: Sprite[] = [
    ...map.spots.slice(0, small).map((spot, i) => {
      const art = smallArt[spot.kind]!
      return { key: `s${i}`, src: src(spot.kind), art, left: art.x + spot.x - 50, top: art.y + spot.y - 50, ground: spot.y, delay: !still && i >= smallFrom ? after + (i - smallFrom) * step : undefined }
    }),
    ...GOALS.slice(0, done).map(({ n }) => {
      const art = goalArt[n]!
      return { key: `g${n}`, src: src(n), art, left: art.x, top: art.y, ground: plotAt(n).y, delay: !still && n > from ? (n - from - 1) * 1.1 + 0.4 : undefined }
    }),
  ]
  // מה שצומח הוא תמונה נפרדת עד שכולם סיימו, ואז נכנס לציור
  const [grown, setGrown] = useState<ReadonlySet<string>>(new Set())
  const ended = useRef(new Set<string>())
  const growing = sprites.filter((s) => s.delay !== undefined && !grown.has(s.key))
  const { canvas, painted, failed } = usePainted(sprites.filter((s) => s.delay === undefined || grown.has(s.key)))
  const onGrown = (key: string) => {
    ended.current.add(key)
    if (growing.every((s) => ended.current.has(s.key))) setGrown(new Set(ended.current))
  }
  return (
    // הריפוד הוא מים, כדי שאפשר יהיה לגרור קצת מעבר לאי
    <div className="grove-sea">
      <div className="grove-island" data-loading={(!painted && !failed) || undefined} style={{ aspectRatio: `${map.width} / ${map.height}` }}>
        <img className="grove-base" src={src('base')} alt={done ? `במטע: ${GOALS.slice(0, done).map((g) => g.grows).join(', ')}` : 'המטע עוד ריק'} />
        <canvas ref={canvas} width={map.width} height={map.height} aria-hidden="true" hidden={!painted} />
        {sprites
          .filter((s) => failed || (s.delay !== undefined && !painted?.has(s.key)))
          .map((s) => (
            <img
              key={s.key}
              src={s.src}
              alt=""
              className={s.delay === undefined ? undefined : 'growing'}
              style={style(s)}
              onAnimationEnd={() => onGrown(s.key)}
              onLoad={(e) => {
                if (blocked(e.currentTarget)) e.currentTarget.style.visibility = 'hidden'
              }}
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
