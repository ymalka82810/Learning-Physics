import { circleScene, speeding } from '../../src/engine/circle'
import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { qty } from '../quantity'
import { ANGACC, near, THETA } from './symbols'

export type Start = { a: number; R: number }
export type Turning = { alpha: number; t: number; R: number }
export type Both = { a: number; R: number; t: number }
export type Limit = { m: number; a: number; R: number; mu: number }

export const startAlpha = (n: Start) => near(n.a / n.R)
export const omegaAt = (n: Turning) => near(n.alpha * n.t)
export const angleAt = (n: Turning) => near((n.alpha * n.t * n.t) / 2)
export const speedAt = (n: Both) => near(n.a * n.t)
export const radialAt = (n: Both) => near((n.a * n.t) ** 2 / n.R)
export const totalAt = (n: Both) => Math.hypot(radialAt(n), n.a)
export const limitRadial = (n: Limit) => Math.sqrt((n.mu * G) ** 2 - n.a ** 2)
export const limitSpeed = (n: Limit) => Math.sqrt(limitRadial(n) * n.R)
export const limitTime = (n: Limit) => limitSpeed(n) / n.a

export const startScene = (n: Start) =>
  circleScene({ label: 'רץ מתחיל ממנוחה ומאיץ על מסלול מעגלי', R: n.R, s: speeding(n.a), who: 'person', note: `aₜ = ${n.a} m/s²`, duration: 5 })
export const turningScene = (n: Turning) =>
  circleScene({ label: 'גלגל מתחיל להסתובב ומאיץ', R: n.R, s: speeding(n.alpha * n.R), who: 'ball', link: 'arm', note: `α = ${n.alpha} rad/s²`, duration: n.t })
export const bothScene = (n: Both) =>
  circleScene({ label: 'מכונית מתחילה ממנוחה ומאיצה במסלול מעגלי', R: n.R, s: speeding(n.a), who: 'car', note: `aₜ = ${n.a} m/s²`, duration: n.t })
export const limitScene = (n: Limit) =>
  circleScene({ label: 'מכונית מאיצה במסלול מעגלי עד שהגלגלים מתקשים לאחוז', R: n.R, s: speeding(n.a), who: 'car', note: `aₜ = ${n.a} m/s², μₛ = ${n.mu}`, duration: 5 })

export const startIntro = (n: Start) => `רץ מתחיל לנוע ממנוחה על מסלול מעגלי שרדיוסו ${qty(n.R, 'm')}, בתאוצה משיקית קבועה של ${qty(n.a, 'm/s²')}.`
export const turningIntro = (n: Turning) => `גלגל ענק שרדיוסו ${qty(n.R, 'm')} מתחיל להסתובב ממנוחה, בתאוצה זוויתית קבועה של ${qty(n.alpha, 'rad/s²')}.`
export const bothIntro = (n: Both) => `מכונית מתחילה לנוע ממנוחה במסלול מעגלי שרדיוסו ${qty(n.R, 'm')}, בתאוצה משיקית קבועה של ${qty(n.a, 'm/s²')}.`
export const limitIntro = (n: Limit) => `מכונית שמסתה ${qty(n.m, 'kg')} מתחילה לנוע ממנוחה במסלול מעגלי אופקי שרדיוסו ${qty(n.R, 'm')}, בתאוצה משיקית קבועה של ${qty(n.a, 'm/s²')}. מקדם החיכוך הסטטי ${f(n.mu)}. (g = ${G})`

export const STARTS: Start[] = [{ a: 1, R: 10 }, { a: 2, R: 10 }, { a: 3, R: 15 }, { a: 2, R: 20 }]
export const TURNINGS: Turning[] = [{ alpha: 0.1, t: 4, R: 8 }, { alpha: 0.05, t: 10, R: 10 }, { alpha: 0.2, t: 4, R: 5 }, { alpha: 0.02, t: 10, R: 12 }]
export const BOTHS: Both[] = [{ a: 3, R: 225, t: 10 }, { a: 3, R: 36, t: 4 }, { a: 4, R: 192, t: 6 }, { a: 6, R: 72, t: 4 }]
export const LIMITS: Limit[] = [{ m: 800, a: 3, R: 36, mu: 0.5 }, { m: 600, a: 4, R: 48, mu: 0.5 }, { m: 1000, a: 6, R: 72, mu: 1 }, { m: 900, a: 3, R: 81, mu: 0.5 }]

