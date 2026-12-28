import { useLayoutEffect, useRef } from 'react'
import { MAX_NOTE } from './notes'
import './solution.css'

/** סימנים שקשה למצוא במקלדת של טלפון */
const SIGNS = ['Σ', '=', '·', '−', '²', '√', '½', 'θ', 'μ', 'Δ', '°', '→']

/** תיבה לטקסט ארוך ליד כל סעיף: נימוק, משוואות, הסבר */
export function NoteField({ id, value, onChange, locked }: { id: string; value: string; onChange: (text: string) => void; locked?: boolean }) {
  const box = useRef<HTMLTextAreaElement>(null)
  // התיבה גדלה עם הטקסט, כדי שלא יצטרכו לגלול בתוכה
  useLayoutEffect(() => {
    const el = box.current!
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 4}px`
  }, [value])
  function insert(sign: string) {
    const el = box.current!
    const { selectionStart: from, selectionEnd: to } = el
    if (value.length - (to - from) + sign.length > MAX_NOTE) return
    onChange(value.slice(0, from) + sign + value.slice(to))
    requestAnimationFrame(() => el.setSelectionRange(from + sign.length, from + sign.length))
  }
  return (
    <fieldset className="part note" disabled={locked}>
      <label htmlFor={id}>
        הסבר ונימוק <small>(משוואות, כוחות, למה)</small>
      </label>
      <textarea ref={box} id={id} rows={3} maxLength={MAX_NOTE} value={value} onChange={(e) => onChange(e.target.value)} />
      <div className="signs" role="group" aria-label="סימנים להוספה" dir="ltr">
        {SIGNS.map((sign) => (
          // לחיצה על סימן לא סוגרת את המקלדת
          <button key={sign} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => insert(sign)}>
            {sign}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** מה שנכתב, לקריאה */
export const NoteText = ({ text }: { text: string }) => (text.trim() ? <p className="note-text">{text}</p> : null)
