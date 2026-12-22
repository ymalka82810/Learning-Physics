import { Scientists } from './Scientists'
import './play.css'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '-']
const NAMES: Record<string, string> = { '.': 'נקודה עשרונית', '-': 'מינוס' }

/** מקלדת המספרים של האתר. אפשר גם להקליד במקלדת של המחשב. */
export function Keypad({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    // הלחיצה לא לוקחת את הסמן משדה התשובה
    <div className="keypad" onPointerDown={(e) => e.preventDefault()}>
      <Scientists />
      <div className="keys" dir="ltr">
        {KEYS.map((key) => (
          <button type="button" key={key} aria-label={NAMES[key]} onClick={() => onChange(value + key)}>
            {key === '-' ? '−' : key}
          </button>
        ))}
        <button type="button" className="erase" aria-label="מחיקת ספרה" disabled={!value} onClick={() => onChange(value.slice(0, -1))}>
          ⌫
        </button>
        <button type="submit" className="send">
          בדיקה
        </button>
      </div>
    </div>
  )
}
