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
  /** לפעולה הרסנית במיוחד: כפתור האישור נפתח רק אחרי שמקלידים את זה */
  typed?: string
}) {
  const { label, className = 'button', title, children, action, onConfirm, typed } = props
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <Warning title={title} action={action} deletion={/\bdelete\b/.test(className)} typed={typed} onConfirm={onConfirm} onClose={() => setOpen(false)}>
          {children}
        </Warning>
      )}
    </>
  )
}

/** על המסך כמה רווחים נראים כאחד, ולכן כך גם משווים */
const oneSpaced = (text: string) => text.trim().replace(/\s+/g, ' ')

/** חלון האזהרה עצמו, לפעולה שלא מתחילה בכפתור משלה */
export function Warning(props: {
  title: string
  children: ReactNode
  action: string
  /** מה שכתוב על כפתור הביטול */
  cancel?: string
  typed?: string
  /** מחיקה: החלון כולו באדום */
  deletion?: boolean
  onConfirm: () => Promise<unknown>
  onClose: () => void
}) {
  const { title, children, action, cancel = 'ביטול', typed, deletion, onConfirm, onClose } = props
  const [written, setWritten] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    // בלי זה הדפדפן בוחר את שדה ההקלדה, והמקלדת נפתחת ומסתירה את האזהרה
    back.current?.focus()
  }, [])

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
    <dialog ref={dialog} className={deletion ? 'warning deletion' : 'warning'} aria-label={title} onClose={onClose}>
      <h2>{title}</h2>
      <div>{children}</div>
      {typed !== undefined && (
        <label>
          כדי לאשר, כתבו: <bdi>{typed}</bdi>
          <input value={written} autoComplete="off" onChange={(e) => setWritten(e.target.value)} />
        </label>
      )}
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        {/* הביטול ראשון, כדי שלחיצה בלי לקרוא לא תעשה נזק */}
        <button ref={back} type="button" className="button" disabled={busy} onClick={() => dialog.current?.close()}>
          {cancel}
        </button>
        <button type="button" className={deletion ? 'button delete' : 'button danger'} disabled={busy || (typed !== undefined && oneSpaced(written) !== oneSpaced(typed))} onClick={confirm}>
          {busy ? 'רגע…' : action}
        </button>
      </div>
    </dialog>
  )
}
