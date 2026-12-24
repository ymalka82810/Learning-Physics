import { inNotation, toNotation, type Notation } from '../questions/notation'

/** העותק האחרון של מה שהמורה קבע, כדי שהסימונים יהיו נכונים עוד לפני שהכיתה נטענת */
const KEY = 'notation'

function load(): Notation {
  try {
    return toNotation(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
  } catch {
    // אין דפדפן (בבדיקות), או שהעותק לא קריא
    return toNotation({})
  }
}

// נטען בשימוש הראשון, כי הבדיקות מייבאות את הקובץ בלי דפדפן
let chosen: Notation | undefined
export const currentNotation = () => (chosen ??= load())

export function setNotation(next: Notation) {
  chosen = next
  localStorage.setItem(KEY, JSON.stringify(next))
}

/** נוסחה או סימון, כמו שמסמנים בכיתה */
export const written = (math: string) => inNotation(math, currentNotation())

/** משפט בעברית שיש בו סימונים. לא לטקסט שהמורה או התלמיד כתבו בעצמם */
export const said = (text: string) => inNotation(text, currentNotation(), true)
