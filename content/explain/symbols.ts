import { formulaSheet } from '../../src/practice/formula-sheet'
import { THETA } from '../circle/symbols'
import { complete } from './complete'
import { fuller, type FullStep } from './fuller'
import { more } from './more'
import type { Explanation } from './types'

/*
 * ״מה זה מה״: לכל הסבר, רשימה של כל האותות שמופיעות בנוסחה ובפיתוח שלו.
 * המשמעות נלקחת קודם מ־OWN של אותו הסבר, אחר כך מהסימנים של תת הנושא, ובסוף מ־COMMON.
 */

export const COMMON: Record<string, string> = {
  v: 'המהירות', t: 'הזמן', a: 'התאוצה', m: 'המסה', g: 'תאוצת הכובד', R: 'רדיוס המעגל', Δx: 'ההעתק, השינוי במקום',
  'v₀': 'המהירות בהתחלה', h: 'הגובה', F: 'הכוח', ΣF: 'שקול הכוחות, כלומר כל הכוחות יחד', N: 'הנורמל, הכוח שהמשטח מפעיל בניצב אליו',
  μ: 'מקדם החיכוך', f: 'כוח החיכוך', T: 'המתיחות בחוט', ω: 'המהירות הזוויתית', θ: 'הזווית', [THETA]: 'הזווית, ברדיאנים',
  'α⁠': 'התאוצה הזוויתית', 'T⁠': 'זמן מחזור, הזמן של סיבוב אחד', Δt: 'פרק זמן', Δv: 'השינוי במהירות', Δs: 'אורך הקשת',
  'aᵣ': 'התאוצה אל המרכז (צנטריפטלית)', 'aₜ': 'התאוצה לאורך המשיק', 'ΣF⁠': 'שקול הכוחות אל המרכז',
  r: 'היתר, הצלע שמול הזווית הישרה', x: 'הניצב שליד הזווית', y: 'הניצב שמול הזווית', π: '',
  'x₂': 'המקום בסוף', 'x₁': 'המקום בהתחלה', 'F₁': 'הכוח הראשון', 'F₂': 'הכוח השני', 'm₁': 'המסה של הגוף הראשון', 'm₂': 'המסה של הגוף השני',
  'a₁': 'התאוצה של הגוף הראשון', 'a₂': 'התאוצה של הגוף השני', 'v₁': 'המהירות של הראשון', 'v₂': 'המהירות של השני',
  'vₓ': 'הרכיב האופקי של המהירות', 'vᵧ': 'הרכיב האנכי של המהירות', 'ω₀': 'המהירות הזוויתית בהתחלה',
}

