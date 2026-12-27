import { useEffect, useRef, type ReactNode } from 'react'

/** חלון קטן מעל הצ'אט. לחיצה בחוץ, Escape ו״אחורה״ סוגרים */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    // שדה שמסומן data-focus מקבל את הסמן, וכך המקלדת נפתחת מיד
    dialog.current?.querySelector<HTMLElement>('[data-focus]')?.focus()
  }, [])
  return (
    <dialog ref={dialog} className="chat-sheet" aria-label={title} onClose={onClose} onClick={(e) => (e.stopPropagation(), e.target === e.currentTarget && dialog.current?.close())}>
      <div>
        <header>
          <h2>{title}</h2>
          <button type="button" className="button small quiet" onClick={() => dialog.current?.close()}>
            סגירה
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
