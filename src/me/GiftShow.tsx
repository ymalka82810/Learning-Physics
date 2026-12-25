import { useEffect, useRef, useState, type ReactNode } from 'react'
import { confetti } from '../game/confetti'
import { playBuildUp, playFanfare, setSound, soundOn, stopSound, wakeSound } from './sound'
import './gift.css'

/** כמה זמן הקופסה רועדת לפני שהמכסה עף, וכמה עוד עד שהכול במקומו, במילישניות */
const CHARGE_MS = 1300
const BURST_MS = 2600

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** המתנה מבלנדר (art/render_awards.py): עומדת סגורה, וב־opening המכסה עף */
export function GiftBox({ opening }: { opening?: boolean }) {
  return <span className={opening ? 'gift-box opening' : 'gift-box'} style={{ backgroundImage: 'url(awards/gift.webp)' }} aria-hidden="true" />
}

type Phase = 'closed' | 'charging' | 'bursting' | 'open'

/**
 * פתיחת מתנה על מסך מלא: הקופסה רועדת, המכסה עף, הקופסה נסוגה ונעלמת, והפרס יוצא קדימה בסיבוב בין אורות.
 * children הוא הפרס, ו־footer מה שכתוב מתחתיו אחרי שהכול נגמר. cheer משתנה כשבוחרים משהו, ואז חוגגים שוב.
 */
export function GiftShow(props: {
  title: string
  closedTitle: string
  children: ReactNode
  footer: ReactNode
  cheer?: unknown
  /** כמה מתנות נוספות מחכות אחרי זאת */
  more?: number
  onUnwrap?: () => void
  /** opened: האם הקופסה נפתחה */
  onClose: (opened: boolean) => void
}) {
  const { title, closedTitle, children, footer, cheer, more = 0, onUnwrap, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const party = useRef<ReturnType<typeof confetti> | null>(null)
  const timers = useRef<number[]>([])
  const [phase, setPhase] = useState<Phase>('closed')
  const [sound, setOn] = useState(soundOn)
  const shown = phase === 'bursting' || phase === 'open'

  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms))
  function sparkle() {
    if (calm()) return
    party.current ??= confetti(canvas.current!)
    party.current.burst(innerWidth * 0.18, innerHeight * 0.4, 80)
    party.current.burst(innerWidth * 0.82, innerHeight * 0.4, 80)
    later(500, () => party.current!.burst(innerWidth / 2, innerHeight * 0.22, 120))
    navigator.vibrate?.([40, 60, 90])
  }

  useEffect(() => {
    dialog.current?.showModal()
    return () => {
      timers.current.forEach(clearTimeout)
      party.current?.stop()
      stopSound()
    }
  }, [])

  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    wakeSound()
    playFanfare()
    sparkle()
  }, [cheer])

  function unwrap() {
    if (phase !== 'closed') return
    onUnwrap?.()
    wakeSound()
    if (calm()) {
      playFanfare()
      return setPhase('open')
    }
    setPhase('charging')
    navigator.vibrate?.(35)
    playBuildUp(CHARGE_MS / 1000)
    later(CHARGE_MS, () => {
      setPhase('bursting')
      playFanfare()
      sparkle()
    })
    later(CHARGE_MS + BURST_MS, () => setPhase('open'))
  }

  return (
    <dialog ref={dialog} className="giftshow" data-phase={phase} aria-label={phase === 'open' ? title : closedTitle} onClose={() => onClose(phase !== 'closed')}>
      <canvas ref={canvas} aria-hidden="true" />
      <button
        type="button"
        className="giftshow-sound"
        aria-pressed={sound}
        aria-label={sound ? 'להשתיק' : 'להפעיל צליל'}
        onClick={() => {
          setSound(!sound)
          setOn(!sound)
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={sound ? 'M4 9h4l5-4v14l-5-4H4zM16 9c2 2 2 4 0 6M18.5 6.5c4 3.5 4 7.5 0 11' : 'M4 9h4l5-4v14l-5-4H4zM16 9l6 6M22 9l-6 6'} />
        </svg>
      </button>
      <div className="giftshow-card">
        <h2 key={shown ? 'open' : 'closed'}>{shown ? title : closedTitle}</h2>
        <div className="giftshow-stage">
          <i className="giftshow-rays" aria-hidden="true" />
          <i className="giftshow-glow" aria-hidden="true" />
          {phase !== 'open' && (
            <button type="button" className="giftshow-box" onClick={unwrap} disabled={phase !== 'closed'} autoFocus aria-label="לפתוח את המתנה">
              <GiftBox opening={shown} />
            </button>
          )}
          {shown && <div className="giftshow-prize">{children}</div>}
          {shown && (
            <div className="giftshow-stars" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 37 + 6) % 94}%`, top: `${(i * 53 + 4) % 90}%`, animationDelay: `${(i % 7) * 0.23}s` }} />
              ))}
            </div>
          )}
          <i className="giftshow-flash" aria-hidden="true" />
        </div>
        <div className="giftshow-footer">
          {phase === 'open' ? (
            footer
          ) : phase === 'closed' ? (
            <>
              <p className="giftshow-hint">לחצו על המתנה לפתוח</p>
              {more > 0 && <p>{more === 1 ? 'ואחריה מחכה עוד אחת' : `ואחריה מחכות עוד ${more}`}</p>}
              <button type="button" className="button" onClick={() => dialog.current?.close()}>
                אחר כך
              </button>
            </>
          ) : null}
        </div>
      </div>
    </dialog>
  )
}
