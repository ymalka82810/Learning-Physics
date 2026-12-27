import { useEffect, useRef, useState } from 'react'
import { Warning } from '../shared/Confirm'
import type { actionsFor } from './actions'
import { Icon } from './Icon'

/** הבר שמחליף את ראש הצ'אט כשהודעה מסומנת. מוצג בו רק מה שמותר לעשות לה עכשיו. */
export function ActionBar(props: {
  can: ReturnType<typeof actionsFor>
  mine: boolean
  onClose: () => void
  onReply: () => void
  onCopy: () => void
  onEdit: () => void
  onRemove: () => Promise<unknown>
  /** מי קיבל ומי קרא. null כשאין */
  onInfo: (() => void) | null
}) {
  const { can, mine, onClose, onReply, onCopy, onEdit, onRemove, onInfo } = props
  const [asking, setAsking] = useState(false)
  const close = useRef(onClose)
  close.current = onClose
  const bar = useRef<HTMLDivElement>(null)
  // הזמן לעריכה ולמחיקה נגמר גם כשהבר פתוח
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => tick((n) => n + 1), 10_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    bar.current?.querySelector('button')?.focus({ preventScroll: true })
    // Escape, ובאנדרואיד גם ״אחורה״, סוגרים את הבר ולא יוצאים מהצ'אט
    if ('CloseWatcher' in window) {
      const watcher = new CloseWatcher()
      watcher.onclose = () => close.current()
      return () => watcher.destroy()
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && close.current()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])

  return (
    <div className="chat-actions" ref={bar} role="toolbar" aria-label="פעולות על ההודעה">
      <button type="button" aria-label="ביטול הסימון" title="ביטול הסימון" onClick={onClose}>
        <Icon name="close" />
      </button>
      <i />
      {can.reply && (
        <button type="button" aria-label="תגובה" title="תגובה" onClick={onReply}>
          <Icon name="reply" />
        </button>
      )}
      {onInfo && (
        <button type="button" aria-label="פרטי קריאה" title="פרטי קריאה" onClick={onInfo}>
          <Icon name="info" />
        </button>
      )}
      {can.copy && (
        <button type="button" aria-label="העתקה" title="העתקה" onClick={onCopy}>
          <Icon name="copy" />
        </button>
      )}
      {can.edit && (
        <button type="button" aria-label="עריכה" title="עריכה" onClick={onEdit}>
          <Icon name="edit" />
        </button>
      )}
      {can.remove && (
        <button type="button" className="delete-icon" aria-label="מחיקה" title="מחיקה" onClick={() => setAsking(true)}>
          <Icon name="trash" />
        </button>
      )}
      {asking && (
        <Warning title={mine ? 'למחוק את ההודעה?' : 'למחוק הודעה של מישהו אחר?'} action="כן, למחוק" deletion onConfirm={onRemove} onClose={() => setAsking(false)}>
          <p>היא תיעלם אצל כולם.</p>
        </Warning>
      )}
    </div>
  )
}
