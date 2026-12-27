/*
 * מה שמקלידים במחשבון: שורה של סימנים, ובתוכה מבנים (שבר, שורש, חזקה) שלכל אחד שורות משלו.
 * כך מקלידים ישר לתוך קו השבר, כמו במחשבון מדעי.
 */

export type Kind = 'frac' | 'sqrt' | 'cbrt' | 'pow'
export interface Box {
  kind: Kind
  /** בשבר: מונה ומכנה. באחרים: שורה אחת */
  rows: Row[]
}
/** סימן אחד (ספרה, פעולה, ‏"sin(", ‏"Ans"), מספר שלם שהוכנס בלחיצה (‏"=30"), או מבנה */
export type Item = string | Box
export type Row = Item[]

export interface State {
  row: Row
  /** הדרך אל השורה שבה הסמן: באיזה מבנה, ובאיזו שורה שלו */
  path: { item: number; row: number }[]
  /** לפני איזה פריט בשורה הזאת הסמן */
  at: number
}

export const EMPTY: State = { row: [], path: [], at: 0 }

export function rowAt(row: Row, path: State['path']): Row {
  return path.reduce((found, step) => (found[step.item] as Box).rows[step.row]!, row)
}

/** מחליף את השורה שבסוף הדרך, בלי לשנות את הקודמת */
function replace(row: Row, path: State['path'], next: Row): Row {
  const [step, ...rest] = path
  if (!step) return next
  return row.map((item, i) => (i !== step.item ? item : { ...(item as Box), rows: (item as Box).rows.map((r, j) => (j === step.row ? replace(r, rest, next) : r)) }))
}

const change = (state: State, next: Row, at: number): State => ({ row: replace(state.row, state.path, next), path: state.path, at })

export function insert(state: State, ...items: Item[]): State {
  const row = rowAt(state.row, state.path)
  return change(state, [...row.slice(0, state.at), ...items, ...row.slice(state.at)], state.at + items.length)
}

/**
 * מספר שלם כפריט אחד: נמחק בבת אחת, מוצג במסגרת, ומחושב בסוגריים.
 * כך מספר שלילי בריבוע יוצא חיובי, וספרה שמוקלדת לידו לא נדבקת אליו
 */
export const whole = (text: string): Item => `=${text}`
export const isWhole = (item: string) => item.length > 1 && item.startsWith('=')

/** התרגיל כמו שהוא נשמר בהיסטוריה: Ans מוחלף במספר שהיה בו אז, כדי שהתוצאה לא תשתנה */
export const frozen = (row: Row, previous: string): Row =>
  row.map((item) => (item === 'Ans' ? whole(previous) : typeof item === 'string' ? item : { ...item, rows: item.rows.map((r) => frozen(r, previous)) }))

/** כל התרגיל חלקי 3.6 או כפול 3.6, גלוי על המסך. סוגריים פתוחים נסגרים קודם */
export function converted(row: Row, sign: '÷' | '×'): State {
  const open = row.reduce<number>((n, item) => n + (typeof item !== 'string' ? 0 : item.endsWith('(') ? 1 : item === ')' ? -1 : 0), 0)
  const all = [...row, ...Array<Item>(Math.max(0, open)).fill(')')]
  // מספר לבדו לא צריך סוגריים
  const one = isNumber(all) || (all.length === 1 && typeof all[0] === 'string')
  const next: Row = [...(one ? all : ['(', ...all, ')']), sign, '3', '.', '6']
  return { row: next, path: [], at: next.length }
}

/** איפה מתחיל המספר או הסוגריים שלפני הסמן. הם עולים למונה כשלוחצים על קו שבר */
function termStart(row: Row, at: number) {
  let start = at
  const last = row[at - 1]
  if (last === ')') {
    for (let depth = 0; start > 0; ) {
      const item = row[--start]!
      if (item === ')') depth++
      else if (typeof item === 'string' && item.endsWith('(') && --depth === 0) return start
    }
    return at
  }
  // חזקה הולכת עם מה שלפניה
  while (start > 0 && typeof row[start - 1] !== 'string' && (row[start - 1] as Box).kind === 'pow') start--
  if (start > 0 && typeof row[start - 1] !== 'string') return start - 1
  if (row[start - 1] === ')') return termStart(row, start)
  while (start > 0 && /^([\d.π]|e|Ans|=.+)$/.test(String(row[start - 1]))) start--
  return start
}

export function fraction(state: State): State {
  const row = rowAt(state.row, state.path)
  const start = termStart(row, state.at)
  const top = row.slice(start, state.at)
  const next = [...row.slice(0, start), { kind: 'frac' as const, rows: [top, []] }, ...row.slice(state.at)]
  return { row: replace(state.row, state.path, next), path: [...state.path, { item: start, row: top.length ? 1 : 0 }], at: 0 }
}

