import { Scientists } from './Scientists'
import './play.css'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '-']
const NAMES: Record<string, string> = { '.': 'נקודה עשרונית', '-': 'מינוס' }

/** מקלדת המספרים של האתר, צמודה לתחתית המסך. נפתחת ונסגרת דרך NumberField. */
export function Keypad(props: { open: boolean; onPress: (key: string) => void; onErase: () => void; onClose: () => void }) {
  const { open, onPress, onErase, onClose } = props
  return (
    // הלחיצה לא לוקחת את הסמן משדה התשובה
    <div className="keypad" data-open={open || undefined} onMouseDown={(e) => e.preventDefault()}>
      <Scientists />
      <div className="key-board">
        <button type="button" className="hide" aria-label="סגירת המקלדת" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
        <div className="keys" dir="ltr">
          {KEYS.map((key) => (
            <button type="button" key={key} aria-label={NAMES[key]} onClick={() => onPress(key)}>
              {key === '-' ? '−' : key}
            </button>
          ))}
          <button type="button" className="erase" aria-label="מחיקת ספרה" onClick={onErase}>
            ⌫
          </button>
          {/* נסגרת, כדי שיראו אם התשובה נכונה */}
          <button type="submit" className="send" onClick={onClose}>
            בדיקה
          </button>
        </div>
      </div>
    </div>
  )
}
