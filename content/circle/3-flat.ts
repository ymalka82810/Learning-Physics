import { around, circleScene, coneScene } from '../../src/engine/circle'
import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { ANGLES, qty, trig } from '../quantity'
import { near, one, PERIOD, PI } from './symbols'

export type Curve = { m: number; v: number; R: number }
export type Grip = { mu: number; R: number }
export type Swing = { m: number; L: number; angle: number; sin: number; cos: number }
export type Banked = { m: number; R: number; angle: number; sin: number; cos: number }

export const curveFriction = (n: Curve) => near((n.m * n.v * n.v) / n.R)
export const gripSpeed = (n: Grip) => Math.sqrt(n.mu * G * n.R)
export const swingTension = (n: Swing) => near((n.m * G) / n.cos)
export const swingRadius = (n: Swing) => near(n.L * n.sin)
export const swingPeriod = (n: Swing) => 2 * PI * Math.sqrt((n.L * n.cos) / G)
export const bankSpeed = (n: Banked) => Math.sqrt((G * n.R * n.sin) / n.cos)
export const bankNormal = (n: Banked) => near((n.m * G) / n.cos)

export const curveScene = (n: Curve) =>
  circleScene({ label: 'מכונית בסיבוב אופקי', R: n.R, s: around(n.v), who: 'car', note: `m = ${n.m} kg, v = ${n.v} m/s` })
export const gripScene = (n: Grip) =>
  circleScene({ label: 'מכונית בסיבוב אופקי, והחיכוך מחזיק אותה', R: n.R, s: around(gripSpeed(n) * 0.7), who: 'car', note: `μₛ = ${n.mu}` })
export const swingScene = (n: Swing) =>
  coneScene({ label: 'נדנדה מסתובבת: מושב תלוי בחוט ומתאר מעגל אופקי', angle: n.angle, length: `L = ${n.L} m` })
export const bankScene = (n: Banked) =>
  circleScene({ label: 'מכונית בסיבוב מוגבה', R: n.R, s: around(bankSpeed(n)), who: 'car', note: `זווית ההגבהה ${n.angle}°` })

export const curveIntro = (n: Curve) => `מכונית שמסתה ${qty(n.m, 'kg')} נוסעת במהירות קבועה של ${qty(n.v, 'm/s')} בסיבוב אופקי שרדיוסו ${qty(n.R, 'm')}.`
export const gripIntro = (n: Grip) => `מכונית נוסעת בסיבוב אופקי שרדיוסו ${qty(n.R, 'm')}. מקדם החיכוך הסטטי בין הגלגלים לכביש ${f(n.mu)}. (g = ${G})`
export const swingIntro = (n: Swing) => `מושב של נדנדה מסתובבת, שמסתו עם היושב בו ${qty(n.m, 'kg')}, תלוי בחבל שאורכו ${qty(n.L, 'm')}. הוא מסתובב במעגל אופקי, והחבל יוצר זווית של \u2066${n.angle}°\u2069 עם האנך. ${trig(n)} (g = ${G})`
export const bankIntro = (n: Banked) => `סיבוב בכביש שרדיוסו ${qty(n.R, 'm')} מוגבה בזווית של \u2066${n.angle}°\u2069. מכונית שמסתה ${qty(n.m, 'kg')} עוברת בו במהירות שבה לא דרוש חיכוך כלל. ${trig(n)} (g = ${G})`

export const CURVES: Curve[] = [{ m: 800, v: 10, R: 40 }, { m: 1000, v: 12, R: 48 }, { m: 600, v: 15, R: 75 }, { m: 1200, v: 8, R: 32 }]
export const GRIPS: Grip[] = [{ mu: 0.5, R: 20 }, { mu: 0.4, R: 36 }, { mu: 0.8, R: 50 }, { mu: 0.6, R: 24 }, { mu: 0.25, R: 40 }]
export const SWINGS: Swing[] = [{ m: 60, L: 2.5, ...ANGLES[0]! }, { m: 30, L: 10, ...ANGLES[0]! }, { m: 60, L: 5.5, ...ANGLES[1]! }, { m: 30, L: 9, ...ANGLES[1]! }]
export const BANKS: Banked[] = [...ANGLES.map((a) => ({ m: 900, R: 30, ...a })), ...ANGLES.map((a) => ({ m: 1200, R: 120, ...a }))]

