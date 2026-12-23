import { Scientists } from './Scientists'
import './play.css'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '-']
/** מחשבון: אותן ספרות, עם פעולות חשבון בצד. ⌫ הוא כפתור המחיקה */
const CALCULATOR = ['1', '2', '3', '÷', '(', '4', '5', '6', '×', ')', '7', '8', '9', '-', '√', '.', '0', '⌫', '+', '²']
const NAMES: Record<string, string> = { '.': 'נקודה עשרונית', '-': 'מינוס', '÷': 'חלקי', '×': 'כפול', '+': 'ועוד', '√': 'שורש', '²': 'בריבוע', '(': 'פתיחת סוגריים', ')': 'סגירת סוגריים' }

/** מקלדת המספרים של האתר, צמודה לתחתית המסך. נפתחת ונסגרת דרך NumberField. */
export function Keypad(props: { calculator?: boolean; /** מה כתוב על הכפתור כשהוא רק סוגר, ולא בודק תשובה */ done?: string; open: boolean; onPress: (key: string) => void; onErase: () => void; onClose: () => void }) {
  const { calculator, done, open, onPress, onErase, onClose } = props
  const erase = (
    <button type="button" key="erase" className="erase" aria-label="מחיקת ספרה" onClick={onErase}>
      ⌫
    </button>
  )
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
        <div className="keys" dir="ltr" data-calculator={calculator}>
          {(calculator ? CALCULATOR : KEYS).map((key) =>
            key === '⌫' ? (
              erase
            ) : (
              <button type="button" key={key} aria-label={NAMES[key]} onClick={() => onPress(key)}>
                {key === '-' ? '−' : key}
              </button>
            ),
          )}
          {!calculator && erase}
          {/* נסגרת, כדי שיראו אם התשובה נכונה */}
          <button type={done ? 'button' : 'submit'} className="send" onClick={onClose}>
            {done ?? 'בדיקה'}
          </button>
        </div>
      </div>
    </div>
  )
}
