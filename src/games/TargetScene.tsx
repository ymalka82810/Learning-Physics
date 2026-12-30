import { useEffect, useRef } from 'react'
import { arrow, BLUE, drawLandscape, INK, label, RED } from '../engine/scene'
import { drawStart, measure } from '../engine/scenes'
import { drawThing } from '../engine/things'
import { drawPerson, drawSkin, loadSkins, type Skins } from '../engine/vehicles'
import { formatNumber as f } from '../questions/engine'
import { peakOf, positionAt, RINGS, type Round, type Shot } from './target'

/** לפני הזריקה: המצלמה מתרחקת אם צריך, והפיגום עולה לגובה שנבחר. בשניות */
const AIM = 0.6
/** אחרי הנחיתה, עד שמציגים את התוצאה */
const AFTER = 0.7
/** טיסה ארוכה מזה מואצת, כדי שלא יחכו */
const LONGEST = 3.5
const EDGE = 92

const mix = (a: number, b: number, k: number) => a + (b - a) * k
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** כמה מטרים צריכים להיכנס בציור, לרוחב ולגובה */
function extent(round: Round, shot: Shot | null) {
  if (!shot) return { across: round.d + round.u * 2 + 3, up: round.level === 'speed' || round.level === 'moving' ? round.h : round.d * (round.angle ? 0.36 : 0.5) }
  // זריקה מוגזמת יוצאת מהציור, ולא מקטינה את המטרה לנקודה
  const across = Math.min(Math.max(shot.landing, shot.target), shot.target * 2) + 3
  return { across, up: Math.min(peakOf(round, shot), across * 1.5) }
}

/** t: זמן מרגע הזריקה. שלילי בזמן ההכנה. אותו קנה מידה לרוחב ולגובה, ולכן המסלול והזוויות אמיתיים */
function draw(c: CanvasRenderingContext2D, w: number, h: number, round: Round, shot: Shot | null, t: number, skins: Skins) {
  const ground = h - 48
  const edge = round.angle ? 44 : EDGE
  const ready = shot ? Math.min(1, 1 + t / AIM) : 0
  const [a, b] = [extent(round, null), extent(round, shot)]
  const scale = Math.min((w - edge - 14) / mix(a.across, b.across, ready), (ground - 62) / mix(a.up, b.up, ready))
  const px = (meters: number) => edge + meters * scale
  const py = (meters: number) => ground - meters * scale
  drawLandscape(c, w, h, ground)

  const time = shot ? Math.max(0, Math.min(t, shot.time)) : 0
  const unknown = round.level === 'height'
  const height = unknown ? (shot ? mix(a.up, shot.h, ready) : a.up) : round.h
  const at = shot ? positionAt(round, shot, time) : { x: 0, y: height, target: round.d }
  const target = round.d + round.u * (shot ? Math.max(0, Math.min(t, shot.time)) : 0)

  // המטרה, בגודל האמיתי של הטבעות
  for (const [i, ring] of [...RINGS].reverse().entries()) {
    const r = Math.max(ring.radius * scale, 2)
    c.fillStyle = i % 2 ? '#fff' : RED
    c.strokeStyle = INK
    c.lineWidth = 1
    c.beginPath()
    c.ellipse(px(target), ground + 1, r, Math.max(1, Math.min(7 * (ring.radius / 2), r * 0.45)), 0, 0, Math.PI * 2)
    c.fill()
    if (!i) c.stroke()
  }
  if (round.u) {
    c.fillStyle = INK
    for (const side of [-1, 1]) {
      c.beginPath()
      c.arc(px(target + side * 1.2), ground + 9, 3.5, 0, Math.PI * 2)
      c.fill()
    }
    // אחרי הנחיתה התוצאה באותו מקום
    if (!shot || t < shot.time) {
      arrow(c, px(target), ground - 14, px(target) + 34, ground - 14, BLUE)
      label(c, `${f(round.u)} m/s`, Math.min(px(target) + 16, w - 34), ground - 34, BLUE)
    }
  }

  // ממה זורקים
  if (round.angle) drawPerson(c, { x: edge - 16, ground, stride: 0 })
  else {
    drawStart(c, 'scaffold', edge, py(height), ground)
    drawPerson(c, { x: edge - 20, ground: py(height), stride: 0 })
    drawSkin(c, skins, 'launcher', { x: edge - 40, bottom: py(height), width: 34 })
    measure(c, 16, py(height), 16, ground)
    label(c, unknown ? `h = ${shot ? `${f(shot.h)} m` : '?'}` : `${f(round.h)} m`, 6, Math.max(14, py(height) - 12), INK, 'left')
  }
  measure(c, edge, ground + 18, px(round.d), ground + 18)
  label(c, `${f(round.d)} m`, (edge + px(round.d)) / 2, ground + 39)

  if (round.angle && !shot) {
    const { angle, sin, cos } = round.angle
    arrow(c, edge, ground - 9, edge + 56 * cos, ground - 9 - 56 * sin, BLUE)
    label(c, `${angle}°`, edge + 40, ground - 12, INK, 'left')
  }
  if (!shot || t < 0) return void drawThing(c, 'ball', edge, py(round.angle ? 0 : height), skins)

  c.fillStyle = BLUE
  for (let i = 0; (i * shot.time) / 10 <= time; i++) {
    const dot = positionAt(round, shot, (i * shot.time) / 10)
    c.beginPath()
    c.arc(px(dot.x), py(dot.y) - 9, 3, 0, Math.PI * 2)
    c.fill()
  }
  const [x, y] = [px(at.x), py(Math.max(0, at.y))]
  if (t < shot.time) {
    // קדימה החץ לא משתנה, ולמטה הוא גדל
    const [forward, down] = [(at.x / (time || 1)) || shot.v0 * (round.angle?.cos ?? 1), (positionAt(round, shot, time).y - positionAt(round, shot, time + 0.01).y) / 0.01]
    const size = 42 / Math.max(forward, Math.abs(down), shot.v0)
    arrow(c, x, y - 9, x + forward * size, y - 9, BLUE)
    arrow(c, x, y - 9, x, y - 9 + down * size, BLUE)
  } else {
    // קווים שיוצאים ממקום הנחיתה, ובמרכז המטרה הם גדולים
    const burst = Math.min(1, (t - shot.time) / 0.35)
    c.strokeStyle = shot.share ? '#ffc53a' : INK
    c.lineWidth = 3
    for (let i = 0; i <= 6; i++) {
      const angle = Math.PI + (i * Math.PI) / 6
      const [from, to] = [14, 14 + (shot.share === 1 ? 26 : shot.share ? 16 : 8) * burst]
      c.beginPath()
      c.moveTo(x + Math.cos(angle) * from, y - 5 + Math.sin(angle) * from)
      c.lineTo(x + Math.cos(angle) * to, y - 5 + Math.sin(angle) * to)
      c.stroke()
    }
  }
  drawThing(c, 'ball', x, y, skins)
}

