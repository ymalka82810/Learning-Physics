import { box, erase, fraction, insert, left, right, vertical, type State } from './editor'

export interface Key {
  /** מה כתוב על המקש */
  label: string
  name: string
  /** מה הוא עושה לשורה. חסר ב־SHIFT, ‏AC, ‏S⇔D ו־= */
  run?: (state: State) => State
  /** תרגיל חדש אחרי = מתחיל מהתוצאה הקודמת, כמו ‎+ או x² */
  continues?: boolean
  /** מקש שרק מזיז או מוחק */
  moves?: boolean
  look?: 'dark' | 'number' | 'green'
  /** מה המקש עושה אחרי SHIFT, כתוב מעליו */
  shift?: Key
}

const type = (label: string, name: string, ...items: string[]): Key => ({ label, name, run: (s) => insert(s, ...items) })
const sign = (label: string, name: string, item: string): Key => ({ ...type(label, name, item), continues: true, look: 'number' })
const digit = (d: string, shift?: Key): Key => ({ ...type(d, d, d), look: 'number', shift })
const fn = (label: string, name: string, item: string): Key => ({ ...type(label, name, item), look: 'dark' })
const power = (label: string, name: string, exponent?: string[]): Key => ({ label, name, run: (s) => box(s, 'pow', exponent), continues: true, look: 'dark' })
const arrow = (label: string, name: string, run: (s: State) => State): Key => ({ label, name, run, moves: true, look: 'dark' })

/** החיצים יושבים בצלב אחד, בפינה הימנית העליונה, על מקום של ארבעה מקשים */
export const ARROWS: Key[] = [
  arrow('▲', 'למעלה', (s) => vertical(s, 0)),
  arrow('◀', 'שמאלה', left),
  arrow('▶', 'ימינה', right),
  arrow('▼', 'למטה', (s) => vertical(s, 1)),
]

/** הסדר של שאר המקלדת, חמישה בשורה, כמו במחשבון מדעי. בשתי השורות הראשונות שלושה, לצד החיצים */
export const KEYS: Key[] = [
  { label: 'SHIFT', name: 'shift', look: 'dark' },
  power('xⁿ', 'בחזקת'),
  power('x⁻¹', 'בחזקת מינוס אחת', ['-', '1']),

  { label: 'a/b', name: 'קו שבר', run: fraction, continues: true, look: 'dark' },
  { label: '√', name: 'שורש', run: (s) => box(s, 'sqrt'), look: 'dark', shift: { label: '∛', name: 'שורש שלישי', run: (s) => box(s, 'cbrt') } },
  { ...power('x²', 'בריבוע', ['2']), shift: power('x³', 'בשלישית', ['3']) },

  { ...fn('sin', 'סינוס', 'sin('), shift: fn('sin⁻¹', 'סינוס הפוך', 'asin(') },
  { ...fn('cos', 'קוסינוס', 'cos('), shift: fn('cos⁻¹', 'קוסינוס הפוך', 'acos(') },
  { ...fn('tan', 'טנגנס', 'tan('), shift: fn('tan⁻¹', 'טנגנס הפוך', 'atan(') },
  fn('(', 'פתיחת סוגריים', '('),
  fn(')', 'סגירת סוגריים', ')'),

  { ...fn('log', 'לוגריתם', 'log('), shift: { label: '10ⁿ', name: 'עשר בחזקת', run: (s) => box(insert(s, '1', '0'), 'pow') } },
  { ...fn('ln', 'לוגריתם טבעי', 'ln('), shift: { label: 'eⁿ', name: 'e בחזקת', run: (s) => box(insert(s, 'e'), 'pow') } },
  fn('(−)', 'מספר שלילי', '-'),
  fn('π', 'פאי', 'π'),
  { label: 'S⇔D', name: 'מעבר בין שבר לעשרוני', look: 'dark' },

  digit('7'),
  digit('8'),
  digit('9'),
  { label: 'DEL', name: 'מחיקה', run: erase, moves: true, look: 'green' },
  { label: 'AC', name: 'ניקוי', look: 'green' },

  digit('4'),
  digit('5'),
  digit('6'),
  sign('×', 'כפול', '×'),
  sign('÷', 'חלקי', '÷'),

  digit('1'),
  digit('2'),
  digit('3'),
  sign('+', 'ועוד', '+'),
  sign('−', 'מינוס', '-'),

  digit('0'),
  digit('.'),
  { label: '×10ⁿ', name: 'כפול עשר בחזקת', run: (s) => box(insert(s, '×', '1', '0'), 'pow'), continues: true, look: 'number' },
  { ...type('Ans', 'התוצאה הקודמת', 'Ans'), look: 'number' },
  { label: '=', name: 'שווה', look: 'number' },
]

/** מקשים של מקלדת מחשב */
export const TYPED: Record<string, string> = { '*': '×', '/': 'a/b', '-': '−', '^': 'xⁿ', Backspace: 'DEL', ArrowLeft: '◀', ArrowRight: '▶', ArrowUp: '▲', ArrowDown: '▼', Enter: '=' }
