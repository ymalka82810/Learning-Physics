import { arrow, drawLandscape, INK, label, RED, type Scene } from '../../src/engine/scene'
import { drawThing, type ThingName } from '../../src/engine/things'
import type { Skins } from '../../src/engine/vehicles'
import { clean, G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { qty } from '../quantity'

/* כמה גופים שלכל אחד תאוצה משלו: פרק 10.5 בספר. */

/** ארגז על לוח: הלוח נמשך והארגז מחליק עליו */
export type Board = { m: number; M: number; mu: number; F: number }
/** גלגלת נמשכת למעלה, ומשני צדי החוט משאות */
export type Hoist = { m1: number; m2: number; F: number }
/** ארגז על שולחן, וגלגלת נעה שתלוי עליה משא. d: כמה יורד המשא */
export type Mover = { m: number; M: number; d: number }
/** פועל מטפס על חבל, ובקצה השני משא על הקרקע */
export type Climb = { m: number; M: number; a: number }

export const boxAccel = (n: Board) => clean(n.mu * G)
export const boardAccel = (n: Board) => clean((n.F - n.mu * n.m * G) / n.M)
export const ropeForce = (n: Hoist) => n.F / 2
export const lightAccel = (n: Hoist) => clean(ropeForce(n) / n.m1 - G)
export const heavyAccel = (n: Hoist) => clean(ropeForce(n) / n.m2 - G)
export const boxWay = (n: Mover) => clean(2 * n.d)
export const hangAccel = (n: Mover) => clean((n.M * G) / (n.M + 4 * n.m))
export const tableAccel = (n: Mover) => clean(2 * hangAccel(n))
export const minClimb = (n: Climb) => clean(((n.M - n.m) * G) / n.m)
export const climbTension = (n: Climb) => clean(n.m * (G + n.a))
export const loadAccel = (n: Climb) => clean((climbTension(n) - n.M * G) / n.M)

type C = CanvasRenderingContext2D

function line(c: C, ...points: (readonly [number, number])[]) {
  c.strokeStyle = INK
  c.lineWidth = 2
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.stroke()
}

function wheel(c: C, x: number, y: number, r = 13) {
  c.strokeStyle = INK
  c.lineWidth = 2
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.stroke()
  c.beginPath()
  c.arc(x, y, 2, 0, Math.PI * 2)
  c.stroke()
}

/** משא עם הכיתוב שלו. x במרכז, bottom בתחתית */
function load(c: C, look: ThingName, x: number, bottom: number, text: string, skins: Skins, scale = 1) {
  drawThing(c, look, x, bottom, skins, scale)
  label(c, text, x, bottom - 10)
}

function scene(label_: string, duration: number, draw: (c: C, at: { w: number; h: number; ground: number; s: number; t: number; skins: Skins }) => void): Scene {
  return {
    duration,
    revealUntil: duration * 0.3,
    label: label_,
    draw(c, { w, h, t, skins }) {
      const ground = h - 26
      drawLandscape(c, w, h, ground)
      // החלק מהדרך שכבר נעשה בתאוצה קבועה
      draw(c, { w, h, ground, t, skins, s: Math.min(1, t / duration) ** 2 })
    },
  }
}

export const boardScene = (n: Board) =>
  scene('לוח נמשך על רצפה חלקה, והארגז שעליו מחליק ומאיץ פחות ממנו', 2.5, (c, { w, ground, s, skins }) => {
    const [a, A] = [boxAccel(n), boardAccel(n)]
    const reach = w * 0.3
    const board = 80 + reach * s
    const box = 80 + reach * s * (a / A)
    c.fillStyle = '#b98d48'
    c.fillRect(board - 66, ground - 16, 132, 16)
    load(c, 'crate', box, ground - 16, `${n.m} kg`, skins)
    label(c, `${n.M} kg`, board, ground - 3)
    arrow(c, board + 66, ground - 8, board + 104, ground - 8, RED)
    label(c, `F = ${n.F} N`, Math.min(w - 40, board + 100), ground - 20)
  })

export const hoistScene = (n: Hoist) =>
  scene('גלגלת נמשכת למעלה, ושני משאות בקצות החוט מתרוממים בתאוצות שונות', 2, (c, { w, h, ground, s, skins }) => {
    const [a1, a2] = [lightAccel(n), heavyAccel(n)]
    const x = w / 2
    const rise = (h - 140) * s
    const y1 = ground - rise
    const y2 = ground - rise * (a2 / a1)
    // הגלגלת עולה בממוצע של שני המשאות
    const top = 62 - (rise * (1 + a2 / a1)) / 2 / 6
    line(c, [x, top - 13], [x, 6])
    label(c, `F = ${n.F} N`, x + 44, 18)
    wheel(c, x, top, 26)
    line(c, [x - 26, top], [x - 26, y1 - 30])
    line(c, [x + 26, top], [x + 26, y2 - 30])
    load(c, 'sack', x - 26, y1, `${n.m1} kg`, skins)
    load(c, 'sack', x + 26, y2, `${n.m2} kg`, skins, 1.2)
  })

export const moverScene = (n: Mover) =>
  scene('ארגז על שולחן ומשקולת על גלגלת נעה: הארגז עובר דרך כפולה', 2.5, (c, { w, h, ground, s, skins }) => {
    const table = h * 0.42
    const edge = w * 0.56
    const drop = (ground - table - 80) * s
    const x = 50 + 2 * drop
    const pulley = [edge + 40, table + 40 + drop] as const
    c.fillStyle = '#8a6a45'
    c.fillRect(0, table, edge, 8)
    c.fillRect(edge - 16, table, 10, ground - table)
    wheel(c, edge + 6, table - 6, 12)
    line(c, [x + 24, table - 18], [edge + 6, table - 18])
    // מהגלגלת הקבועה למטה אל הגלגלת הנעה, ומשם בחזרה לתקרה
    line(c, [edge + 18, table - 6], [pulley[0] - 14, pulley[1]])
    c.beginPath()
    c.arc(pulley[0], pulley[1], 14, Math.PI, 0, true)
    c.stroke()
    line(c, [pulley[0] + 14, pulley[1]], [pulley[0] + 14, 6])
    c.fillStyle = INK
    c.fillRect(pulley[0] - 6, 2, 40, 5)
    wheel(c, pulley[0], pulley[1], 14)
    line(c, [pulley[0], pulley[1]], [pulley[0], pulley[1] + 16])
    load(c, 'weight', pulley[0], pulley[1] + 40, `${n.M} kg`, skins, 1.3)
    load(c, 'box', x, table, `${n.m} kg`, skins)
  })

export const climbScene = (n: Climb) =>
  scene('פועל מטפס על חבל שעובר דרך גלגלת, ובקצה השני משא שמתרומם מהקרקע', 2, (c, { w, h, ground, s, skins }) => {
    const x = w / 2
    // המשא עולה לאט, והפועל מטפס מהר ממנו
    const reach = h - 120
    const own = reach * s
    const other = own * Math.max(0, loadAccel(n) / n.a)
    line(c, [x, 6], [x, 27])
    wheel(c, x, 40, 26)
    line(c, [x - 26, 40], [x - 26, ground - other - 32])
    line(c, [x + 26, 40], [x + 26, ground])
    load(c, 'crate', x - 26, ground - other, `${n.M} kg`, skins)
    drawThing(c, 'worker', x + 26, ground - own, skins)
    label(c, `${n.m} kg`, x + 66, ground - own - 20)
  })

export const boardText = (n: Board) =>
  `ארגז שמסתו ${qty(n.m, 'kg')} מונח על לוח שמסתו ${qty(n.M, 'kg')}, והלוח על רצפה חלקה. מושכים את הלוח בכוח אופקי שגודלו ${qty(n.F, 'N')}, והארגז מחליק על הלוח. מקדם החיכוך הקינטי ביניהם ${f(n.mu)}. (g = ${G})`
export const hoistText = (n: Hoist) =>
  `שני שקים, שמסותיהם ${qty(n.m1, 'kg')} ו־${qty(n.m2, 'kg')}, מונחים על הקרקע וקשורים בחוט שעובר דרך גלגלת שמסתה זניחה. מושכים את הגלגלת כלפי מעלה בכוח שגודלו ${qty(n.F, 'N')}. (g = ${G})`
export const moverText = (n: Mover) =>
  `ארגז שמסתו ${qty(n.m, 'kg')} מונח על שולחן חלק. חוט יוצא ממנו, עובר דרך גלגלת בקצה השולחן, יורד מתחת לגלגלת נעה ונקשר לתקרה. על הגלגלת הנעה תלויה משקולת שמסתה ${qty(n.M, 'kg')}. מסות הגלגלות זניחות. (g = ${G})`
export const climbText = (n: Climb) =>
  `פועל שמסתו ${qty(n.m, 'kg')} תופס חבל שעובר דרך גלגלת. בקצה השני של החבל קשור משא שמסתו ${qty(n.M, 'kg')}, והוא מונח על הקרקע. מסת החבל והגלגלת זניחה. (g = ${G})`

export const BOARDS: Board[] = [
  { m: 2, M: 8, mu: 0.2, F: 60 },
  { m: 3, M: 5, mu: 0.2, F: 40 },
  { m: 4, M: 6, mu: 0.25, F: 55 },
  { m: 5, M: 10, mu: 0.3, F: 90 },
  { m: 1, M: 4, mu: 0.4, F: 32 },
]
export const HOISTS: Hoist[] = [
  { m1: 1, m2: 2, F: 60 },
  { m1: 2, m2: 3, F: 90 },
  { m1: 2, m2: 4, F: 120 },
  { m1: 3, m2: 5, F: 150 },
  { m1: 4, m2: 5, F: 120 },
  { m1: 2, m2: 5, F: 140 },
]
export const MOVERS: Mover[] = [
  { m: 3, M: 8, d: 0.4 },
  { m: 2, M: 12, d: 0.5 },
  { m: 1, M: 6, d: 0.3 },
  { m: 1, M: 1, d: 0.6 },
  { m: 1, M: 4, d: 0.2 },
]
export const CLIMBS: Climb[] = [
  { m: 10, M: 15, a: 8 },
  { m: 8, M: 12, a: 8 },
  { m: 20, M: 25, a: 5 },
  { m: 10, M: 12, a: 5 },
  { m: 6, M: 9, a: 8 },
]

export const differentAccelerations: Subtopic = {
  id: 'newton-15',
  title: 'גופים בתאוצות שונות',
  lesson: {
    idea: [
      'לא תמיד כל הגופים בשאלה מאיצים אותו דבר. ארגז יכול להחליק על לוח, ושני שקים שקשורים באותו חוט יכולים לעלות כל אחד בקצב שלו.',
      'כשהתאוצות שונות אי אפשר להתייחס לכולם כגוף אחד. כותבים את החוק השני לכל גוף בנפרד.',
      'בגלגלת נעה החוט קובע את הקשר: המשקולת תלויה על שני קטעי חוט, ולכן הקצה החופשי זז פי שניים, וגם מאיץ פי שניים.',
    ],
    formulas: [
      { math: 'ΣF = m · a', text: 'לכל גוף בנפרד, עם התאוצה שלו' },
      { math: 'a₁ = 2 · a₂', text: 'גלגלת נעה: a₁ תאוצת הקצה החופשי של החוט, a₂ תאוצת הגלגלת' },
      { math: 'T = F / 2', text: 'גלגלת חסרת מסה שנמשכת בכוח F: המתיחות בחוט' },
    ],
    symbols: [
      { sign: 'T', meaning: 'מתיחות בחוט', unit: 'ניוטון' },
      { sign: 'F', meaning: 'הכוח המושך', unit: 'ניוטון' },
      { sign: 'm', meaning: 'מסת הגוף', unit: 'קילוגרם' },
      { sign: 'a₁, a₂', meaning: 'התאוצות של שני הגופים', unit: 'מטר לשנייה בריבוע' },
      { sign: 'g', meaning: 'תאוצת הכובד', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'מושכים את הגלגלת חזק יותר', result: 'שני המשאות מאיצים יותר, והקל תמיד יותר מהכבד.' },
      { change: 'מושכים את הלוח חזק יותר', result: 'הלוח מאיץ יותר, והארגז שמחליק עליו לא: החיכוך שלו לא השתנה.' },
      { change: 'המשקולת על הגלגלת הנעה כבדה יותר', result: 'שני הגופים מאיצים יותר, והיחס ביניהם נשאר 2.' },
    ],
    explore: explorer({
      inputs: {
        m: { name: 'המסה על השולחן', unit: 'ק״ג', min: 1, max: 10, step: 1, start: 3 },
        M: { name: 'המסה על הגלגלת הנעה', unit: 'ק״ג', min: 1, max: 12, step: 1, start: 8 },
      },
      result: { name: 'תאוצת הארגז, פי 2 מזו של המשקולת', unit: 'מטר לשנייה בריבוע', value: (n) => clean((2 * n.M * G) / (n.M + 4 * n.m)) },
      math: (n) => `a₁ = (2 · ${n.M} · ${G}) / (${n.M} + 4 · ${n.m}) = ${f((2 * n.M * G) / (n.M + 4 * n.m))} m/s²`,
    }),
  },
  templates: [
    template<Board>({
      id: 'newton-15-board',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, BOARDS) }),
      text: (n) => `${boardText(n)} מהי תאוצת הלוח?`,
      unit: 'מטר לשנייה בריבוע',
      answer: boardAccel,
      hint: () => 'על הלוח פועלים הכוח המושך, וחיכוך מהארגז בכיוון ההפוך.',
      solution: (n) => [
        { text: 'החיכוך בין הארגז ללוח.', math: `f = ${f(n.mu)} · ${n.m} · ${G} = ${f(n.mu * n.m * G)} N` },
        { text: 'החוק השני על הלוח לבדו.', math: `a = (${n.F} − ${f(n.mu * n.m * G)}) / ${n.M} = ${f(boardAccel(n))} m/s²` },
      ],
      mistakes: (n) => [{ value: clean(n.F / (n.m + n.M)), explain: 'הארגז מחליק, ולכן לגופים אין אותה תאוצה.' }],
      scene: boardScene,
    }),
    template<Hoist>({
      id: 'newton-15-hoist',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, HOISTS) }),
      text: (n) => `${hoistText(n)} מהי תאוצת השק שמסתו ${qty(n.m2, 'kg')}?`,
      unit: 'מטר לשנייה בריבוע',
      answer: heavyAccel,
      hint: () => 'הגלגלת חסרת מסה, ולכן הכוח מתחלק בין שני צדי החוט.',
      solution: (n) => [
        { text: 'המתיחות בחוט היא חצי מהכוח.', math: `T = ${n.F} / 2 = ${f(ropeForce(n))} N` },
        { text: 'החוק השני על השק לבדו.', math: `a = ${f(ropeForce(n))} / ${n.m2} − ${G} = ${f(heavyAccel(n))} m/s²` },
      ],
      mistakes: (n) => [{ value: clean(n.F / n.m2 - G), explain: 'על השק פועלת המתיחות בחוט, שהיא חצי מהכוח.' }],
      scene: hoistScene,
    }),
    template<Mover>({
      id: 'newton-15-mover',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, MOVERS) }),
      text: (n) => `${moverText(n)} מהי תאוצת הארגז?`,
      unit: 'מטר לשנייה בריבוע',
      answer: tableAccel,
      hint: () => 'הארגז מאיץ פי שניים מהמשקולת, ושני קטעי חוט מחזיקים אותה.',
      solution: (n) => [
        { text: 'לארגז T = m · a₁, ולמשקולת M · g − 2T = M · a₂, כאשר a₁ = 2a₂.', math: `a₂ = (${n.M} · ${G}) / (${n.M} + 4 · ${n.m}) = ${f(hangAccel(n))} m/s²` },
        { text: 'תאוצת הארגז כפולה.', math: `a₁ = 2 · ${f(hangAccel(n))} = ${f(tableAccel(n))} m/s²` },
      ],
      mistakes: (n) => [
        { value: clean((n.M * G) / (n.M + n.m)), explain: 'כאן לגופים אין אותה תאוצה: יש גלגלת נעה.' },
        { value: hangAccel(n), explain: 'זו תאוצת המשקולת. הארגז מאיץ פי שניים.' },
      ],
      scene: moverScene,
    }),
    template<Climb>({
      id: 'newton-15-climb',
      difficulty: 'challenge',
      numbers: (rng) => ({ ...pick(rng, CLIMBS) }),
      text: (n) => `${climbText(n)} הפועל מטפס בתאוצה של ${qty(n.a, 'm/s²')} ביחס לקרקע. מהי תאוצת המשא?`,
      unit: 'מטר לשנייה בריבוע',
      answer: loadAccel,
      hint: () => 'קודם המתיחות, מתוך החוק השני על הפועל. אותה מתיחות מושכת את המשא.',
      solution: (n) => [
        { text: 'החוק השני על הפועל.', math: `T = ${n.m} · (${G} + ${n.a}) = ${f(climbTension(n))} N` },
        { text: 'החוק השני על המשא.', math: `a = (${f(climbTension(n))} − ${n.M} · ${G}) / ${n.M} = ${f(loadAccel(n))} m/s²` },
      ],
      mistakes: (n) => [{ value: n.a, explain: 'המשא והפועל לא קשורים בתאוצה: הפועל זז לאורך החבל.' }],
      scene: climbScene,
    }),
  ],
}
