import { springScene } from '../../src/engine/shapes'
import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { qty } from '../quantity'

export type Pulled = { k: number; x: number }
export type Hung = { m: number; x: number }
export type Second = { m1: number; u: number; m2: number }
export type Lift = { m: number; k: number; a: number }

const near = (x: number) => Math.round(x * 100) / 100
export const springForce = (n: Pulled) => near(n.k * n.x)
export const hungConstant = (n: Hung) => near((n.m * G) / n.x)
export const secondStretch = (n: Second) => n.m2 * n.u
export const liftForce = (n: Lift) => near(n.m * (G + n.a))
export const liftStretch = (n: Lift) => (liftForce(n) / n.k) * 100

export const pulledScene = (n: Pulled) => springScene({ label: 'יד מושכת קפיץ שקצהו קשור לקיר', hand: true, k: `k = ${n.k} N/m`, stretch: `${n.x} m`, load: 'F = ?' })
export const hungScene = (n: Hung) => springScene({ label: 'משקולת תלויה על קפיץ ומותחת אותו', k: 'k = ?', stretch: `${n.x} m`, load: `${n.m} kg` })
export const secondScene = (n: Second) =>
  springScene({ label: 'משקולות שונות תלויות על אותו קפיץ', k: 'k = ?', stretch: `${n.m1 * n.u} cm`, load: `${n.m1} kg` })
export const liftScene = (n: Lift) =>
  springScene({ label: 'משקולת תלויה על קפיץ בתוך מעלית שמאיצה כלפי מעלה', k: `k = ${n.k} N/m`, stretch: 'Δℓ = ?', load: `${n.m} kg`, lift: `a = ${n.a} m/s²` })

export const pulledIntro = (n: Pulled) => `קפיץ שקבוע הקפיץ שלו ${qty(n.k, 'N/m')} קשור בקצה אחד לקיר. מושכים את הקצה השני, והקפיץ מתארך ב־${qty(n.x, 'm')}.`
export const hungText = (n: Hung) => `תולים משקולת שמסתה ${qty(n.m, 'kg')} על קפיץ, והוא מתארך ב־${qty(n.x, 'm')}. המשקולת במנוחה. מהו קבוע הקפיץ? (g = ${G})`
export const secondIntro = (n: Second) => `כשתולים על קפיץ משקולת שמסתה ${qty(n.m1, 'kg')}, הוא מתארך ב־${qty(n.m1 * n.u, 'cm')}. (g = ${G})`
export const liftIntro = (n: Lift) =>
  `משקולת שמסתה ${qty(n.m, 'kg')} תלויה על קפיץ שקבוע הקפיץ שלו ${qty(n.k, 'N/m')}, בתוך מעלית שמאיצה כלפי מעלה בתאוצה של ${qty(n.a, 'm/s²')}. המשקולת במנוחה ביחס למעלית. (g = ${G})`