export const flatCircle: Subtopic = {
  id: 'circle-3',
  title: 'כוחות במעגל אופקי',
  lesson: {
    idea: [
      'בכל תרגיל מזהים קודם את מרכז המעגל ואת הרדיוס, משרטטים את כל הכוחות, ומפרקים אותם לציר שפונה אל המרכז ולציר שמאונך לו.',
      'בציר שפונה אל המרכז שקול הכוחות שווה למסה כפול התאוצה הצנטריפטלית. בציר המאונך לו אין תאוצה, והכוחות מתאזנים.',
      'בכביש אופקי החיכוך הסטטי הוא שפונה אל המרכז. בכביש מוגבה גם לנורמל יש רכיב אל המרכז.',
    ],
    formulas: [
      { math: 'f = (m · v²) / R', text: 'סיבוב בכביש אופקי' },
      { math: 'vₘₐₓ = √(μₛ · g · R)', text: 'המהירות הגדולה ביותר בלי להחליק' },
      { math: 'T · cos θ = m · g', text: 'מטוטלת קונית, ציר אנכי' },
      { math: 'tan θ = v² / (g · R)', text: 'זווית ההגבהה שבה לא דרוש חיכוך' },
    ],
    symbols: [
      { sign: 'f', meaning: 'חיכוך', unit: 'ניוטון' },
      { sign: 'μₛ', meaning: 'מקדם החיכוך הסטטי', unit: 'בלי יחידה' },
      { sign: 'T', meaning: 'מתיחות', unit: 'ניוטון' },
      { sign: 'N', meaning: 'כוח נורמלי', unit: 'ניוטון' },
      { sign: 'θ', meaning: 'הזווית עם האנך, או זווית ההגבהה', unit: 'מעלות' },
      { sign: 'g', meaning: 'תאוצת הכובד', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'הכביש רטוב', result: 'μ קטן יותר, והמהירות הגדולה ביותר קטנה.' },
      { change: 'המכונית כבדה יותר', result: 'המהירות הגדולה ביותר לא משתנה: המסה מצטמצמת.' },
      { change: 'הנדנדה מסתובבת מהר יותר', result: 'החבל מתרחק מהאנך, והמתיחות גדלה.' },
    ],
    explore: explorer({
      inputs: {
        mu: { name: 'מקדם החיכוך', unit: '', min: 0.1, max: 1, step: 0.1, start: 0.5 },
        R: { name: 'רדיוס הסיבוב', unit: 'מטר', min: 10, max: 100, step: 10, start: 20 },
      },
      result: { name: 'המהירות הגדולה ביותר', unit: 'מטר לשנייה', value: (n) => Math.sqrt(n.mu * G * n.R) },
      math: (n) => `vₘₐₓ = √(${f(n.mu)} · ${G} · ${n.R}) = ${f(Math.sqrt(n.mu * G * n.R))} m/s`,
    }),
  },
  templates: [
    template<Curve>({
      id: 'circle-3-curve',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, CURVES) }),
      text: (n) => `${curveIntro(n)} מהו כוח החיכוך שפועל עליה אל מרכז הסיבוב?`,
      unit: 'ניוטון',
      answer: curveFriction,
      hint: () => 'בכביש אופקי רק החיכוך פונה אל המרכז.',
      solution: (n) => [{ text: 'החוק השני בכיוון הרדיאלי.', math: `f = (${n.m} · ${n.v}²) / ${n.R} = ${f(curveFriction(n))} N` }],
      mistakes: (n) => [{ value: n.m * G, explain: 'זה המשקל. הוא אנכי, ולא פונה אל מרכז הסיבוב.' }],
      scene: curveScene,
    }),
    template<Grip>({
      id: 'circle-3-grip',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, GRIPS) }),
      text: (n) => `${gripIntro(n)} מהי המהירות הגדולה ביותר שבה אפשר לעבור את הסיבוב בלי להחליק?`,
      unit: 'מטר לשנייה',
      answer: gripSpeed,
      hint: () => 'בגבול ההחלקה החיכוך הוא μₛ · N.',
      solution: (n) => [{ text: 'המסה מצטמצמת.', math: `v = √(${f(n.mu)} · ${G} · ${n.R}) = ${f(gripSpeed(n))} m/s` }],
      mistakes: (n) => [{ value: n.mu * G * n.R, explain: 'זו המהירות בריבוע. חסר שורש.' }],
      scene: gripScene,
    }),
    template<Swing>({
      id: 'circle-3-swing',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, SWINGS) }),
      text: (n) => `${swingIntro(n)} מהו זמן המחזור?`,
      unit: 'שניות',
      answer: (n) => one(swingPeriod(n)),
      hint: () => 'ציר אנכי: T · cos θ = m · g. ציר רדיאלי: T · sin θ = m · ω² · R, ו־R = L · sin θ.',
      solution: (n) => [{ text: 'המסה והסינוס מצטמצמים.', math: `${PERIOD} = 2 · π · √((${n.L} · ${n.cos}) / ${G}) = ${f(one(swingPeriod(n)))} s` }],
      mistakes: (n) => [{ value: 2 * PI * Math.sqrt(n.L / G), explain: 'בגובה של המעגל מופיע L · cos θ, ולא כל אורך החבל.' }],
      scene: swingScene,
    }),
    template<Banked>({
      id: 'circle-3-bank',
      difficulty: 'challenge',
      numbers: (rng) => ({ ...pick(rng, BANKS) }),
      text: (n) => `${bankIntro(n)} מהי המהירות הזאת?`,
      unit: 'מטר לשנייה',
      answer: bankSpeed,
      hint: () => 'לנורמל יש רכיב אנכי שמאזן את המשקל, ורכיב אל המרכז.',
      solution: (n) => [{ text: 'מחלקים את משוואת הציר הרדיאלי במשוואת הציר האנכי.', math: `v = √((${G} · ${n.R} · ${n.sin}) / ${n.cos}) = ${f(bankSpeed(n))} m/s` }],
      mistakes: (n) => [{ value: Math.sqrt(G * n.R * n.sin), explain: 'היחס הוא tan θ, כלומר הסינוס חלקי הקוסינוס.' }],
      scene: bankScene,
    }),
  ],
}
