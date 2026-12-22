import { useEffect, useRef, useState, type ReactNode } from 'react'
import { errorText } from './errors'

/** כפתור לפעולה שקשה לחזור ממנה: לפני שהיא קורית מוצגת אזהרה, ורק אישור מבצע אותה. */
export function Confirm(props: {
  /** מה שכתוב על הכפתור */
  label: string
  className?: string
  title: string
  /** מה יקרה אם מאשרים */
  children: ReactNode
  /** מה שכתוב על כפתור האישור */
  action: string
  onConfirm: () => Promise<unknown>
}) {
  const { label, className = 'button', title, children, action, onConfirm } = props
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <Warning title={title} action={action} onConfirm={onConfirm} onClose={() => setOpen(false)}>
          {children}
        </Warning>
      )}
    </>
  )
}

function Warning(props: { title: string; children: ReactNode; action: string; onConfirm: () => Promise<unknown>; onClose: () => void }) {
  const { title, children, action, onConfirm, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => dialog.current?.showModal(), [])

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      dialog.current?.close()
    } catch (e) {
      setError(errorText(e))
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} className="warning" aria-label={title} onClose={onClose}>
      <h2>{title}</h2>
      <div>{children}</div>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        {/* הביטול ראשון, כדי שלחיצה בלי לקרוא לא תעשה נזק */}
        <button type="button" className="button" disabled={busy} onClick={() => dialog.current?.close()}>
          ביטול
        </button>
        <button type="button" className="button danger" disabled={busy} onClick={confirm}>
          {busy ? 'רגע…' : action}
        </button>
      </div>
    </dialog>
  )
}
