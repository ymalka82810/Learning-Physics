import { useEffect, useRef, useState } from 'react'
import { usePreview } from '../account/preview'
import type { Scene } from './scene'
import { setEffectClock } from './effects'
import { loadSkins, type Skins } from './vehicles'

/** מציג אירוע עם הפעלה, עצירה, הילוך איטי וגרירה בזמן. לפני שעונים, האירוע נעצר ב־revealUntil. */
export function SceneView({ scene, revealed, skins, full }: {
  scene: Scene
  revealed: boolean
  skins: Skins
  /** להראות מיד את הסוף, בלי להפעיל. לגרף שקוראים ממנו כדי לענות */
  full?: boolean
}) {
  const whole = full || scene.still
  const canvas = useRef<HTMLCanvasElement>(null)
  const preview = usePreview()
  const time = useRef(0)
  const [shown, setShown] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [slow, setSlow] = useState(false)
  const end = revealed ? scene.duration : scene.revealUntil

  // עד עשר שניות השעון אמיתי. אירוע ארוך יותר מואץ לכשש שניות, וכתוב פי כמה
  const rate = (scene.timeUnit === undefined && scene.duration <= 10 ? 1 : scene.duration / 6) * (slow ? 0.25 : 1)

  /** השעון של העשן וההברקות. הוא זז רק כשהאנימציה רצה */
  const effects = useRef({ now: 0, start: -Infinity })
  const paint = useRef(() => {})
  paint.current = () => {
    const el = canvas.current
    const c = el?.getContext('2d')
    if (!el || !c) return
    const ratio = window.devicePixelRatio || 1
    const w = el.clientWidth
    const h = el.clientHeight
    // מוסתר בזמן ההקלדה
    if (!w || !h) return
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    setEffectClock(effects.current.now, effects.current.now - effects.current.start)
    scene.draw(c, { w, h, t: time.current, skins, whole: preview })
  }

  useEffect(() => {
    effects.current.start = whole ? -Infinity : effects.current.now
    time.current = whole ? scene.duration : 0
    setShown(time.current)
    paint.current()
    // בשאלה חדשה האנימציה מתחילה לבד, אלא אם המשתמש ביקש מהמכשיר להפחית תנועה
    setPlaying(!whole && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [scene])

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const observer = new ResizeObserver(() => paint.current())
    observer.observe(el)
    document.fonts.ready.then(() => paint.current())
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    void loadSkins(skins).then(() => paint.current())
  }, [skins])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    /** כמה שניות כבר מחכים בסוף, לפני שמתחילים מחדש */
    let held = 0
    const tick = (now: number) => {
      if (scene.loop && time.current >= end) {
        held += Math.max(0, now - last) / 1000
        if (held > 1.2) {
          held = 0
          time.current = 0
        }
      }
      // הזמן של הפריים הראשון יכול להיות מוקדם מ־last
      time.current = Math.min(end, time.current + (Math.max(0, now - last) / 1000) * rate)
      effects.current.now += Math.max(0, now - last) / 1000
      last = now
      setShown(time.current)
      paint.current()
      if (time.current >= end && !scene.loop) setPlaying(false)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, end, rate, scene])

  function seek(value: number) {
    setPlaying(false)
    time.current = value
    setShown(value)
    paint.current()
  }

  function toggle() {
    if (!playing && time.current >= end) seek(0)
    setPlaying(!playing)
  }

  return (
    <figure className="scene" data-graph={scene.graph || undefined}>
      <canvas ref={canvas} role="img" aria-label={scene.label} />
      {!scene.still && <figcaption>
        <button className="button small icon" onClick={toggle} aria-label={playing ? 'עצירה' : 'הפעלה'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z'} />
          </svg>
        </button>
        <input
          type="range"
          dir="ltr"
          aria-label="זמן באנימציה"
          min={0}
          max={end}
          step={end / 200}
          value={shown}
          onChange={(e) => seek(Number(e.target.value))}
        />
        <output>{shown.toFixed(1)} {scene.timeUnit ?? 'שנ׳'}</output>
        <button className="button small" aria-pressed={slow} onClick={() => setSlow(!slow)}>
          לאט
        </button>
      </figcaption>}
    </figure>
  )
}
