import { label } from '../../src/engine/scene'
import { beside } from '../decor'
import { forcesScene } from '../../src/engine/scenes'
import { connected } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Pair = { front: number; back: number; a: number }

const pair = (rng: Rng): Pair => ({ front: int(rng, 2, 10), back: int(rng, 1, 8), a: int(rng, 1, 5) })
const pull = (n: Pair) => (n.front + n.back) * n.a
const solve = (n: Pair) => connected({ pull: pull(n), front: n.front, back: n.back })

const scene = (n: Pair, unknownPull = false) =>
  forcesScene({
    label: 'שני קרונות קשורים בחבל, וכוח מושך את הקדמי',
    rope: true,
    move: { kind: 'along', a: n.a },
    bodies: [
      { look: 'wagon', text: `${n.back} kg`, forces: [] },
      { look: 'wagon', text: `${n.front} kg`, forces: [{ to: 'right', size: pull(n), text: unknownPull ? 'F = ?' : `${pull(n)} N` }] },
    ],
  })

export const connectedBodies: Subtopic = {
  id: 'newton-7',
  title: 'גופים מחוברים',
  lesson: {
    idea: [
      'קטר מושך שני קרונות. הם קשורים, ולכן כולם מאיצים יחד, באותה תאוצה.',
      'בשביל התאוצה מסתכלים על כל הרכבת כגוף אחד. בשביל החבל מסתכלים רק על מה שהוא מושך: הקרון שמאחור.',
    ],
    formulas: [
      { math: 'a = F / (m₁ + m₂)', text: 'התאוצה המשותפת: הכוח חלקי כל המסה' },
      { math: 'T = m₂ · a', text: 'המתיחות בחבל: מה שצריך כדי להאיץ את האחורי' },
    ],
    symbols: [
      { sign: 'F', meaning: 'הכוח שמושך את הקדמי', unit: 'ניוטון' },
      { sign: 'T', meaning: 'המתיחות בחבל', unit: 'ניוטון' },
      { sign: 'm₁, m₂', meaning: 'המסה של הקדמי ושל האחורי', unit: 'קילוגרם' },
      { sign: 'a', meaning: 'התאוצה המשותפת', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'מעמיסים על הקרון האחורי', result: 'התאוצה של כולם קטנה, והחבל נמתח חזק יותר.' },
      { change: 'מעמיסים על הקרון הקדמי', result: 'התאוצה קטנה, וגם המתיחות קטנה, כי האחורי מאיץ פחות.' },
      { change: 'מושכים פי 2 יותר חזק', result: 'גם התאוצה וגם המתיחות גדלות פי 2.' },
    ],
    explore: explorer({
      inputs: {
        F: { name: 'הכוח המושך', unit: 'ניוטון', min: 10, max: 100, step: 10, start: 20 },
        m1: { name: 'המסה של הקדמי', unit: 'ק״ג', min: 1, max: 10, step: 1, start: 3 },
        m2: { name: 'המסה של האחורי', unit: 'ק״ג', min: 1, max: 10, step: 1, start: 2 },
      },
      result: {
        name: 'המתיחות בחבל',
        unit: 'ניוטון',
        value: (n) => connected({ pull: n.F, front: n.m1, back: n.m2 }).tension,
      },
      math: (n) =>
        `T = ${n.m2} · ${n.F} / (${n.m1} + ${n.m2}) = ${f(connected({ pull: n.F, front: n.m1, back: n.m2 }).tension)} N`,
    }),
  },
  templates: [
    template<Pair>({
      id: 'newton-7-together',
      difficulty: 'easy',
      numbers: pair,
      text: (n) =>
        `בסופר מושכים שתי עגלות שקשורות זו לזו. הקדמית ${n.front} ק״ג, האחורית ${n.back} ק״ג, והכוח המושך הוא ${pull(n)} ניוטון. מתעלמים מהחיכוך. מה התאוצה של העגלות?`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => solve(n).acceleration,
      hint: () => 'העגלות זזות יחד. התייחסו אליהן כמו לעגלה אחת גדולה.',
      solution: (n) => [
        { text: 'המסה של שתיהן יחד.', math: `${n.front} + ${n.back} = ${n.front + n.back} kg` },
        { text: 'החוק השני על שתיהן יחד.', math: `a = ${pull(n)} / ${n.front + n.back} = ${n.a} m/s²` },
      ],
      mistakes: (n) => [
        { value: pull(n) / n.front, explain: 'הכוח מאיץ גם את העגלה האחורית. צריך לחלק בשתי המסות יחד.' },
        { value: pull(n) / n.back, explain: 'חילקת רק במסה של האחורית. צריך את שתי המסות יחד.' },
      ],
      scene: (n) => scene(n),
    }),
    template<Pair>({
      id: 'newton-7-tension',
      difficulty: 'medium',
      numbers: pair,
      text: (n) =>
        `קטר צעצוע מושך קרון של ${n.front} ק״ג בכוח של ${pull(n)} ניוטון. אל הקרון קשור בחבל עוד קרון, של ${n.back} ק״ג. אין חיכוך. מה המתיחות בחבל שבין הקרונות?`,
      unit: 'ניוטון',
      answer: (n) => solve(n).tension,
      hint: () => 'קודם מוצאים את התאוצה המשותפת. אחר כך מסתכלים רק על הקרון האחורי: מי מושך אותו?',
      solution: (n) => [
        { text: 'התאוצה של שני הקרונות יחד.', math: `a = ${pull(n)} / (${n.front} + ${n.back}) = ${n.a} m/s²` },
        { text: 'את הקרון האחורי מושך רק החבל.', math: `T = ${n.back} · ${n.a} = ${n.back * n.a} N` },
      ],
      mistakes: (n) => [
        { value: pull(n), explain: 'זה הכוח על הקרון הקדמי. חלק ממנו מאיץ את הקדמי עצמו, ורק השאר עובר לחבל.' },
        { value: n.front * n.a, explain: 'זה הכוח שמאיץ את הקרון הקדמי. החבל מושך את האחורי.' },
      ],
      scene: (n) => scene(n),
    }),
    template<Pair>({
      id: 'newton-7-rope-limit',
      difficulty: 'hard',
      numbers: (rng) => ({ front: int(rng, 10, 30, 5) * 100, back: int(rng, 5, 15, 5) * 100, a: int(rng, 1, 4) }),
      text: (n) =>
        `משאית גרר מושכת מכונית של ${n.front} ק״ג, ואליה קשור בכבל נגרר של ${n.back} ק״ג. הכבל שבין המכונית לנגרר נקרע מעל ${n.back * n.a} ניוטון. מה הכוח הגדול ביותר שבו אפשר למשוך את המכונית בלי שהכבל ייקרע? מתעלמים מהחיכוך.`,
      unit: 'ניוטון',
      answer: pull,
      hint: () => 'הכבל מאיץ רק את הנגרר. איזו תאוצה הוא יכול לתת לו לכל היותר?',
      solution: (n) => [
        { text: 'התאוצה הגדולה ביותר שהכבל יכול לתת לנגרר.', math: `a = ${n.back * n.a} / ${n.back} = ${n.a} m/s²` },
        { text: 'הכוח שנותן את התאוצה הזאת לשניהם יחד.', math: `F = (${n.front} + ${n.back}) · ${n.a} = ${pull(n)} N` },
      ],
      mistakes: (n) => [
        { value: n.back * n.a, explain: 'זו המתיחות המותרת בכבל. הכוח המושך צריך להאיץ גם את המכונית.' },
        { value: n.front * n.a, explain: 'זה הכוח שמאיץ רק את המכונית. צריך להוסיף את הנגרר.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'משאית גרר מושכת מכונית, ואליה קשור נגרר',
          rope: true,
          move: { kind: 'along', a: n.a },
          decor: beside(['towtruck', 122]),
          // כמה הכבל מחזיק
          front: (c, { cx, ground }) => label(c, `Tₘₐₓ = ${n.back * n.a} N`, cx - 52, ground - 66),
          bodies: [
            { look: 'trailer', text: `${n.back} kg`, forces: [] },
            { look: 'car', text: `${n.front} kg`, forces: [{ to: 'right', size: 1, text: 'F = ?' }] },
          ],
        }),
    }),
  ],
}
