import { useLayoutEffect, useRef } from 'react'
import './foldarrow.css'

/** החץ של כל חלק שנפתח ונסגר. כשמשנים מצב, הוא נמחק ועט מצייר אותו לכיוון ההפוך,
 * וכשנפתח חלק אחד, האחרים נסגרים. שמים אותו בסוף ה־summary.
 * במקום שאינו details, נותנים לו את open, והסגירה של האחרים היא באחריות המסך. */
const STROKES = [
  // הזנב המסולסל, ואחריו הראש
  'M27 5c-9 1-13.500 6-10 9.500 3.200 3 8-.500 5.500-3.500-3-3.400-5.500 6-3.300 23',
  'M11.500 26.500c3.400 2.200 5.800 4.800 7.700 8 2-3.600 4.700-6.400 8.400-8.700',
]
const ERASE = 160
const [TAIL, HEAD] = [460, 240] as const
const LIFT = 80
const LEAVE = 220

export function FoldArrow({ open }: { open?: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  const change = useRef<(open: boolean) => void>(null)
  const first = useRef(open)

  useLayoutEffect(() => {
    const root = svg.current!
    const details = first.current === undefined ? root.closest('details') : null
    const ink = root.querySelector<SVGGElement>('.fold-ink')!
    const [shaft, head] = ink.querySelectorAll('path') as unknown as [SVGPathElement, SVGPathElement]
    const pen = root.querySelector<SVGGElement>('.fold-pen')!
    let shown = details ? details.open : !!first.current
    let frame = 0

    const turn = (open: boolean) => ink.setAttribute('transform', open ? 'rotate(180 20 20)' : '')
    /** איזה חלק מהקו מצויר, בין 0 ל־1 */
    const draw = (path: SVGPathElement, part: number) => {
      path.style.strokeDashoffset = String(1 - part)
      path.style.visibility = part > 0 ? '' : 'hidden'
    }
    const movePen = (x: number, y: number, seen = 1) => {
      pen.setAttribute('transform', shown ? `translate(${40 - x} ${40 - y})` : `translate(${x} ${y})`)
      pen.style.opacity = String(seen)
    }
    const rest = () => {
      turn(shown)
      draw(shaft, 1)
      draw(head, 1)
      pen.style.opacity = '0'
    }
    rest()

    /** רק חלק אחד פתוח בכל פעם. חלק שמכיל את זה, או שנמצא בתוכו, נשאר פתוח. */
    const closeOthers = (details: HTMLDetailsElement) => {
      const summary = details.querySelector('summary')!
      const before = summary.getBoundingClientRect().top
      for (const other of document.querySelectorAll<HTMLDetailsElement>('details[open]:has(> summary > .fold-arrow)')) {
        if (!other.contains(details) && !details.contains(other)) other.open = false
      }
      // כשנסגר חלק שמעל, הכותרת שלחצו עליה נשארת במקומה
      window.scrollBy({ top: summary.getBoundingClientRect().top - before, behavior: 'instant' })
    }

    const go = (next: boolean) => {
      if (next === shown) return
      shown = next
      cancelAnimationFrame(frame)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return rest()

      const at = (path: SVGPathElement, part: number) => path.getPointAtLength(path.getTotalLength() * part)
      const start = performance.now()

      const step = (now: number) => {
        let t = now - start
        if (t < ERASE) {
          // החץ הקודם נמחק מהסוף להתחלה
          turn(!shown)
          const left = 1 - t / ERASE
          draw(shaft, Math.min(1, left * 2))
          draw(head, Math.max(0, left * 2 - 1))
        } else {
          t -= ERASE
          turn(shown)
          const first = Math.min(1, t / TAIL)
          const second = Math.max(0, Math.min(1, (t - TAIL - LIFT) / HEAD))
          draw(shaft, first)
          draw(head, second)
          const after = t - TAIL - LIFT - HEAD
          if (after > LEAVE) return rest()
          if (t < TAIL) {
            const p = at(shaft, first)
            movePen(p.x, p.y)
          } else if (second === 0) {
            // העט מורם מהזנב אל תחילת הראש
            const from = at(shaft, 1)
            const to = at(head, 0)
            const k = (t - TAIL) / LIFT
            movePen(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k)
          } else {
            const p = at(head, second)
            movePen(p.x, p.y, after > 0 ? 1 - after / LEAVE : 1)
          }
        }
        frame = requestAnimationFrame(step)
      }
      step(start)
    }

    change.current = go
    const onToggle = () => {
      if (details!.open && !shown) closeOthers(details!)
      go(details!.open)
    }
    details?.addEventListener('toggle', onToggle)
    return () => {
      details?.removeEventListener('toggle', onToggle)
      cancelAnimationFrame(frame)
    }
  }, [])

  useLayoutEffect(() => {
    if (open !== undefined) change.current?.(open)
  }, [open])

  return (
    <svg ref={svg} className="fold-arrow" viewBox="0 0 40 40" aria-hidden="true">
      <g className="fold-ink">
        {STROKES.map((d) => (
          <path key={d} d={d} pathLength={1} />
        ))}
      </g>
      <g className="fold-pen">
        <g transform="rotate(40) scale(1.35)">
          <path className="nib" d="M0 0l-3.200-7h6.400z" />
          <path className="barrel" d="M-3.500-7h7v-15q0-3-3.500-3t-3.500 3z" />
          <path d="M-3.500-19h7" />
        </g>
      </g>
    </svg>
  )
}