/** מבנה עם שורה אחת. filled: חזקה מוכנה כמו ² או ⁻¹, והסמן נשאר אחריה */
export function box(state: State, kind: 'sqrt' | 'cbrt' | 'pow', filled?: Row): State {
  const next = insert(state, { kind, rows: [filled ?? []] })
  return filled ? next : { row: next.row, path: [...state.path, { item: state.at, row: 0 }], at: 0 }
}

const out = (state: State, after: boolean): State => {
  const step = state.path.at(-1)!
  return { row: state.row, path: state.path.slice(0, -1), at: step.item + (after ? 1 : 0) }
}
const inside = (state: State, item: number, row: number, end: boolean): State => {
  const path = [...state.path, { item, row }]
  return { row: state.row, path, at: end ? rowAt(state.row, path).length : 0 }
}
const sibling = (state: State, row: number, at: number): State => ({ row: state.row, path: [...state.path.slice(0, -1), { item: state.path.at(-1)!.item, row }], at })
const boxOf = (state: State) => rowAt(state.row, state.path.slice(0, -1))[state.path.at(-1)!.item] as Box

export function left(state: State): State {
  if (state.at > 0) {
    const before = rowAt(state.row, state.path)[state.at - 1]!
    return typeof before === 'string' ? { ...state, at: state.at - 1 } : inside(state, state.at - 1, before.rows.length - 1, true)
  }
  const step = state.path.at(-1)
  if (!step) return state
  return step.row > 0 ? sibling(state, step.row - 1, boxOf(state).rows[step.row - 1]!.length) : out(state, false)
}

export function right(state: State): State {
  const row = rowAt(state.row, state.path)
  if (state.at < row.length) return typeof row[state.at] === 'string' ? { ...state, at: state.at + 1 } : inside(state, state.at, 0, false)
  const step = state.path.at(-1)
  if (!step) return state
  return step.row < boxOf(state).rows.length - 1 ? sibling(state, step.row + 1, 0) : out(state, true)
}

/** למעלה ולמטה עוברים בין מונה למכנה, גם מתוך מבנה שבתוכם */
export function vertical(state: State, to: 0 | 1): State {
  for (let depth = state.path.length - 1; depth >= 0; depth--) {
    const path = state.path.slice(0, depth + 1)
    const step = path[depth]!
    const parent = rowAt(state.row, path.slice(0, -1))[step.item] as Box
    if (parent.kind !== 'frac' || step.row === to) continue
    const next = [...path.slice(0, -1), { item: step.item, row: to }]
    return { row: state.row, path: next, at: rowAt(state.row, next).length }
  }
  return state
}

export function erase(state: State): State {
  const row = rowAt(state.row, state.path)
  if (state.at > 0) {
    const before = row[state.at - 1]!
    // מבנה מלא לא נמחק בלחיצה אחת: נכנסים אליו ומוחקים משם
    if (typeof before !== 'string' && before.rows.some((r) => r.length)) return left(state)
    return change(state, [...row.slice(0, state.at - 1), ...row.slice(state.at)], state.at - 1)
  }
  const step = state.path.at(-1)
  if (!step) return state
  if (step.row > 0) return left(state)
  // בתחילת מבנה: המבנה נעלם, ומה שהיה בו נשאר בשורה
  const parent = out(state, false)
  const around = rowAt(parent.row, parent.path)
  const kept = (around[step.item] as Box).rows.flat()
  return change(parent, [...around.slice(0, step.item), ...kept, ...around.slice(step.item + 1)], step.item)
}

/** השורה כתרגיל שהמחשב קורא. סוגריים שלא נסגרו נסגרים מעצמם, כמו במחשבון */
export function linear(row: Row, previous: string): string {
  let open = 0
  let text = ''
  /** איפה בטקסט מתחיל כל פריט */
  const starts: number[] = []
  row.forEach((item, i) => {
    starts.push(text.length)
    if (typeof item === 'string') {
      if (item.endsWith('(')) open++
      if (item === ')') open--
      text += item === 'Ans' ? `(${previous})` : isWhole(item) ? `(${item.slice(1)})` : item
      return
    }
    const [a, b] = item.rows.map((r) => linear(r, previous))
    if (item.kind === 'frac') text += `((${a})÷(${b}))`
    else if (item.kind === 'pow') {
      const before = row[i - 1]
      // חזקה על חזקה היא משמאל לימין: ‎(x²)⁻¹, ולא x בחזקת 2⁻¹
      if (typeof before === 'object' && before.kind === 'pow') {
        const from = starts[termStart(row, i)]!
        text = `${text.slice(0, from)}(${text.slice(from)})`
      }
      text += `^(${a})`
    } else text += `${item.kind === 'sqrt' ? '√' : '∛'}(${a})`
  })
  return text + ')'.repeat(Math.max(0, open))
}

/** שורה שהיא רק מספר: אין מה להראות אחרי ה־= */
export const isNumber = (row: Row) => row.every((item) => typeof item === 'string' && /^[\d.−-]$/.test(item))
