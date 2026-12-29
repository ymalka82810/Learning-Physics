import { useEffect, useRef, useState, type ReactNode } from 'react'

const PATHS = {
  dots: 'M12 5h.01M12 12h.01M12 19h.01',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5c-.7.7-1 1.5-1 2.5H9c0-1-.3-1.8-1-2.5A6 6 0 0 1 12 3z',
  solution: 'M4 7l2 2 3-4M4 17l2 2 3-4M13 7h7M13 17h7',
  formula: 'M17 5H7l6 7-6 7h10',
  help: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
}

export function MenuIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/**
 * שלוש הנקודות שמעל ההדגמה. הפריטים נשארים בדף גם כשהתפריט סגור,
 * כדי שחלון שאחד מהם פתח לא ייסגר יחד איתו.
 */
export function QuestionMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div className="qmenu" ref={root}>
      <button type="button" className="button small qmenu-toggle" aria-label="רמז, פתרון, נוסחה ועזרה" aria-expanded={open} onClick={() => setOpen(!open)}>
        <MenuIcon name="dots" />
        <span className="qmenu-label">רמז ועזרה</span>
      </button>
      <div className="qmenu-list" hidden={!open} onClick={() => setOpen(false)}>
        {children}
      </div>
    </div>
  )
}
