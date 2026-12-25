import { useEffect, useRef, type PointerEvent } from 'react'
import { drawBehind, drawFront, setEffectClock } from '../engine/effects'
import { heightOf, loadPicture, pictureKey, widthOf, type Picture } from '../engine/vehicles'
import type { Item, Tier } from '../../content/items'

/** כמה הסקין נוטה כשגוררים אותו, במעלות */
const MOST_TILT = 38

/** סקין בגדול, עם העשן והאור שלו. גרירה מטה אותו לצדדים, והוא חוזר לבד */
export function SkinView({ item, tier, paint }: { item: Item; tier: Tier; paint?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const key = pictureKey(item, tier, paint)

  useEffect(() => {
    const el = canvas.current!
    let frame = 0
    let stopped = false
    const start = performance.now()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paintOn = (picture: Picture) => (now: number) => {
      const c = el.getContext('2d')!
      const ratio = window.devicePixelRatio || 1
      const [W, H] = [el.clientWidth, el.clientHeight]
      if (el.width !== Math.round(W * ratio)) el.width = Math.round(W * ratio)
      if (el.height !== Math.round(H * ratio)) el.height = Math.round(H * ratio)
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.clearRect(0, 0, W, H)
      const scale = Math.min((W * 0.72) / widthOf(picture), (H * 0.8) / heightOf(picture))
      const [w, h] = [widthOf(picture) * scale, heightOf(picture) * scale]
      const seconds = still ? 0 : (now - start) / 1000
      setEffectClock(seconds, still ? Infinity : seconds)
      c.translate((W - w) / 2, (H - h) / 2)
      drawBehind(c, { id: item.id, tier, w, h })
      c.drawImage(picture, 0, 0, w, h)
      drawFront(c, picture, { id: item.id, tier, w, h })
    }
    loadPicture(key).then((picture) => {
      const draw = paintOn(picture)
      const tick = (now: number) => {
        if (stopped) return
        draw(now)
        if (!still) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, console.error)
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
    }
  }, [key])

  const tilt = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.parentElement!.getBoundingClientRect()
    const side = Math.max(-1, Math.min(1, ((e.clientX - box.x) / box.width) * 2 - 1))
    const up = Math.max(-1, Math.min(1, ((e.clientY - box.y) / box.height) * 2 - 1))
    e.currentTarget.style.transform = `perspective(700px) rotateY(${side * MOST_TILT}deg) rotateX(${-up * MOST_TILT * 0.5}deg)`
  }
  return (
    <div className="skin-view" data-tier={tier}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={item.name}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          tilt(e)
        }}
        onPointerMove={tilt}
        onLostPointerCapture={(e) => (e.currentTarget.style.transform = '')}
      />
    </div>
  )
}
