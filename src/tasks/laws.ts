import { calculate, type Sum } from './calc'

/** גודל בנוסחה */
export interface Quantity {
  sign: string
  name: string
  unit: string
  /** תוצאה שלילית אומרת שהנתונים לא מתאימים, למשל זמן שלילי */
  positive?: boolean
}

/** פונקציה שהאתר מחשב לפיה: המורה בוחר מה מחפשים ומקליד את שאר הגדלים. */
export interface Law {
  id: string
  group: string
  name: string
  quantities: Quantity[]
  /** לכל גודל שאפשר לחשב: הנוסחה שלו. אותה כתיבה מוצגת לתלמיד ומחושבת ב־calc.ts */
  find: Record<string, string>
}

const x: Quantity = { sign: 'Δx', name: 'ההעתק', unit: 'm' }
const v: Quantity = { sign: 'v', name: 'המהירות', unit: 'm/s' }
const vEnd: Quantity = { sign: 'v', name: 'המהירות בסוף', unit: 'm/s' }
const v0: Quantity = { sign: 'v₀', name: 'המהירות בהתחלה', unit: 'm/s' }
const a: Quantity = { sign: 'a', name: 'התאוצה', unit: 'm/s²' }
const t: Quantity = { sign: 't', name: 'הזמן', unit: 's', positive: true }
const h: Quantity = { sign: 'h', name: 'הגובה', unit: 'm', positive: true }
export const GRAVITY = 'g'
const g: Quantity = { sign: GRAVITY, name: 'תאוצת הכובד', unit: 'm/s²', positive: true }
const m: Quantity = { sign: 'm', name: 'המסה', unit: 'kg', positive: true }
const F: Quantity = { sign: 'ΣF', name: 'שקול הכוחות', unit: 'N' }
const W: Quantity = { sign: 'W', name: 'המשקל', unit: 'N', positive: true }
const N: Quantity = { sign: 'N', name: 'הכוח הנורמלי', unit: 'N', positive: true }
const f: Quantity = { sign: 'f', name: 'כוח החיכוך', unit: 'N', positive: true }
const mu: Quantity = { sign: 'μ', name: 'מקדם החיכוך', unit: '', positive: true }
const angle: Quantity = { sign: 'θ', name: 'זווית המדרון', unit: '°', positive: true }

const R: Quantity = { sign: 'R', name: 'רדיוס המסלול', unit: 'm', positive: true }
const aR: Quantity = { sign: 'aᵣ', name: 'התאוצה הצנטריפטלית', unit: 'm/s²', positive: true }
const speed: Quantity = { ...v, positive: true }
const period: Quantity = { sign: 'T\u2060', name: 'זמן המחזור', unit: 's', positive: true }
const freq: Quantity = { sign: 'f\u2060', name: 'התדירות', unit: 'Hz', positive: true }
const omega: Quantity = { sign: 'ω', name: 'המהירות הזוויתית', unit: 'rad/s', positive: true }

const CIRCLE = 'תנועה מעגלית'
const MOTION = 'תנועה'
const FALL = 'נפילה וזריקה'
const FORCE = 'כוחות'

