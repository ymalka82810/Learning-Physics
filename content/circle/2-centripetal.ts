import { around, circleScene } from '../../src/engine/circle'
import { formatNumber as f } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { qty } from '../quantity'
import { FREQ, near, NET, one, PI } from './symbols'

export type Bend = { v: number; R: number }
export type Whirl = { m: number; v: number; R: number }
export type Spin = { m: number; R: number; T: number }
export type Snap = { m: number; R: number; max: number }

export const bendAccel = (n: Bend) => near((n.v * n.v) / n.R)
export const whirlForce = (n: Whirl) => near((n.m * n.v * n.v) / n.R)
export const spinOmega = (n: Spin) => (2 * PI) / n.T
export const spinForce = (n: Spin) => n.m * spinOmega(n) ** 2 * n.R
export const snapSpeed = (n: Snap) => Math.sqrt((n.max * n.R) / n.m)
export const snapFrequency = (n: Snap) => snapSpeed(n) / (2 * PI * n.R)

export const bendScene = (n: Bend) =>
  circleScene({ label: 'מכונית נוסעת במעגל במהירות קבועה', R: n.R, s: around(n.v), who: 'car', note: `v = ${n.v} m/s` })
export const whirlScene = (n: Whirl) =>
  circleScene({ label: 'כדור קשור בחוט מסתובב על שולחן חלק', R: n.R, s: around(n.v), link: 'rope', note: `m = ${n.m} kg, v = ${n.v} m/s`, duration: Math.min(8, (4 * PI * n.R) / n.v) })
export const spinScene = (n: Spin) =>
  circleScene({ label: 'משקולת קשורה בחוט מסתובבת על שולחן חלק', R: n.R, s: around((2 * PI * n.R) / n.T), link: 'rope', note: `m = ${n.m} kg`, duration: Math.min(8, n.T * 2) })
export const snapScene = (n: Snap) =>
  circleScene({ label: 'כדור בחוט מסתובב מהר יותר ויותר', R: n.R, s: around(snapSpeed(n) * 0.6), link: 'rope', note: `m = ${n.m} kg, Tₘₐₓ = ${n.max} N` })

export const bendIntro = (n: Bend) => `מכונית נוסעת במהירות קבועה של ${qty(n.v, 'm/s')} בכיכר שרדיוסה ${qty(n.R, 'm')}.`
export const whirlIntro = (n: Whirl) => `כדור שמסתו ${qty(n.m, 'kg')} קשור בחוט שאורכו ${qty(n.R, 'm')}, ומסתובב על שולחן חלק במהירות קבועה של ${qty(n.v, 'm/s')}.`
export const spinIntro = (n: Spin) => `משקולת שמסתה ${qty(n.m, 'kg')} קשורה בחוט שאורכו ${qty(n.R, 'm')}, ומסתובבת על שולחן חלק. זמן המחזור ${qty(n.T, 's')}.`
export const snapIntro = (n: Snap) => `כדור שמסתו ${qty(n.m, 'kg')} קשור בחוט שאורכו ${qty(n.R, 'm')} ומסתובב על שולחן חלק. החוט נקרע כשהמתיחות בו עוברת ${qty(n.max, 'N')}.`

export const BENDS: Bend[] = [{ v: 6, R: 12 }, { v: 10, R: 20 }, { v: 8, R: 16 }, { v: 12, R: 36 }, { v: 9, R: 27 }]
export const WHIRLS: Whirl[] = [{ m: 0.5, v: 4, R: 1 }, { m: 2, v: 5, R: 2 }, { m: 1, v: 6, R: 1.5 }, { m: 0.2, v: 3, R: 0.5 }]
export const SPINS: Spin[] = [{ m: 0.5, R: 1.5, T: 2 }, { m: 2, R: 0.8, T: 1 }, { m: 1, R: 1.2, T: 2 }, { m: 0.5, R: 0.5, T: 1 }]
export const SNAPS: Snap[] = [{ m: 0.5, R: 1, max: 64 }, { m: 0.2, R: 0.8, max: 50 }, { m: 1, R: 1.6, max: 125 }, { m: 0.5, R: 0.8, max: 125 }]

