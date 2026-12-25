import { useEffect, useRef, useState } from 'react'
import { setEffectClock } from '../effects'
import { loadSkins, type Skins } from '../vehicles'
import type { Film } from './film'
import { filming } from './filming'
import './film.css'

/** מאיפה ההדגמה גדלה: המלבן של הציור הקטן שעל המסך */
export type From = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'> | null

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** מסך ההדגמה גדל וממלא את המסך, ומראה את מה שקורה לפי התשובה מההתחלה עד הסוף */
export function FilmScreen({ film, skins, from, title, correct, onClose }: {
  film: Film
  skins: Skins
  from: From
  /** מה התלמיד ענה, במילים */
  title: string
  correct: boolean
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  /** כמה מהסרטון עבר, בין 0 ל־1 */
  const progress = useRef(0)
  const clock = useRef(0)
  const [ended, setEnded] = useState(false)
  const [run, setRun] = useState(0)

  const paint = useRef(() => {})
  paint.current = () => {
    const el = canvas.current
    const c = el?.getContext('2d')
    if (!el || !c || !el.clientWidth) return
    const ratio = window.devicePixelRatio || 1
    const [width, height] = [el.clientWidth, el.clientHeight]
    if (el.width !== Math.round(width * ratio) || el.height !== Math.round(height * ratio)) {
      el.width = Math.round(width * ratio)
      el.height = Math.round(height * ratio)
    }
    // הציור נעשה בגודל של טלפון ומוגדל, כדי שהכתב והדמויות יהיו גדולים גם במסך רחב
    const scale = Math.max(1, Math.min(width / 360, height / 420))
    c.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0)
    c.clearRect(0, 0, width, height)
    setEffectClock(clock.current, clock.current)
    film.draw(c, { w: width / scale, h: height / scale, t: progress.current * film.duration, skins })
  }

  useEffect(filming, [])

  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    // בלי מסגרת מיקוד על כפתור מסוים
    el.focus()
    // גדל מתוך הציור הקטן
    if (from && !calm() && el.animate) {
      const sx = from.width / innerWidth
      const sy = from.height / innerHeight
      el.animate(
        [
          { transform: `translate(${from.left + from.width / 2 - innerWidth / 2}px, ${from.top + from.height / 2 - innerHeight / 2}px) scale(${sx}, ${sy})`, opacity: 0.4 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      )
    }
    const observer = new ResizeObserver(() => paint.current())
    observer.observe(canvas.current!)
    void document.fonts.ready.then(() => paint.current())
    void loadSkins(skins).then(() => paint.current())
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    // מי שביקש להפחית תנועה רואה את הסוף, ויכול להפעיל בעצמו
    if (run === 0 && calm()) {
      progress.current = 1
      setEnded(true)
      paint.current()
      return
    }
    progress.current = 0
    setEnded(false)
    let frame = 0
    // רגע לפני שמתחילים, בזמן שהמסך גדל
    let wait = 0.45
    let last = performance.now()
    const tick = (now: number) => {
      const passed = Math.max(0, now - last) / 1000
      last = now
      clock.current += passed
      if (wait > 0) wait -= passed
      else progress.current = Math.min(1, progress.current + passed / film.length)
      paint.current()
      if (progress.current >= 1) setEnded(true)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [film, run])

  return (
    <dialog ref={dialog} tabIndex={-1} className="film" aria-label="הסרטון לפי התשובה שלכם" onClose={onClose}>
      <p className="film-title" data-right={correct || undefined}>
        {title}
      </p>
      <canvas ref={canvas} role="img" aria-label={film.label} />
      <div className="film-foot">
        <p className="film-say" role="status">
          {ended ? film.say : ' '}
        </p>
        <div className="actions">
          <button type="button" className="button" onClick={() => setRun(run + 1)}>
            שוב מההתחלה
          </button>
          <button type="button" className="button primary" onClick={() => dialog.current?.close()}>
            להמשיך
          </button>
        </div>
      </div>
    </dialog>
  )
}