const OWN: Record<string, Record<string, string>> = {
  'fall-height': { Δx: 'ההעתק, כאן כלפי מטה', h: 'הגובה שהגוף נפל', 'v₀': 'המהירות בהתחלה', t: 'זמן הנפילה' },
  'fall-speed-height': { Δx: 'ההעתק, כאן כלפי מטה', 'v₀': 'המהירות בהתחלה', h: 'הגובה שהגוף נפל' },
  'throw-height': { y: 'הגובה מעל נקודת הזריקה', t: 'הזמן מרגע הזריקה', Δx: 'ההעתק, כאן כלפי מעלה' },
  'throw-peak': { h: 'הגובה של השיא מעל נקודת הזריקה', v: 'המהירות בשיא' },
  'level-range': { Δx: 'המרחק האופקי', 'v₀': 'מהירות הזריקה האופקית', a: 'התאוצה בכיוון האופקי' },
  'level-hit': { 'v₀': 'מהירות הזריקה האופקית', v: 'גודל המהירות ברגע הפגיעה' },
  'slant-peak': { 'v₀': 'מהירות הזריקה', θ: 'זווית הזריקה מעל האופק', h: 'הגובה של השיא מעל נקודת הזריקה' },
  'slant-range': { Δx: 'המרחק האופקי', 'v₀': 'מהירות הזריקה', 't₁': 'הזמן עד השיא', 't₂': 'זמן הטיסה כולו' },
  'slant-vx': { 'v₀': 'מהירות הזריקה' },
  'slant-vy': { 'v₀': 'מהירות הזריקה', t: 'הזמן מרגע הזריקה' },
  fx: { F: 'גודל הכוח האלכסוני', 'Fₓ': 'הרכיב האופקי של הכוח' },
  fy: { F: 'גודל הכוח האלכסוני', 'Fᵧ': 'הרכיב האנכי של הכוח' },
  dragged: { M: 'המסה של כל הגופים יחד', N: 'הנורמל הכולל', F: 'הכוח שגורר' },
  'rope-behind': { m: 'כל המסה שמאחורי החבל', T: 'המתיחות בחבל' },
  'moving-pulley': { 'Δx₁': 'כמה זז קצה החוט', 'Δx₂': 'כמה זזה הגלגלת', 'a₁': 'התאוצה של קצה החוט', 'a₂': 'התאוצה של הגלגלת' },
  'pulley-force': { F: 'הכוח שמושך את הגלגלת', m: 'מסת הגלגלת', T: 'המתיחות בחוט', a: 'תאוצת הגלגלת' },
  arc: { [THETA]: 'הזווית, ברדיאנים', θ: 'הזווית, ברדיאנים' },
  'linear-angular': { t: 'הזמן', [THETA]: 'הזווית שעברו, ברדיאנים' },
  'angle-time': { t: 'הזמן', [THETA]: 'הזווית שעברו, ברדיאנים' },
  radians: { [THETA]: 'הזווית ברדיאנים', Δs: 'אורך הקשת', R: 'הרדיוס', n: 'אותה זווית במעלות' },
  'angular-velocity': { [`Δ${THETA}`]: 'הזווית שעברו', n: 'מספר הסיבובים בדקה' },
  'angular-acceleration': { Δω: 'השינוי במהירות הזוויתית' },
  tangential: { Δω: 'השינוי במהירות הזוויתית' },
  'tangential-radial': { ΔR: 'השינוי במרחק מהמרכז', 'vᵣ': 'מהירות רדיאלית', 'vₜ': 'מהירות משיקית' },
  centripetal: { v: 'גודל המהירות', m: 'המסה של הגוף' },
  centrifugal: { F: 'הכוח המדומה, החוצה מהמרכז' },
  velocity: { Δx: 'ההעתק, השינוי במקום' },
  acceleration: { 'v₀': 'המהירות בהתחלה', v: 'המהירות בסוף' },
  distance: { s: 'הדרך כולה', a: 'אורך הקטע הראשון', b: 'אורך הקטע השני' },
  'average-speed': { 'v̄': 'המהירות הממוצעת בכל הנסיעה', 'Δx₁': 'ההעתק בקטע הראשון', 'Δx₂': 'ההעתק בקטע השני', 't₁': 'הזמן של הקטע הראשון', 't₂': 'הזמן של הקטע השני', Δx: 'ההעתק הכולל', t: 'הזמן הכולל' },
  'slope-of-graph': { 't₂': 'הזמן בנקודה השנייה', 't₁': 'הזמן בנקודה הראשונה', 'x₂': 'המקום בנקודה השנייה', 'x₁': 'המקום בנקודה הראשונה' },
  'meeting-time': { t: 'הזמן עד המפגש' },
  'meeting-place': { x: 'מקום המפגש', t: 'הזמן עד המפגש' },
  'fall-speed': { 'v₀': 'המהירות בהתחלה' },
  'throw-speed': { t: 'הזמן מרגע הזריקה' },
  'vertical-balance': { 'F↑': 'כוחות נוספים כלפי מעלה', 'F↓': 'כוחות נוספים כלפי מטה', W: 'המשקל' },
  'third-law': { 'F₁': 'הכוח שהגוף השני מפעיל על הראשון', 'F₂': 'הכוח שהגוף הראשון מפעיל על השני' },
  'connected-accel': { 'm₁': 'המסה של הגוף הקדמי', 'm₂': 'המסה של הגוף האחורי', F: 'הכוח שמושך את הגוף הקדמי' },
  tension: { 'm₂': 'המסה של הגוף האחורי' },
  'table-hanging': { 'm₁': 'המסה של הגוף שעל השולחן', 'm₂': 'המסה של הגוף התלוי' },
  'bend-max': { 'vₘₐₓ': 'המהירות המרבית שבה לא מחליקים' },
  'cone-vertical': { 'θ': 'הזווית בין החוט לאנך' },
  banking: { 'θ': 'זווית ההטיה של הכביש' },
  'loop-tangential': { 'θ': 'הזווית, נמדדת מתחתית המעגל' },
  'vector-size': { F: 'גודל הכוח' },
}

/** אות, אולי עם Δ לפניה, ועם הסימנים הקטנים שאחריה */
const SIGN = /[ΔΣ]?[A-Za-zθαγμωπℓ][\u2060\u0304₀-₉ₐ-ₜᵢᵣᵤᵥₓᵧ꜀↑↓]*/g
const FUNCTIONS = /\b(sin|cos|tan)(?=θ| )|\b(sin|cos|tan)\b/g
/** מספר והיחידה שלו: ביחידות אין מה להסביר */
const UNITS = /(\d|n°)[\d.]* ?(km\/h|m\/s|rad|km|m|h|s|N|kg)\b|\b(km\/h|m\/s)\b/g

export const signsIn = (math: string) => math.replace(UNITS, '$1').replace(FUNCTIONS, '').match(SIGN) ?? []

/** הצעדים שמוצגים. full: הפיתוח השלם, שבינתיים מוצג רק למנהלי האתר */
export const stepsOf = (explanation: Explanation, full = false): FullStep[] => (full && complete[explanation.slug]?.how) || (fuller[explanation.slug]?.how ?? explanation.how)

export function symbolsFor(explanation: Explanation, full = false): [sign: string, meaning: string | undefined][] {
  const { slug } = explanation
  const extra = more.find((e) => e.slug === slug)
  const whole = full ? complete[slug] : undefined
  const listed = fuller[slug]?.symbols
  if (listed && !whole) return listed
  const math = [explanation.formula, ...stepsOf(explanation, full).flatMap((step) => [step.math, ...(step.then ?? [])])]
  const signs = [...new Set(math.flatMap((line) => (line ? signsIn(line) : [])))].filter((sign) => sign !== 'π')
  const lesson = formulaSheet()
    .flatMap((topic) => topic.subtopics.map((s) => ({ s, symbols: topic.symbols })))
    .find(({ s }) => s.formulas.some((f) => f.math === explanation.formula))
  const taught = new Map(lesson?.symbols.map((s) => [s.sign, s.meaning]))
  return signs.map((sign) => [sign, extra?.signs[sign] ?? whole?.signs?.[sign] ?? OWN[slug]?.[sign] ?? taught.get(sign) ?? COMMON[sign]])
}
