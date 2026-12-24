import { forcesScene, pulleyScene } from '../../src/engine/scenes'
import { clean, G, tableAndHanging } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Rough = { front: number; back: number; mu: number; a: number }
type Three = { first: number; second: number; third: number; a: number }
type Hang = { table: number; hanging: number; mu: number }

const roughPull = (n: Rough) => clean((n.front + n.back) * (n.a + n.mu * G))
const threePull = (n: Three) => (n.first + n.second + n.third) * n.a
const hang = (n: Hang) => tableAndHanging({ table: n.table, hanging: n.hanging, coefficient: n.mu })
/** צירופים שנותנים תאוצה נוחה */
const HANGS: Hang[] = [
  { table: 3, hanging: 2, mu: 0.5 },
  { table: 6, hanging: 4, mu: 0.5 },
  { table: 4, hanging: 6, mu: 0.25 },
  { table: 5, hanging: 5, mu: 0.2 },
  { table: 5, hanging: 3, mu: 0.2 },
  { table: 2, hanging: 3, mu: 0.5 },
  { table: 3, hanging: 7, mu: 0.5 },
]
const hanging = (rng: Rng) => pick(rng, HANGS)

export const multiBody: Subtopic = {
  id: 'newton-13',
  title: 'כמה גופים יחד',
  lesson: {
    idea: [
      'כשגופים קשורים, קודם מסתכלים על כולם יחד כדי למצוא את התאוצה, ואחר כך על גוף אחד כדי למצוא את המתיחות.',
      'בשרשרת של כמה גופים המתיחות בכל חבל שונה: כל חבל מושך רק את מה שמאחוריו.',
    ],
    formulas: [
      { math: 'a = (F − μ · M · g) / M', text: 'כמה גופים שנגררים עם חיכוך. M היא המסה הכוללת' },
      { math: 'T = m · a', text: 'חבל שמושך מאחוריו מסה m, בלי חיכוך' },
      { math: 'a = ((m₂ − μ · m₁) · g) / (m₁ + m₂)', text: 'גוף על שולחן וגוף תלוי' },
    ],
    symbols: [
      { sign: 'F', meaning: 'הכוח המושך', unit: 'ניוטון' },
      { sign: 'T', meaning: 'מתיחות בחבל', unit: 'ניוטון' },
      { sign: 'M', meaning: 'המסה הכוללת', unit: 'קילוגרם' },
      { sign: 'm', meaning: 'המסה שמאחורי החבל', unit: 'קילוגרם' },
      { sign: 'm₁, m₂', meaning: 'הגוף שעל השולחן והגוף התלוי', unit: 'קילוגרם' },
      { sign: 'μ', meaning: 'מקדם החיכוך', unit: '' },
      { sign: 'g', meaning: 'תאוצת הכובד', unit: 'מטר לשנייה בריבוע' },
      { sign: 'a', meaning: 'התאוצה', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'מוסיפים קרון בסוף', result: 'התאוצה קטנה, והמתיחות בחבל הראשון גדלה יחסית לכוח המושך.' },
      { change: 'הגוף התלוי כבד יותר', result: 'התאוצה גדלה, אבל תמיד נשארת קטנה מ־g.' },
      { change: 'יש חיכוך', result: 'כל גוף על המשטח מוסיף כוח נגד התנועה.' },
    ],
    explore: explorer({
      inputs: {
        m1: { name: 'המסה על השולחן', unit: 'ק״ג', min: 1, max: 10, step: 1, start: 3 },
        m2: { name: 'המסה התלויה', unit: 'ק״ג', min: 1, max: 10, step: 1, start: 2 },
      },
      result: { name: 'התאוצה בלי חיכוך', unit: 'מטר לשנייה בריבוע', value: (n) => tableAndHanging({ table: n.m1, hanging: n.m2, coefficient: 0 }).acceleration },
      math: (n) => `a = (${n.m2} · ${G}) / (${n.m1} + ${n.m2}) = ${f(tableAndHanging({ table: n.m1, hanging: n.m2, coefficient: 0 }).acceleration)} m/s²`,
    }),
  },
  templates: [
    template<Rough>({
      id: 'newton-13-rough',
      difficulty: 'easy',
      numbers: (rng) => ({ front: int(rng, 2, 10), back: int(rng, 2, 10), mu: int(rng, 1, 4) / 10, a: int(rng, 1, 4) }),
      text: (n) => `מושכים שני ארגזים קשורים, ${n.front} ק״ג ו־${n.back} ק״ג, בכוח של ${f(roughPull(n))} ניוטון. מקדם החיכוך של שניהם עם הרצפה ${n.mu}. מה התאוצה? (g = ${G})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => n.a,
      hint: () => 'על שניהם יחד פועלים הכוח המושך וחיכוך של שני הארגזים.',
      solution: (n) => [
        { text: 'החיכוך על שניהם.', math: `f = ${n.mu} · ${n.front + n.back} · ${G} = ${f(clean(n.mu * (n.front + n.back) * G))} N` },
        { text: 'החוק השני.', math: `a = ${f(clean((n.front + n.back) * n.a))} / ${n.front + n.back} = ${n.a} m/s²` },
      ],
      mistakes: (n) => [{ value: clean(roughPull(n) / (n.front + n.back)), explain: 'שכחת את החיכוך.' }],
      scene: (n) =>
        forcesScene({
          label: 'שני ארגזים קשורים נגררים',
          move: { kind: 'along', a: n.a },
          rope: true,
          bodies: [
            { text: `${n.back} kg`, forces: [{ to: 'left', size: 0.5, text: 'f', color: '#7a4a00' }] },
            { text: `${n.front} kg`, forces: [{ to: 'right', size: 1, text: `${f(roughPull(n))} N` }, { to: 'left', size: 0.5, text: 'f', color: '#7a4a00' }] },
          ],
        }),
    }),
    template<Three>({
      id: 'newton-13-three',
      difficulty: 'medium',
      numbers: (rng) => ({ first: int(rng, 2, 8), second: int(rng, 2, 8), third: int(rng, 2, 8), a: int(rng, 1, 4) }),
      text: (n) => `שלושה קרונות קשורים: ${n.first} ק״ג בראש, אחריו ${n.second} ק״ג ואחריו ${n.third} ק״ג. מושכים את הראשון בכוח של ${threePull(n)} ניוטון, בלי חיכוך. מה המתיחות בחבל שבין הראשון לשני?`,
      unit: 'ניוטון',
      answer: (n) => (n.second + n.third) * n.a,
      hint: () => 'החבל הראשון מושך את כל מה שמאחוריו.',
      solution: (n) => [
        { text: 'התאוצה של כולם.', math: `a = ${threePull(n)} / ${n.first + n.second + n.third} = ${n.a} m/s²` },
        { text: 'החבל מושך את שני האחוריים.', math: `T = ${n.second + n.third} · ${n.a} = ${(n.second + n.third) * n.a} N` },
      ],
      mistakes: (n) => [{ value: n.third * n.a, explain: 'זו המתיחות בחבל האחרון. החבל הראשון מושך שני קרונות.' }],
      scene: (n) =>
        forcesScene({
          label: 'כוח מושך שרשרת של שלושה קרונות',
          move: { kind: 'along', a: n.a },
          rope: true,
          bodies: [
            { text: `${n.third} kg`, look: 'wagon', forces: [] },
            { text: `${n.second} kg`, look: 'wagon', forces: [] },
            { text: `${n.first} kg`, look: 'wagon', forces: [{ to: 'right', size: 1, text: `${threePull(n)} N` }] },
          ],
        }),
    }),
    template<Hang>({
      id: 'newton-13-hanging',
      difficulty: 'hard',
      numbers: hanging,
      text: (n) => `ארגז של ${n.table} ק״ג על שולחן קשור דרך גלגלת לדלי של ${n.hanging} ק״ג שתלוי באוויר. מקדם החיכוך עם השולחן ${n.mu}. מה התאוצה? (g = ${G})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => hang(n).acceleration,
      hint: () => 'מה מושך את המערכת קדימה, ומה מתנגד? חלקו בכל המסה.',
      solution: (n) => [
        { text: 'משקל הדלי פחות החיכוך.', math: `ΣF = ${n.hanging} · ${G} − ${n.mu} · ${n.table} · ${G} = ${f(clean((n.hanging - n.mu * n.table) * G))} N` },
        { text: 'מחלקים בשתי המסות.', math: `a = ${f(clean((n.hanging - n.mu * n.table) * G))} / ${n.table + n.hanging} = ${f(hang(n).acceleration)} m/s²` },
      ],
      mistakes: (n) => [{ value: clean((n.hanging * G) / (n.table + n.hanging)), explain: 'שכחת את החיכוך של השולחן.' }],
      scene: (n) =>
        pulleyScene({ label: 'ארגז על שולחן ודלי תלוי', table: `${n.table} kg`, hanging: `${n.hanging} kg`, duration: 2, acceleration: hang(n).acceleration, load: 'bucket', well: true }),
    }),
  ],
}
