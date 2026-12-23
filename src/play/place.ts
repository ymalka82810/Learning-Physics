export interface Place {
  up: boolean
  /** לאיזה קצה של הכפתור הרשימה צמודה, כדי שלא תצא מהמסך */
  side: 'left' | 'right'
  height: number
}

/** הרווח בין הרשימה לכפתור ולקצה המסך */
const GAP = 14
const MOST = 340

/** פותחים למטה כשיש מקום, ולמעלה כששם יש יותר. רשימה ארוכה מהמקום נגללת. */
export function placeMenu(field: { top: number; bottom: number; left: number; right: number }, wanted: number, screen: { top: number; bottom: number; width: number }): Place {
  const below = screen.bottom - field.bottom - GAP
  const above = field.top - screen.top - GAP
  const need = Math.min(wanted, MOST)
  const up = need > below && above > below
  return {
    up,
    side: field.left + field.right > screen.width ? 'right' : 'left',
    height: Math.max(96, Math.min(need, up ? above : below)),
  }
}