export const LAWS: Law[] = [
  { id: 'steady', group: MOTION, name: 'מהירות קבועה או ממוצעת', quantities: [x, v, t], find: { v: 'Δx / t', Δx: 'v · t', t: 'Δx / v' } },
  {
    id: 'speed-up',
    group: MOTION,
    name: 'תאוצה, מהירויות וזמן',
    quantities: [v0, vEnd, a, t],
    find: { a: '(v − v₀) / t', v: 'v₀ + a · t', t: '(v − v₀) / a', 'v₀': 'v − a · t' },
  },
  {
    id: 'distance',
    group: MOTION,
    name: 'העתק בתאוצה קבועה, עם זמן',
    quantities: [x, v0, a, t],
    find: {
      Δx: 'v₀ · t + (a · t²) / 2',
      'v₀': 'Δx / t − (a · t) / 2',
      a: '(2 · (Δx − v₀ · t)) / t²',
      t: '(√(v₀² + 2 · a · Δx) − v₀) / a',
    },
  },
  {
    id: 'no-time',
    group: MOTION,
    name: 'העתק בתאוצה קבועה, בלי זמן',
    quantities: [x, v0, vEnd, a],
    find: { v: '√(v₀² + 2 · a · Δx)', Δx: '(v² − v₀²) / (2 · a)', a: '(v² − v₀²) / (2 · Δx)', 'v₀': '√(v² − 2 · a · Δx)' },
  },
  { id: 'fall-time', group: FALL, name: 'נפילה חופשית: גובה וזמן', quantities: [h, g, t], find: { t: '√((2 · h) / g)', h: '(g · t²) / 2' } },
  { id: 'fall-speed', group: FALL, name: 'נפילה חופשית: גובה ומהירות', quantities: [h, g, { ...vEnd, positive: true }], find: { v: '√(2 · g · h)', h: 'v² / (2 · g)' } },
  {
    id: 'throw-up',
    group: FALL,
    name: 'זריקה למעלה: הגובה המרבי',
    quantities: [h, g, { ...v0, positive: true }],
    find: { h: 'v₀² / (2 · g)', 'v₀': '√(2 · g · h)' },
  },
  {
    id: 'throw-time',
    group: FALL,
    name: 'זריקה למעלה: הזמן עד הגובה המרבי',
    quantities: [g, { ...v0, positive: true }, t],
    find: { t: 'v₀ / g', 'v₀': 'g · t' },
  },
  {
    id: 'throw-far',
    group: FALL,
    name: 'זריקה אופקית: כמה רחוק',
    quantities: [{ ...x, name: 'המרחק האופקי' }, { ...v0, name: 'מהירות הזריקה' }, h, g],
    find: { Δx: 'v₀ · √((2 · h) / g)', 'v₀': 'Δx / √((2 · h) / g)' },
  },
  { id: 'second-law', group: FORCE, name: 'החוק השני: כוח, מסה ותאוצה', quantities: [F, m, a], find: { a: 'ΣF / m', ΣF: 'm · a', m: 'ΣF / a' } },
  { id: 'weight', group: FORCE, name: 'משקל', quantities: [W, m, g], find: { W: 'm · g', m: 'W / g' } },
  { id: 'friction', group: FORCE, name: 'חיכוך', quantities: [f, mu, N], find: { f: 'μ · N', μ: 'f / N', N: 'f / μ' } },
  {
    id: 'slope-pull',
    group: FORCE,
    name: 'מדרון: הכוח לאורך המדרון',
    quantities: [{ sign: 'F', name: 'הכוח לאורך המדרון', unit: 'N', positive: true }, m, g, angle],
    find: { F: 'm · g · sin θ', m: 'F / (g · sin θ)' },
  },
  { id: 'slope-normal', group: FORCE, name: 'מדרון: הכוח הנורמלי', quantities: [N, m, g, angle], find: { N: 'm · g · cos θ', m: 'N / (g · cos θ)' } },
  {
    id: 'slope-slide',
    group: FORCE,
    name: 'מדרון עם חיכוך: תאוצת ההחלקה',
    quantities: [{ ...a, positive: true }, g, angle, mu],
    find: { a: 'g · (sin θ − μ · cos θ)' },
  },
  { id: 'circle-frequency', group: CIRCLE, name: 'זמן מחזור ותדירות', quantities: [period, freq], find: { 'f\u2060': '1 / T\u2060', 'T\u2060': '1 / f\u2060' } },
  { id: 'circle-speed', group: CIRCLE, name: 'מהירות קווית וזמן מחזור', quantities: [speed, R, period], find: { v: '(2 · π · R) / T\u2060', R: '(v · T\u2060) / (2 · π)', 'T\u2060': '(2 · π · R) / v' } },
  { id: 'circle-omega', group: CIRCLE, name: 'מהירות זוויתית ומהירות קווית', quantities: [speed, omega, R], find: { v: 'ω · R', ω: 'v / R', R: 'v / ω' } },
  { id: 'circle-accel', group: CIRCLE, name: 'תאוצה צנטריפטלית', quantities: [aR, speed, R], find: { 'aᵣ': 'v² / R', v: '√(aᵣ · R)', R: 'v² / aᵣ' } },
  {
    id: 'circle-force',
    group: CIRCLE,
    name: 'שקול הכוחות אל המרכז',
    quantities: [{ ...F, sign: 'ΣF\u2060', name: 'שקול הכוחות אל המרכז', positive: true }, m, speed, R],
    find: { 'ΣF\u2060': '(m · v²) / R', m: '(ΣF\u2060 · R) / v²', v: '√((ΣF\u2060 · R) / m)', R: '(m · v²) / ΣF\u2060' },
  },
  { id: 'circle-grip', group: CIRCLE, name: 'המהירות המרבית בסיבוב, בלי להחליק', quantities: [speed, mu, g, R], find: { v: '√(μ · g · R)', R: 'v² / (μ · g)', μ: 'v² / (g · R)' } },
]

/** היחידה במילים, ליד התשובה בתוך משפט בעברית */
const IN_WORDS: Record<string, string> = { Hz: 'הרץ', 'rad/s': 'רדיאן לשנייה', m: 'מטר', s: 'שניות', 'm/s': 'מטר לשנייה', 'm/s²': 'מטר לשנייה בריבוע', kg: 'קילוגרם', N: 'ניוטון' }
export const unitInWords = (q: Pick<Quantity, 'unit'>) => IN_WORDS[q.unit] ?? q.unit

export const lawOf = (id: string) => LAWS.find((l) => l.id === id)
export const quantityOf = (law: Law, sign: string) => law.quantities.find((q) => q.sign === sign)!

/** מציב את המספרים בנוסחה ומחשב. null כשאין תוצאה אפשרית עם המספרים האלה. */
export function solveLaw(law: Law, find: string, values: Record<string, number>): Sum | null {
  const formula = law.find[find]
  const known = law.quantities.filter((q) => q.sign !== find)
  if (!formula || known.some((q) => !Number.isFinite(values[q.sign]))) return null
  if (known.some((q) => q.positive && values[q.sign]! < 0)) return null
  // הארוכים קודם, כדי ש־v₀ לא ייקרא כ־v
  const signs = known.map((q) => q.sign).sort((p, q) => q.length - p.length)
  const placed = formula.replace(new RegExp(`(?<![A-Za-z])(${signs.join('|')})(?![A-Za-z₀])`, 'g'), (sign) => {
    const n = decimal(values[sign]!)
    return n.startsWith('-') ? `(${n})` : n
  })
  const sum = calculate(placed)
  return sum && !(quantityOf(law, find).positive && sum.value < 0) ? sum : null
}

/** בלי כתיב מדעי, שהמחשבון לא קורא */
const decimal = (n: number) => (Math.abs(n) >= 1e-6 || n === 0 ? String(n) : n.toFixed(20).replace(/0+$/, ''))

/** מה שמוצג לתלמיד: "v₀ = 5 m/s" */
export const showGiven = (q: Quantity, value: number) => `${q.sign} = ${value < 0 ? '−' : ''}${decimal(Math.abs(value))}${q.unit === '°' ? '' : ' '}${q.unit}`.trim()

