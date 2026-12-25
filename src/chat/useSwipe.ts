import { useRef, useState, type PointerEvent } from 'react'
import { intent, mayStart, stretch, THRESHOLD } from './swipe'

/**
 * החלקה באצבע על הודעה. הגלילה נשארת של הדפדפן (touch-action ב־chat.css), והוא מבטל את ההחלקה כשגוללים.
 * inward: לאן אמצע המסך, 1 ימינה ו־1- שמאלה.
 */
export function useSwipe(inward: 1 | -1, enabled: boolean, onReply: () => void) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const [on, setOn] = useState(false)
  const [ready, setReady] = useState(false)

  const move = (row: HTMLElement, pulled: number) => {
    row.style.setProperty('--pull', `${stretch(pulled) * inward}px`)
    row.style.setProperty('--part', `${Math.min(1, Math.max(0, pulled) / THRESHOLD)}`)
  }
  function stop(e: PointerEvent<HTMLElement>) {
    if (start.current?.id !== e.pointerId) return
    start.current = null
    setOn(false)
    setReady(false)
    move(e.currentTarget, 0)
  }

  return {
    on,
    ready,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        // במחשב מגיבים מהבר שלמעלה. סרגל ההקלטה נגרר בעצמו
        if (!enabled || !e.isPrimary || e.pointerType === 'mouse' || (e.target as Element).closest('input, dialog')) return
        if (mayStart(e.clientX, window.innerWidth)) start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const from = start.current
        if (from?.id !== e.pointerId) return
        const dx = e.clientX - from.x
        if (!on) {
          const what = intent(dx, e.clientY - from.y, inward)
          if (what === 'other') start.current = null
          if (what !== 'swipe') return
          e.currentTarget.setPointerCapture(e.pointerId)
          setOn(true)
        }
        const now = dx * inward >= THRESHOLD
        if (now && !ready) navigator.vibrate?.(12)
        setReady(now)
        move(e.currentTarget, dx * inward)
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
