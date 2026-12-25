import { vectorScene } from '../../src/engine/shapes'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { ANGLES, qty, trig, type Angle } from '../quantity'

export type Rope = Angle & { F: number }
export type Wind = { east: number; north: number }
export type Two = Angle & { F1: number; F2: number }

export const speedOf = (n: Wind) => Math.round(Math.hypot(n.east, n.north) * 100) / 100
export const eastOf = (n: Two) => Math.round((n.F1 + n.F2 * n.cos) * 100) / 100
export const northOf = (n: Two) => Math.round(n.F2 * n.sin * 100) / 100
export const sumOf = (n: Two) => Math.round(Math.hypot(eastOf(n), northOf(n)) * 100) / 100

const WINDS: Wind[] = [[4, 3], [8, 6], [12, 5], [12, 9], [15, 8], [16, 12], [24, 7]].map(([east, north]) => ({ east: east!, north: north! }))
/** צירופים שנותנים שקול עגול */
const PAIRS: Two[] = ([
  [45, 50, 1], [12, 50, 1], [66, 50, 1], [32, 50, 0], [11, 100, 0], [64, 100, 0], [90, 100, 1], [24, 100, 1], [132, 100, 1], [36, 40, 1], [38, 40, 0], [13, 40, 0], [14, 30, 1], [27, 30, 1],
] as const).map(([F1, F2, at]) => ({ F1, F2, ...ANGLES[at]! }))

export const ropeScene = (n: Rope) =>
  vectorScene({ label: 'גוררים ארגז בחבל משופע', kind: 'rope', angle: n.angle, first: `${n.F} N`, second: '', result: ['Fₓ = ?', 'Fᵧ = ?'] })
export const windScene = (n: Wind) =>
  vectorScene({ label: 'רחפן טס מזרחה, והרוח דוחפת אותו צפונה', kind: 'wind', angle: 90, first: `${n.east} m/s`, second: `${n.north} m/s`, sides: [n.east, n.north], result: ['v = ?', ''] })
export const pullScene = (n: Two) =>
  vectorScene({ label: 'שני עובדים מושכים ארגז בכיוונים שונים, במבט מלמעלה', kind: 'pull', angle: n.angle, first: `${n.F1} N`, second: `${n.F2} N`, result: ['ΣF = ?', ''] })

export const windText = (n: Wind) =>
  `רחפן טס מזרחה במהירות ${qty(n.east, 'm/s')}, ורוח דוחפת אותו צפונה במהירות ${qty(n.north, 'm/s')}. מה גודל המהירות של הרחפן ביחס לקרקע?`