export const spring: Subtopic = {
  id: 'newton-14',
  title: 'כוח קפיץ: חוק הוק',
  lesson: {
    idea: [
      'מותחים קפיץ והוא מושך בחזרה. מותחים יותר והוא מושך חזק יותר. לוחצים אותו והוא דוחף החוצה.',
      'כל עוד לא מגזימים, הכוח גדל באותו יחס כמו ההתארכות: התארכות כפולה, כוח כפול. זה חוק הוק.',
      'כל קפיץ והקשיחות שלו. המספר שמתאר אותה נקרא קבוע הקפיץ: כמה ניוטון צריך לכל מטר של התארכות. כך עובד גם מאזן קפיץ.',
    ],
    formulas: [
      { math: 'F = k · Δℓ', text: 'גודל הכוח שהקפיץ מפעיל, בכיוון שמנוגד למתיחה או ללחיצה' },
      { math: 'k = F / Δℓ', text: 'קבוע הקפיץ' },
      { math: 'k · Δℓ = m · g', text: 'משקולת שתלויה במנוחה: כוח הקפיץ שווה למשקל' },
    ],
    symbols: [
      { sign: 'F', meaning: 'כוח הקפיץ', unit: 'ניוטון' },
      { sign: 'k', meaning: 'קבוע הקפיץ', unit: 'ניוטון למטר' },
      { sign: 'Δℓ', meaning: 'ההתארכות או ההתקצרות מהאורך הרפוי', unit: 'מטר' },
      { sign: 'm', meaning: 'מסה', unit: 'קילוגרם' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'תולים מסה כפולה', result: 'ההתארכות כפולה.' },
      { change: 'קפיץ קשיח פי 2', result: 'באותו כוח הוא מתארך חצי.' },
      { change: 'המעלית מאיצה כלפי מעלה', result: 'הקפיץ צריך גם להאיץ את המשקולת, ולכן הוא מתארך יותר.' },
    ],
    explore: explorer({
      inputs: {
        k: { name: 'קבוע הקפיץ', unit: 'ניוטון למטר', min: 50, max: 500, step: 50, start: 200 },
        x: { name: 'ההתארכות', unit: 'מטר', min: 0, max: 0.5, step: 0.05, start: 0.2 },
      },
      result: { name: 'כוח הקפיץ', unit: 'ניוטון', value: (n) => n.k * n.x },
      math: (n) => `F = ${n.k} · ${f(n.x)} = ${f(n.k * n.x)} N`,
    }),
  },
  templates: [
    template<Pulled>({
      id: 'newton-14-force',
      difficulty: 'easy',
      numbers: (rng) => ({ k: 100 * int(rng, 1, 5), x: int(rng, 1, 4) / 10 }),
      text: (n) => `${pulledIntro(n)} מה גודל הכוח שהקפיץ מפעיל?`,
      unit: 'ניוטון',
      answer: springForce,
      hint: () => 'חוק הוק: קבוע הקפיץ כפול ההתארכות.',
      solution: (n) => [{ text: 'לפי חוק הוק.', math: `F = ${n.k} · ${n.x} = ${f(springForce(n))} N` }],
      mistakes: (n) => [
        { value: n.k / n.x, explain: 'חילקת. הכוח הוא קבוע הקפיץ כפול ההתארכות.' },
        { value: n.k, explain: 'זה הכוח להתארכות של מטר שלם.' },
      ],
      scene: pulledScene,
    }),
    template<Hung>({
      id: 'newton-14-constant',
      difficulty: 'medium',
      numbers: (rng) => ({ m: int(rng, 1, 6), x: pick(rng, [0.05, 0.1, 0.2, 0.25]) }),
      text: hungText,
      unit: 'ניוטון למטר',
      answer: hungConstant,
      hint: () => 'המשקולת במנוחה, ולכן כוח הקפיץ שווה למשקל.',
      solution: (n) => [
        { text: 'כוח הקפיץ שווה למשקל.', math: `F = ${n.m} · ${G} = ${f(n.m * G)} N` },
        { text: 'קבוע הקפיץ הוא הכוח חלקי ההתארכות.', math: `k = ${f(n.m * G)} / ${n.x} = ${f(hungConstant(n))} N/m` },
      ],
      mistakes: (n) => [
        { value: n.m / n.x, explain: 'הצבת את המסה במקום הכוח. הכוח הוא המשקל.' },
        { value: n.m * G * n.x, explain: 'כפלת בהתארכות. צריך לחלק.' },
      ],
      scene: hungScene,
    }),
    template<Second>({
      id: 'newton-14-second',
      difficulty: 'hard',
      numbers: (rng) => ({ m1: int(rng, 1, 3), u: pick(rng, [2, 4, 5]), m2: int(rng, 4, 8) }),
      text: (n) => `${secondIntro(n)} בכמה סנטימטרים יתארך הקפיץ כשתולים עליו במקומה משקולת שמסתה ${qty(n.m2, 'kg')}?`,
      unit: 'ס״מ',
      answer: secondStretch,
      hint: () => 'זה אותו קפיץ, ולכן קבוע הקפיץ לא משתנה.',
      solution: (n) => [
        { text: 'ההתארכות גדלה באותו יחס כמו המשקל.', math: `Δℓ = (${n.m1 * n.u} · ${n.m2}) / ${n.m1} = ${secondStretch(n)} cm` },
      ],
      mistakes: (n) => [
        { value: n.m1 * n.u + (n.m2 - n.m1), explain: 'הוספת את הפרש המסות להתארכות. ההתארכות גדלה ביחס, ולא בתוספת קבועה.' },
        { value: (n.m1 * n.u * n.m1) / n.m2, explain: 'היחס הפוך. מסה גדולה יותר מותחת יותר.' },
      ],
      scene: secondScene,
    }),
    template<Lift>({
      id: 'newton-14-lift',
      difficulty: 'challenge',
      numbers: (rng) => ({ m: 2 * int(rng, 1, 4), k: pick(rng, [100, 200, 400, 500]), a: int(rng, 1, 4) }),
      text: (n) => `${liftIntro(n)} בכמה סנטימטרים מתוח הקפיץ?`,
      unit: 'ס״מ',
      answer: liftStretch,
      hint: () => 'כתבו את החוק השני למשקולת: כוח הקפיץ למעלה, המשקל למטה.',
      solution: (n) => [
        { text: 'כוח הקפיץ גדול מהמשקל, כי המשקולת מאיצה כלפי מעלה.', math: `F = ${n.m} · (${G} + ${n.a}) = ${f(liftForce(n))} N` },
        { text: 'ההתארכות, ואז מעבר לסנטימטרים.', math: `Δℓ = (${f(liftForce(n))} / ${n.k}) · 100 = ${f(liftStretch(n))} cm` },
      ],
      mistakes: (n) => [
        { value: ((n.m * G) / n.k) * 100, explain: 'זו ההתארכות במנוחה. המעלית מאיצה, ולכן הכוח גדול מהמשקל.' },
        { value: ((n.m * (G - n.a)) / n.k) * 100, explain: 'חיסרת את התאוצה. כשמאיצים כלפי מעלה מוסיפים אותה.' },
        { value: liftForce(n) / n.k, explain: 'זו ההתארכות במטרים. ביקשו בסנטימטרים.' },
      ],
      scene: liftScene,
    }),
  ],
}