export const tangential: Subtopic = {
  id: 'circle-4',
  title: 'תאוצה משיקית',
  lesson: {
    idea: [
      'כשגם גודל המהירות משתנה, יש שתי תאוצות: צנטריפטלית אל המרכז, שמשנה את הכיוון, ומשיקית לאורך המסלול, שמשנה את הגודל.',
      'כשהתאוצה המשיקית קבועה, המשוואות הן כמו בקו ישר, כשאורך הקשת s מחליף את ההעתק. אפשר לכתוב אותן גם עם זוויות.',
      'שתי התאוצות מאונכות זו לזו, ולכן התאוצה הכוללת מחושבת לפי פיתגורס.',
    ],
    formulas: [
      { math: `aₜ = ${ANGACC} · R`, text: 'תאוצה משיקית ותאוצה זוויתית' },
      { math: `ω = ω₀ + ${ANGACC} · t`, text: 'מהירות זוויתית' },
      { math: `${THETA} = ω₀ · t + (${ANGACC} · t²) / 2`, text: 'הזווית שעוברים' },
      { math: 'a = √(aᵣ² + aₜ²)', text: 'התאוצה הכוללת' },
    ],
    symbols: [
      { sign: 'aₜ', meaning: 'תאוצה משיקית', unit: 'מטר לשנייה בריבוע' },
      { sign: ANGACC, meaning: 'תאוצה זוויתית', unit: 'רדיאן לשנייה בריבוע' },
      { sign: 'ω', meaning: 'מהירות זוויתית', unit: 'רדיאן לשנייה' },
      { sign: THETA, meaning: 'זווית', unit: 'רדיאן' },
      { sign: 'aᵣ', meaning: 'תאוצה צנטריפטלית', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'עובר יותר זמן', result: 'המהירות גדלה, ולכן התאוצה הצנטריפטלית גדלה. המשיקית קבועה.' },
      { change: 'התאוצה המשיקית אפס', result: 'חוזרים לתנועה מעגלית במהירות קבועה.' },
    ],
    explore: explorer({
      inputs: {
        a: { name: 'התאוצה המשיקית', unit: 'מטר לשנייה בריבוע', min: 1, max: 5, step: 1, start: 2 },
        t: { name: 'הזמן', unit: 'שניות', min: 1, max: 20, step: 1, start: 10 },
      },
      result: { name: 'התאוצה הצנטריפטלית ברדיוס 100 מטר', unit: 'מטר לשנייה בריבוע', value: (n) => (n.a * n.t) ** 2 / 100 },
      math: (n) => `aᵣ = (${n.a} · ${n.t})² / 100 = ${f((n.a * n.t) ** 2 / 100)} m/s²`,
    }),
  },
  templates: [
    template<Start>({
      id: 'circle-4-alpha',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, STARTS) }),
      text: (n) => `${startIntro(n)} מהי התאוצה הזוויתית של הרץ?`,
      unit: 'רדיאן לשנייה בריבוע',
      answer: startAlpha,
      hint: () => 'התאוצה המשיקית חלקי הרדיוס.',
      solution: (n) => [{ text: 'הקשר בין שתי התאוצות.', math: `${ANGACC} = ${n.a} / ${n.R} = ${f(startAlpha(n))} rad/s²` }],
      mistakes: (n) => [{ value: n.a * n.R, explain: 'צריך לחלק ברדיוס, לא לכפול.' }],
      scene: startScene,
    }),
    template<Turning>({
      id: 'circle-4-angle',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, TURNINGS) }),
      text: (n) => `${turningIntro(n)} איזו זווית עובר הגלגל ב־${qty(n.t, 's')} הראשונות?`,
      unit: 'רדיאן',
      answer: angleAt,
      hint: () => 'כמו דרך מתוך מנוחה, עם α במקום a.',
      solution: (n) => [{ text: 'מתחילים ממנוחה.', math: `${THETA} = (${n.alpha} · ${n.t}²) / 2 = ${f(angleAt(n))} rad` }],
      mistakes: (n) => [{ value: n.alpha * n.t, explain: 'זו המהירות הזוויתית בסוף, לא הזווית.' }],
      scene: turningScene,
    }),
    template<Both>({
      id: 'circle-4-total',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, BOTHS) }),
      text: (n) => `${bothIntro(n)} מה גודל התאוצה הכוללת של המכונית כעבור ${qty(n.t, 's')}?`,
      unit: 'מטר לשנייה בריבוע',
      answer: totalAt,
      hint: () => 'מצאו את המהירות, את aᵣ, ואז פיתגורס.',
      solution: (n) => [
        { text: 'המהירות והתאוצה הצנטריפטלית.', math: `aᵣ = (${n.a} · ${n.t})² / ${n.R} = ${f(radialAt(n))} m/s²` },
        { text: 'שתי התאוצות מאונכות.', math: `a = √(${f(radialAt(n))}² + ${n.a}²) = ${f(totalAt(n))} m/s²` },
      ],
      mistakes: (n) => [{ value: radialAt(n) + n.a, explain: 'התאוצות מאונכות זו לזו, ולכן לא מחברים אותן ישר.' }],
      scene: bothScene,
    }),
    template<Limit>({
      id: 'circle-4-limit',
      difficulty: 'challenge',
      numbers: (rng) => ({ ...pick(rng, LIMITS) }),
      text: (n) => `${limitIntro(n)} כעבור כמה זמן תתחיל המכונית להחליק?`,
      unit: 'שניות',
      answer: limitTime,
      hint: () => 'החיכוך נותן את שתי התאוצות יחד. גודל התאוצה הכוללת לא יכול לעבור את μₛ · g.',
      solution: (n) => [
        { text: 'התאוצה הצנטריפטלית בגבול.', math: `aᵣ = √((${n.mu} · ${G})² − ${n.a}²) = ${f(limitRadial(n))} m/s²` },
        { text: 'המהירות שבה מגיעים אליה.', math: `v = √(aᵣ · ${n.R}) = ${f(limitSpeed(n))} m/s` },
        { text: 'הזמן מתוך מנוחה.', math: `t = v / ${n.a} = ${f(limitTime(n))} s` },
      ],
      mistakes: (n) => [{ value: Math.sqrt(n.mu * G * n.R) / n.a, explain: 'חלק מהחיכוך משמש גם לתאוצה המשיקית.' }],
      scene: limitScene,
    }),
  ],
}
