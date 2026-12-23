import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { ease, pillAt, tabAt, type Span } from './pill'
import { Badge } from './Tabs'
import './navbar.css'

export interface NavTab {
  id: string
  name: string
  href: string
  picture: ReactNode
  badge: number
}

/** כמה מותר להתרחק מעל הסרגל לפני שהבחירה מתבטלת */
const AWAY = 110

/**
 * הסרגל התחתון. סימון הטוש רץ אחרי האצבע מכפתור לכפתור, ומעליו בועה עם השם.
 * המסך מתחלף רק כשמרימים את האצבע. מי שמתרחק מהסרגל ומרים, נשאר איפה שהיה.
 */
export function NavBar({ tabs, active }: { tabs: NavTab[]; active: string }) {
  const nav = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const bubble = useRef<HTMLSpanElement>(null)
  const at = useRef<Span | null>(null)
  const target = useRef<Span | null>(null)
  const frame = useRef(0)
  /** הכפתור שמתחת לאצבע, או null כשלא נוגעים */
  const [held, setHeld] = useState<number | null>(null)
  /** השם נשאר בבועה גם בזמן שהיא נעלמת */
  const [said, setSaid] = useState(0)
  const touching = useRef(false)
  /** ההרמה כבר עברה למסך, והלחיצה שהדפדפן שולח אחריה מיותרת */
  const handled = useRef(false)
  const current = tabs.findIndex((t) => t.id === active)

  const boxes = () =>
    [...nav.current!.querySelectorAll('a')].map((a) => {
      const box = a.getBoundingClientRect()
      return { left: box.left, right: box.right }
    })

  function paint() {
    const { left, right } = at.current!
    pill.current!.style.left = `${left}px`
    pill.current!.style.width = `${right - left}px`
    // הבועה לא יוצאת מהמסך גם בכפתורים שבקצה
    const half = bubble.current!.offsetWidth / 2 + 6
    bubble.current!.style.left = `${Math.min(window.innerWidth - half, Math.max(half, (left + right) / 2))}px`
  }

  function run(to: Span | null, jump = false) {
    target.current = to
    pill.current!.hidden = !to
    if (!to) return
    if (jump || !at.current) {
      at.current = to
      return paint()
    }
    if (frame.current) return
    let last = performance.now()
    const tick = (now: number) => {
      const goal = target.current
      if (!goal || !pill.current) return void (frame.current = 0)
      at.current = ease(at.current!, goal, Math.max(0, now - last))
      last = now
      paint()
      const done = at.current.left === goal.left && at.current.right === goal.right
      frame.current = done ? 0 : requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const rest = (jump = false) => {
    const all = boxes()
    // בזמן שאלה הסרגל מוסתר, ואין מה למדוד
    if (all[0]?.right === all[0]?.left) return void (at.current = null)
    run(all[current] ? pillAt(all[current]) : null, jump)
  }

  useLayoutEffect(() => {
    if (!touching.current) rest()
  }, [current])

  useEffect(() => {
    const observer = new ResizeObserver(() => !touching.current && rest(true))
    observer.observe(nav.current!)
    return () => observer.disconnect()
  }, [current])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function follow(x: number) {
    const all = boxes()
    const i = tabAt(all, x)
    setHeld(i)
    setSaid(i)
    run(pillAt(all[i]!, x))
    return i
  }

  function down(e: PointerEvent) {
    handled.current = false
    if (!e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || !(e.target as Element).closest('a')) return
    touching.current = true
    nav.current!.setPointerCapture(e.pointerId)
    follow(e.clientX)
  }

  const near = (e: PointerEvent) => e.clientY > nav.current!.getBoundingClientRect().top - AWAY

  function move(e: PointerEvent) {
    if (!touching.current || !e.isPrimary) return
    if (near(e)) return void follow(e.clientX)
    setHeld(null)
    rest()
  }

  function up(e: PointerEvent) {
    if (!touching.current || !e.isPrimary) return
    touching.current = false
    handled.current = true
    setHeld(null)
    if (!near(e)) return rest()
    const i = tabAt(boxes(), e.clientX)
    run(pillAt(boxes()[i]!))
    window.location.hash = tabs[i]!.href
  }

  function cancel() {
    if (!touching.current) return
    touching.current = false
    setHeld(null)
    rest()
  }

  function click(e: MouseEvent) {
    if (handled.current) e.preventDefault()
    handled.current = false
  }

  return (
    <nav
      ref={nav}
      aria-label="ניווט ראשי"
      data-held={held !== null || undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onClickCapture={click}
      // לחיצה ארוכה על קישור פותחת תפריט של הדפדפן באמצע הגרירה
      onContextMenu={(e) => touching.current && e.preventDefault()}
    >
      <span ref={pill} className="nav-pill" aria-hidden="true" />
      {tabs.map((t, i) => (
        <a key={t.id} href={t.href} draggable={false} aria-current={i === current ? 'page' : undefined} data-lit={i === (held ?? current) || undefined}>
          {t.picture}
          <span>{t.name}</span>
          <Badge count={t.badge} />
        </a>
      ))}
      <span ref={bubble} className="nav-bubble" aria-hidden="true">
        {tabs[said]!.name}
      </span>
    </nav>
  )
}
