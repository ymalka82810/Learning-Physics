import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { useSession } from '../account/session'
import { Confirm } from '../shared/Confirm'
import { helpTitle } from '../help/help'
import { go } from '../shared/router'
import { chatRoute, filePath, isMine, messagePath, removeMessage, type ChatPlace, type Message } from './chat'
import { useFile, useNear } from './files'
import { Poll } from './Poll'
import { withLinks } from './text'
import { Voice } from './Voice'

/** צבע קבוע לשם של כל אחד, כמו בקבוצה */
const COLORS = 6
const colorOf = (uid: string) => [...uid].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 7) % COLORS

/** הודעה אחת. לחיצה עליה פותחת העתקה ומחיקה. */
export function Bubble({ message: m, place, teacher, first }: { message: Message; place: ChatPlace; teacher: boolean; first: boolean }) {
  const { user } = useSession()
  const [open, setOpen] = useState(false)
  const mine = isMine(m, user.uid, teacher)
  const canDelete = mine || teacher
  const menu = canDelete || m.kind === 'text'

  function toggle(e: MouseEvent | KeyboardEvent) {
    // לחיצה על כפתור או קישור בתוך ההודעה, או סימון טקסט, הם לא בקשה לתפריט
    if ((e.target as Element).closest('button, a, input, dialog') || window.getSelection()?.toString()) return
    setOpen(!open)
  }

  return (
    <div className="msg" data-mine={mine || undefined} data-first={first || undefined}>
      <div
        className="msg-box"
        data-kind={m.kind}
        tabIndex={menu ? 0 : undefined}
        onClick={menu ? toggle : undefined}
        onKeyDown={(e) => menu && e.key === 'Enter' && e.target === e.currentTarget && toggle(e)}
      >
        {!mine && first && !place.uid && (
          <strong className="msg-name" data-color={colorOf(m.uid)}>
            {m.name}
            {m.fromAdmin && <span className="msg-role">מורה</span>}
          </strong>
        )}
        {/* בשיחה פרטית יכולים לענות כמה מנהלים, ולכן התלמיד רואה מי */}
        {!mine && first && place.uid && m.fromAdmin && <strong className="msg-name">{m.name}</strong>}
        {m.kind === 'image' && <Picture path={filePath(place, m.id)} size={m.size} from={m.name} />}
        {m.kind === 'voice' && <Voice path={filePath(place, m.id)} seconds={m.seconds} />}
        {/* כפתור ולא קישור, כדי שלא תהיה כתובת להעתיק למקום אחר */}
        {m.kind === 'question' && (
          <button type="button" className="msg-help" onClick={() => go(`${chatRoute(place)}/question/${m.id}`)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9.2 9.2a2.9 2.9 0 1 1 4 2.7c-.8.4-1.2.9-1.2 1.9M12 17v.1M12 3a9 9 0 1 0 .1 0" />
            </svg>
            <span>
              <strong>{helpTitle(m.question)}</strong>
              <small>לפתיחת השאלה</small>
            </span>
          </button>
        )}
        {m.kind === 'poll' ? <Poll message={m} path={messagePath(place, m.id)} teacher={teacher} /> : m.text && <p dir="auto">{withLinks(m.text)}</p>}
        <small className="msg-time">
          {m.at?.toDate().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
          {mine && (
            <svg viewBox="0 0 16 12" role="img" aria-label={m.pending ? 'נשלחת' : 'נשלחה'}>
              <path d={m.pending ? 'M8 1a5 5 0 1 0 .1 0M8 3v3l2 1' : 'M3 6l3.5 3.5L13 2.5'} />
            </svg>
          )}
        </small>
      </div>
      {open && (
        <div className="msg-menu">
          {m.kind === 'text' && (
            <button type="button" className="button small" onClick={() => void navigator.clipboard.writeText(m.text).then(() => setOpen(false), console.error)}>
              העתקה
            </button>
          )}
          {canDelete && (
            <Confirm label="מחיקה" className="button small delete" title="למחוק את ההודעה?" action="כן, למחוק" onConfirm={() => removeMessage(place, m)}>
              <p>היא תיעלם אצל כולם.</p>
            </Confirm>
          )}
        </div>
      )}
    </div>
  )
}

function Picture({ path, size: [width, height], from }: { path: string; size: [number, number]; from: string }) {
  const [box, near] = useNear<HTMLButtonElement>()
  const { url, failed } = useFile(path, near)
  const [big, setBig] = useState(false)
  // צילום מסך ארוך מוצג חתוך, ונפתח במלואו בלחיצה
  const ratio = Math.max(width / height, 0.7)
  return (
    <>
      <button ref={box} type="button" className="msg-picture" style={{ aspectRatio: ratio }} disabled={!url} onClick={() => setBig(true)} aria-label={`תמונה מאת ${from}, פתיחה`}>
        {url && <img src={url} alt="" />}
        {!url && <span>{failed ? 'התמונה לא נטענה' : 'התמונה בדרך…'}</span>}
      </button>
      {big && url && <Viewer url={url} onClose={() => setBig(false)} />}
    </>
  )
}

function Viewer({ url, onClose }: { url: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog ref={dialog} className="viewer" aria-label="תמונה" onClose={onClose} onClick={() => dialog.current?.close()}>
      <img src={url} alt="" />
      <button type="button" className="button small">
        סגירה
      </button>
    </dialog>
  )
}