export const centripetal: Subtopic = {
  id: 'circle-2',
  title: 'תאוצה וכוח צנטריפטלי',
  lesson: {
    idea: [
      'גם כשגודל המהירות קבוע, בתנועה מעגלית הכיוון שלה משתנה כל הזמן, ולכן יש תאוצה. היא מכוונת אל מרכז המעגל, ונקראת תאוצה צנטריפטלית (רדיאלית).',
      'לפי החוק השני, תאוצה כזאת דורשת שקול כוחות אל המרכז. זה לא כוח חדש: המתיחות, החיכוך, הנורמל או המשקל הם שמספקים אותו.',
      'כשהכוח נעלם, למשל כשהחוט נקרע, הגוף ממשיך ישר, בכיוון המשיק. הוא לא עף החוצה מהמרכז.',
    ],
    formulas: [
      { math: 'aᵣ = v² / R', text: 'תאוצה צנטריפטלית' },
      { math: 'aᵣ = ω² · R', text: 'אותה תאוצה, לפי המהירות הזוויתית' },
      { math: `${NET} = m · aᵣ`, text: 'שקול הכוחות אל המרכז' },
    ],
    symbols: [
      { sign: 'aᵣ', meaning: 'תאוצה צנטריפטלית', unit: 'מטר לשנייה בריבוע' },
      { sign: 'v', meaning: 'מהירות קווית', unit: 'מטר לשנייה' },
      { sign: 'ω', meaning: 'מהירות זוויתית', unit: 'רדיאן לשנייה' },
      { sign: 'R', meaning: 'רדיוס', unit: 'מטר' },
      { sign: NET, meaning: 'שקול הכוחות אל המרכז', unit: 'ניוטון' },
    ],
    changes: [
      { change: 'המהירות כפולה', result: 'התאוצה והכוח גדלים פי 4.' },
      { change: 'אותה מהירות, רדיוס כפול', result: 'התאוצה והכוח קטנים בחצי.' },
      { change: 'אותה מהירות זוויתית, רדיוס כפול', result: 'התאוצה והכוח כפולים.' },
    ],
    explore: explorer({
      inputs: {
        v: { name: 'המהירות', unit: 'מטר לשנייה', min: 1, max: 20, step: 1, start: 10 },
        R: { name: 'הרדיוס', unit: 'מטר', min: 5, max: 50, step: 5, start: 20 },
      },
      result: { name: 'התאוצה הצנטריפטלית', unit: 'מטר לשנייה בריבוע', value: (n) => (n.v * n.v) / n.R },
      math: (n) => `aᵣ = ${n.v}² / ${n.R} = ${f((n.v * n.v) / n.R)} m/s²`,
    }),
  },
  templates: [
    template<Bend>({
      id: 'circle-2-accel',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, BENDS) }),
      text: (n) => `${bendIntro(n)} מהי התאוצה הצנטריפטלית של המכונית?`,
      unit: 'מטר לשנייה בריבוע',
      answer: bendAccel,
      hint: () => 'המהירות בריבוע חלקי הרדיוס.',
      solution: (n) => [{ text: 'תאוצה צנטריפטלית.', math: `aᵣ = ${n.v}² / ${n.R} = ${f(bendAccel(n))} m/s²` }],
      mistakes: (n) => [{ value: n.v / n.R, explain: 'את המהירות צריך להעלות בריבוע.' }, { value: 0, explain: 'גודל המהירות קבוע, אבל הכיוון משתנה. לכן יש תאוצה.' }],
      scene: bendScene,
    }),
    template<Whirl>({
      id: 'circle-2-force',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, WHIRLS) }),
      text: (n) => `${whirlIntro(n)} מהי המתיחות בחוט?`,
      unit: 'ניוטון',
      answer: whirlForce,
      hint: () => 'המתיחות היא הכוח היחיד אל המרכז.',
      solution: (n) => [{ text: 'החוק השני בכיוון הרדיאלי.', math: `T = (${n.m} · ${n.v}²) / ${n.R} = ${f(whirlForce(n))} N` }],
      mistakes: (n) => [{ value: (n.v * n.v) / n.R, explain: 'זו התאוצה. הכוח הוא המסה כפול התאוצה.' }],
      scene: whirlScene,
    }),
    template<Spin>({
      id: 'circle-2-period',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, SPINS) }),
      text: (n) => `${spinIntro(n)} מהי המתיחות בחוט?`,
      unit: 'ניוטון',
      answer: (n) => one(spinForce(n)),
      hint: () => 'קודם המהירות הזוויתית מזמן המחזור.',
      solution: (n) => [
        { text: 'המהירות הזוויתית.', math: `ω = (2 · π) / ${n.T} = ${f(spinOmega(n))} rad/s` },
        { text: 'החוק השני.', math: `T = ${n.m} · ω² · ${n.R} = ${f(one(spinForce(n)))} N` },
      ],
      mistakes: (n) => [{ value: n.m * spinOmega(n) * n.R, explain: 'את ω צריך להעלות בריבוע.' }],
      scene: spinScene,
    }),
    template<Snap>({
      id: 'circle-2-snap',
      difficulty: 'challenge',
      numbers: (rng) => ({ ...pick(rng, SNAPS) }),
      text: (n) => `${snapIntro(n)} מהי תדירות הסיבוב הגדולה ביותר שהחוט עומד בה?`,
      unit: 'הרץ',
      answer: (n) => one(snapFrequency(n)),
      hint: () => 'מצאו את המהירות שבה המתיחות מגיעה לגבול, ואז את מספר הסיבובים בשנייה.',
      solution: (n) => [
        { text: 'המהירות הגדולה ביותר.', math: `v = √((${n.max} · ${n.R}) / ${n.m}) = ${f(snapSpeed(n))} m/s` },
        { text: 'סיבובים בשנייה.', math: `${FREQ} = v / (2 · π · ${n.R}) = ${f(one(snapFrequency(n)))} Hz` },
      ],
      mistakes: (n) => [{ value: snapSpeed(n) / n.R, explain: 'זו המהירות הזוויתית. חלקו ב־2π כדי לקבל תדירות.' }],
      scene: snapScene,
    }),
  ],
}