/** הציור של הזריקה. כשמגיעה זריקה חדשה היא רצה מההתחלה, ואז onLanded */
export function TargetScene({ round, shot, skins, onLanded }: { round: Round; shot: Shot | null; skins: Skins; onLanded: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(shot ? shot.time + AFTER : 0)
  /** זריקה שכבר הייתה כשנכנסו למסך מוצגת בסופה */
  const seen = useRef(shot)
  const landed = useRef(onLanded)
  landed.current = onLanded
  const paint = useRef(() => {})
  paint.current = () => {
    const el = canvas.current
    const c = el?.getContext('2d')
    // מוסתר בזמן ההקלדה
    if (!el || !c || !el.clientWidth || !el.clientHeight) return
    const ratio = window.devicePixelRatio || 1
    const [w, h] = [el.clientWidth, el.clientHeight]
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio)
      el.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw(c, w, h, round, shot, time.current, skins)
  }

  useEffect(() => {
    const observer = new ResizeObserver(() => paint.current())
    observer.observe(canvas.current!)
    void document.fonts.ready.then(() => paint.current())
    return () => observer.disconnect()
  }, [])
  useEffect(() => void loadSkins(skins).then(() => paint.current()), [skins])

  useEffect(() => {
    if (!shot || seen.current === shot) return paint.current()
    const end = shot.time + AFTER
    if (calm()) {
      seen.current = shot
      time.current = end
      paint.current()
      return landed.current()
    }
    const rate = Math.max(1, shot.time / LONGEST)
    time.current = -AIM
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const step = Math.max(0, now - last) / 1000
      last = now
      const before = time.current
      // מאיצים רק את הטיסה
      time.current = Math.min(end, before + step * (before > 0 && before < shot.time ? rate : 1))
      paint.current()
      if (before < shot.time && time.current >= shot.time) navigator.vibrate?.(shot.share === 1 ? [40, 40, 60] : 25)
      if (time.current < end) frame = requestAnimationFrame(tick)
      else {
        seen.current = shot
        landed.current()
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [shot, round])

  return (
    <figure className="scene target-scene">
      <canvas ref={canvas} role="img" aria-label={round.angle ? 'אדם על הקרקע זורק כדור בזווית אל מטרה' : 'אדם על פיגום זורק כדור אופקית אל מטרה שעל הקרקע'} />
    </figure>
  )
}