export const vectors: Subtopic = {
  id: 'math-2',
  title: 'וקטורים ורכיבים',
  lesson: {
    idea: [
      'יש גדלים שמספיק להם מספר, כמו מסה וזמן. יש גדלים שצריך לדעת גם את הכיוון שלהם, כמו כוח, מהירות והעתק. הם נקראים וקטורים ומציירים אותם כחץ.',
      'כל חץ אפשר לפרק לשני חצים ניצבים: רכיב אופקי ורכיב אנכי. שניהם יחד עושים בדיוק מה שהחץ המקורי עשה.',
      'כדי לחבר שני וקטורים בכיוונים שונים מחברים רכיבים אופקיים לחוד ואנכיים לחוד, ואז חוזרים לגודל אחד לפי פיתגורס.',
    ],
    formulas: [
      { math: 'Fₓ = F · cosθ', text: 'הרכיב האופקי, כשהזווית נמדדת מהאופק' },
      { math: 'Fᵧ = F · sinθ', text: 'הרכיב האנכי' },
      { math: 'F = √(Fₓ² + Fᵧ²)', text: 'גודל הווקטור מתוך הרכיבים' },
    ],
    symbols: [
      { sign: 'F', meaning: 'גודל הווקטור, כאן כוח', unit: 'ניוטון' },
      { sign: 'Fₓ', meaning: 'הרכיב האופקי', unit: 'ניוטון' },
      { sign: 'Fᵧ', meaning: 'הרכיב האנכי', unit: 'ניוטון' },
      { sign: 'θ', meaning: 'הזווית מעל האופק', unit: 'מעלות' },
    ],
    changes: [
      { change: 'מגדילים את הזווית', result: 'הרכיב האופקי קטן והרכיב האנכי גדל. הכוח עצמו לא השתנה.' },
      { change: 'שני כוחות באותו כיוון', result: 'מחברים את הגדלים.' },
      { change: 'שני כוחות ניצבים', result: 'השקול קטן מהסכום של שני הגדלים, ומוצאים אותו לפי פיתגורס.' },
    ],
    explore: explorer({
      inputs: {
        x: { name: 'הרכיב האופקי', unit: 'ניוטון', min: 0, max: 40, step: 1, start: 4 },
        y: { name: 'הרכיב האנכי', unit: 'ניוטון', min: 0, max: 40, step: 1, start: 3 },
      },
      result: { name: 'גודל הכוח', unit: 'ניוטון', value: (n) => Math.hypot(n.x, n.y) },
      math: (n) => `F = √(${n.x}² + ${n.y}²) = ${f(Math.hypot(n.x, n.y))} N`,
    }),
  },
  templates: [
    template<Rope>({
      id: 'math-2-rope',
      difficulty: 'easy',
      numbers: (rng) => ({ F: 10 * int(rng, 2, 10), ...pick(rng, ANGLES) }),
      text: (n) => `גוררים ארגז בחבל בכוח של ${qty(n.F, 'N')}, והחבל יוצר זווית של ${n.angle}° מעל האופק. מה גודל הרכיב האופקי של הכוח? ${trig(n)}`,
      unit: 'ניוטון',
      answer: (n) => n.F * n.cos,
      hint: () => 'הרכיב האופקי ליד הזווית.',
      solution: (n) => [{ text: 'הרכיב שליד הזווית הוא לפי הקוסינוס.', math: `Fₓ = ${n.F} · ${n.cos} = ${f(n.F * n.cos)} N` }],
      mistakes: (n) => [
        { value: n.F * n.sin, explain: 'זה הרכיב האנכי. האופקי נמצא ליד הזווית, ולכן הוא לפי הקוסינוס.' },
        { value: n.F, explain: 'זה כל הכוח. רק חלק ממנו פועל בכיוון אופקי.' },
      ],
      scene: ropeScene,
    }),
    template<Wind>({
      id: 'math-2-wind',
      difficulty: 'medium',
      numbers: (rng) => pick(rng, WINDS),
      text: windText,
      unit: 'מטר לשנייה',
      answer: speedOf,
      hint: () => 'שתי המהירויות ניצבות זו לזו, ולכן לא מחברים אותן כמו מספרים.',
      solution: (n) => [{ text: 'מחברים שני וקטורים ניצבים לפי פיתגורס.', math: `v = √(${n.east}² + ${n.north}²) = ${f(speedOf(n))} m/s` }],
      mistakes: (n) => [
        { value: n.east + n.north, explain: 'המהירויות בכיוונים שונים, ולכן לא מחברים את הגדלים.' },
        { value: n.east ** 2 + n.north ** 2, explain: 'זה הגודל בריבוע. נשאר להוציא שורש.' },
      ],
      scene: windScene,
    }),
    template<Two>({
      id: 'math-2-two',
      difficulty: 'hard',
      numbers: (rng) => pick(rng, PAIRS),
      text: (n) =>
        `שני עובדים מושכים ארגז. הראשון בכוח של ${qty(n.F1, 'N')} מזרחה, והשני בכוח של ${qty(n.F2, 'N')} בזווית של ${n.angle}° מהמזרח אל הצפון. מה גודל שקול הכוחות שהם מפעילים? ${trig(n)}`,
      unit: 'ניוטון',
      answer: sumOf,
      hint: () => 'פרקו את הכוח של השני לרכיבים, חברו מזרח לחוד וצפון לחוד, ורק אז פיתגורס.',
      solution: (n) => [
        { text: 'הרכיבים של כל הכוחות מזרחה.', math: `Fₓ = ${n.F1} + ${n.F2} · ${n.cos} = ${f(eastOf(n))} N` },
        { text: 'הרכיב צפונה.', math: `Fᵧ = ${n.F2} · ${n.sin} = ${f(northOf(n))} N` },
        { text: 'גודל השקול לפי פיתגורס.', math: `F = √(${f(eastOf(n))}² + ${f(northOf(n))}²) = ${f(sumOf(n))} N` },
      ],
      mistakes: (n) => [
        { value: n.F1 + n.F2, explain: 'חיברת את הגדלים. זה נכון רק כששני הכוחות באותו כיוון.' },
        { value: Math.hypot(n.F1, n.F2), explain: 'פיתגורס על שני הכוחות נכון רק כשהזווית ביניהם ישרה.' },
      ],
      scene: pullScene,
    }),
  ],
}
