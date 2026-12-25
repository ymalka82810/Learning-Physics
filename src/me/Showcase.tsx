import { useEffect, useRef, useState, type ReactNode } from 'react'
import './show.css'

/**
 * פרס מהאוסף בגדול, בכרטיס צף: כניסה איטית, מה זה ועל מה קיבלתם אותו.
 * more הוא הסיפור המורחב, ונפתח בכפתור ״!״ שמעל הפרס
 */
export function Showcase({ title, art, why, more, onClose }: { title: string; art: ReactNode; why: ReactNode; more?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [told, setTold] = useState(false)
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog ref={dialog} className="showcase" aria-label={title} onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div className="showcase-card">
        {more && (
          <button type="button" className="showcase-more" aria-expanded={told} aria-label="לקרוא עוד על זה" title="לקרוא עוד על זה" onClick={() => setTold(!told)} autoFocus>
            !
          </button>
        )}
        {told && <p className="showcase-story">{more}</p>}
        <div className="showcase-art">{art}</div>
        <h2>{title}</h2>
        <div className="showcase-why">{why}</div>
        <button type="button" className="button primary" onClick={() => dialog.current?.close()}>
          סגירה
        </button>
      </div>
    </dialog>
  )
}
