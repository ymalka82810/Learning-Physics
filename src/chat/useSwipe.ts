import { useRef, useState, type PointerEvent } from 'react'
import { intent, mayStart, stretch, THRESHOLD } from './swipe'

/**
 * החלקה באצבע על הודעה. הגלילה נשארת של הדפדפן (touch-action ב־chat.css), והוא מבטל את ההחלקה כשגוללים.
 * לשני הצדדים: הכיוון נקבע בתחילת התנועה, 1 ימינה ו־1- שמאלה.
 */
export function useSwipe(enabled: boolean, onReply: () => void) {
  const start = useRef<{ x: number; y: number; id: number; way: 1 | -1 } | null>(null)
  const [on, setOn] = useState(false)
  const [ready, setReady] = useState(false)

  const move = (row: HTMLElement, pulled: number, way: 1 | -1) => {
    row.dataset.way = way > 0 ? 'right' : 'left'
    row.style.setProperty('--pull', `${stretch(pulled) * way}px`)
    row.style.setProperty('--part', `${Math.min(1, Math.max(0, pulled) / THRESHOLD)}`)
  }
  function stop(e: PointerEvent<HTMLElement>) {
    if (start.current?.id !== e.pointerId) return
    const { way } = start.current
    start.current = null
    setOn(false)
    setReady(false)
    move(e.currentTarget, 0, way)
  }

  return {
    on,
    ready,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        // במחשב מגיבים מהבר שלמעלה. סרגל ההקלטה נגרר בעצמו
        if (!enabled || !e.isPrimary || e.pointerType === 'mouse' || (e.target as Element).closest('input, dialog')) return
        if (mayStart(e.clientX, window.innerWidth)) start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, way: 1 }
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const from = start.current
        if (from?.id !== e.pointerId) return
        const dx = e.clientX - from.x
        if (!on) {
          const what = intent(dx, e.clientY - from.y)
          if (what === 'other') start.current = null
          if (what !== 'swipe') return
          from.way = dx > 0 ? 1 : -1
          e.currentTarget.setPointerCapture(e.pointerId)
          setOn(true)
        }
        const now = dx * from.way >= THRESHOLD
        if (now && !ready) navigator.vibrate?.(12)
        setReady(now)
        move(e.currentTarget, dx * from.way, from.way)
      },
      onPointerUp(e: PointerEvent<HTMLElement>) {
        const done = ready && start.current?.id === e.pointerId
        stop(e)
        if (done) onReply()
      },
      onPointerCancel: stop,
    },
  }
}
