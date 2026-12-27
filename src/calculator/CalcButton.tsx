import { useEffect, useRef, useState } from 'react'
import { useSessionState } from '../account/session'
import { Calculator } from './Calculator'

/** כפתור המחשבון שליד תשובה. בינתיים רק אצל מנהלי האתר, עד שיוחאי יחליט לפתוח לתלמידים */
export function CalcButton({ onCopy }: { onCopy?: (text: string) => void }) {
  const session = useSessionState()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  // הכפתור ושדה התשובה נגללים אל מעל המחשבון, כדי שלא יסתיר אותם
  useEffect(() => {
    if (open) button.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [open])
  if (session.status !== 'in' || !session.owner) return null
  return (
    <>
      <button ref={button} type="button" className="button small calc-open" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 3h14v18H5zM8 6h8v4H8zM8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" />
        </svg>
        מחשבון
      </button>
      {open && <Calculator onCopy={onCopy} onClose={() => setOpen(false)} />}
    </>
  )
}
