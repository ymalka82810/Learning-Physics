import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { useAsking } from './leaveGuard'
import { ease, tabAt, type Span } from './pill'

/** כמה מותר להתרחק מהסרגל לפני שהבחירה מתבטלת */
const AWAY = 110

interface Options {
  /** הכפתור של המסך הנוכחי, או מינוס אחד כשאין כזה */
  current: number
  /** איפה הסימון עומד מעל כפתור, וכשיש אצבע גם לאן היא */
  shape: (tab: Span, finger?: number) => Span
  pick: (index: number) => void
  /** כשזה משתנה הכפתורים זזו, ומודדים מחדש */
  labels?: string
}

/**
 * סימון טוש שרץ אחרי האצבע מכפתור לכפתור, ומעליו בועה עם השם. משמש את הסרגל התחתון ואת הלשוניות.
 * הבחירה קורית רק כשמרימים את האצבע. מי שמתרחק מהסרגל ומרים, נשאר איפה שהיה.
 * המידות נמדדות מהקצה השמאלי של הסרגל.
 */
export function useSlidingPill<T extends HTMLElement>({ current, shape, pick, labels }: Options) {
  const bar = useRef<T>(null)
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

  const origin = () => bar.current!.getBoundingClientRect().left
  const boxes = () => {
    const from = origin()
    return [...bar.current!.querySelectorAll('a')].map((a) => {
      const box = a.getBoundingClientRect()
      return { left: box.left - from, right: box.right - from }
    })
  }

  function paint() {
    const { left, right } = at.current!
    pill.current!.style.left = `${left}px`
    pill.current!.style.width = `${right - left}px`
    // הבועה לא יוצאת מהמסך גם בכפתורים שבקצה
    const half = bubble.current!.offsetWidth / 2 + 6
    const from = origin()
    bubble.current!.style.left = `${Math.min(window.innerWidth - half, Math.max(half, from + (left + right) / 2)) - from}px`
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
    // כשהסרגל יורד מהמסך, ה־ResizeObserver עוד יכול לקרוא לכאן
    if (!bar.current) return
    const all = boxes()
    // בזמן שאלה הסרגל התחתון מוסתר, ואין מה למדוד
    if (all[0]?.right === all[0]?.left) {
      // גם באמצע ריצה, אחרת הצעד הבא שלה נופל והסימון נתקע
      cancelAnimationFrame(frame.current)
      frame.current = 0
      at.current = null
      return
    }
    run(all[current] ? shape(all[current]) : null, jump)
  }

  // מעבר שנעצר באזהרת יציאה לא מחליף את current, ולכן מחזירים את הסימון כשהאזהרה נפתחת
  const stopped = useAsking() !== null
  useLayoutEffect(() => {
    if (!touching.current) rest()
  }, [current, labels, stopped])

  useEffect(() => {
    const observer = new ResizeObserver(() => !touching.current && rest(true))
    observer.observe(bar.current!)
    return () => observer.disconnect()
  }, [current])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function follow(clientX: number) {
    const all = boxes()
    const x = clientX - origin()
    const i = tabAt(all, x)
    setHeld(i)
    setSaid(i)
    run(shape(all[i]!, x))
  }

  const near = (e: PointerEvent) => {
    const box = bar.current!.getBoundingClientRect()
    return e.clientY > box.top - AWAY && e.clientY < box.bottom + AWAY
  }

  function release() {
    touching.current = false
    setHeld(null)
  }

  const handlers = {
    onPointerDown(e: PointerEvent) {
      handled.current = false
      // כשהסרגל הוא עמודה בצד המסך (מחשב) לוחצים על קישור כרגיל, בלי גרירה
      if (getComputedStyle(bar.current!).flexDirection === 'column') return
      if (!e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || !(e.target as Element).closest('a')) return
      touching.current = true
      bar.current!.setPointerCapture(e.pointerId)
      follow(e.clientX)
    },
    onPointerMove(e: PointerEvent) {
      if (!touching.current || !e.isPrimary) return
      if (near(e)) return follow(e.clientX)
      setHeld(null)
      rest()
    },
    onPointerUp(e: PointerEvent) {
      if (!touching.current || !e.isPrimary) return
      release()
      handled.current = true
      if (!near(e)) return rest()
      const all = boxes()
      const i = tabAt(all, e.clientX - origin())
      run(shape(all[i]!))
      pick(i)
    },
    // גלילה למעלה או למטה שהתחילה על הלשוניות מבטלת את הבחירה
    onPointerCancel() {
      if (!touching.current) return
      release()
      rest()
    },
    onClickCapture(e: MouseEvent) {
      if (handled.current) e.preventDefault()
      handled.current = false
    },
    // לחיצה ארוכה על קישור פותחת תפריט של הדפדפן באמצע הגרירה
    onContextMenu(e: MouseEvent) {
      if (touching.current) e.preventDefault()
    },
  }

  return { bar, pill, bubble, held, said, handlers }
}
