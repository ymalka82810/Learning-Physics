import { around, circleScene } from '../../src/engine/circle'
import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { qty } from '../quantity'
import { near } from './symbols'

/* מעגל אנכי, בלי שימור אנרגיה: המהירות בכל נקודה שעליה שואלים נתונה בשאלה. */

export type Dip = { m: number; v: number; R: number }
export type Crest = { m: number; v: number; R: number }
export type Bucket = { m: number; R: number; v: number }
export type Loop = { m: number; R: number; u: number; w: number }

export const dipNormal = (n: Dip) => near(n.m * (G + (n.v * n.v) / n.R))
export const crestNormal = (n: Crest) => near(n.m * (G - (n.v * n.v) / n.R))
export const minSpeed = (n: { R: number }) => Math.sqrt(G * n.R)
export const topTension = (n: Bucket) => near((n.m * n.v * n.v) / n.R - n.m * G)
export const loopBottom = (n: Loop) => near(n.m * ((n.u * n.u) / n.R + G))
export const loopTop = (n: Loop) => near(n.m * ((n.w * n.w) / n.R - G))
export const loopGap = (n: Loop) => near(loopBottom(n) - loopTop(n))

export const dipScene = (n: Dip) =>
  circleScene({ label: 'קרון עובר בתחתית של מסלול מעגלי', R: n.R, s: around(n.v), vertical: true, who: 'wagon', note: `m = ${n.m} kg, v = ${n.v} m/s` })
export const crestScene = (n: Crest) =>
  circleScene({ label: 'קרון עובר בראש גבעה עגולה', R: n.R, s: around(n.v), vertical: true, from: Math.PI / 2 + 0.9, who: 'wagon', note: `m = ${n.m} kg, v = ${n.v} m/s`, duration: (1.8 * n.R) / n.v })
export const bucketScene = (n: Bucket) =>
  circleScene({ label: 'דלי מים קשור בחבל ומסתובב במעגל אנכי', R: n.R, s: around(n.v), vertical: true, who: 'bucket', link: 'rope', note: `m = ${n.m} kg` })
export const loopScene = (n: Loop) =>
  circleScene({ label: 'קרון עובר לולאה אנכית', R: n.R, s: around((n.u + n.w) / 2), vertical: true, who: 'wagon', note: `m = ${n.m} kg`, duration: 6 })

export const dipIntro = (n: Dip) => `קרון שמסתו ${qty(n.m, 'kg')} עובר בתחתית של שקע מעגלי שרדיוסו ${qty(n.R, 'm')}, במהירות ${qty(n.v, 'm/s')}. (g = ${G})`
export const crestIntro = (n: Crest) => `קרון שמסתו ${qty(n.m, 'kg')} עובר בראש גבעה מעגלית שרדיוסה ${qty(n.R, 'm')}, במהירות ${qty(n.v, 'm/s')}. (g = ${G})`
export const bucketIntro = (n: Bucket) => `דלי מים שמסתו ${qty(n.m, 'kg')} קשור בחבל שאורכו ${qty(n.R, 'm')} ומסתובב במעגל אנכי. (g = ${G})`
export const loopIntro = (n: Loop) => `קרון שמסתו ${qty(n.m, 'kg')} עובר לולאה אנכית שרדיוסה ${qty(n.R, 'm')}. מהירותו בתחתית ${qty(n.u, 'm/s')} ובראש הלולאה ${qty(n.w, 'm/s')}. (g = ${G})`

export const DIPS: Dip[] = [{ m: 200, v: 10, R: 20 }, { m: 300, v: 8, R: 16 }, { m: 150, v: 12, R: 24 }, { m: 250, v: 6, R: 12 }]
export const CRESTS: Crest[] = [{ m: 200, v: 6, R: 12 }, { m: 300, v: 8, R: 20 }, { m: 150, v: 5, R: 10 }, { m: 250, v: 10, R: 25 }]
export const BUCKETS: Bucket[] = [{ m: 2, R: 1, v: 4 }, { m: 3, R: 0.9, v: 6 }, { m: 1, R: 1.6, v: 8 }, { m: 4, R: 2.5, v: 10 }]
export const LOOPS: Loop[] = [{ m: 100, R: 5, u: 20, w: 15 }, { m: 200, R: 8, u: 22, w: 13 }, { m: 150, R: 10, u: 25, w: 15 }, { m: 120, R: 4, u: 16, w: 10 }]

export const verticalCircle: Subtopic = {
  id: 'circle-5',
  title: 'מעגל אנכי',
  lesson: {
    idea: [
      'במעגל אנכי המשקל פונה תמיד למטה: בתחתית הוא מתרחק מהמרכז, ובראש הוא פונה אל המרכז. לכן הנורמל או המתיחות שונים מאוד בין שתי הנקודות.',
      'בתחתית מרגישים כבדים יותר, ובראש גבעה קלים יותר.',
      'בראש הלולאה יש מהירות קטנה ביותר, המהירות הקריטית. מתחתיה הגוף ניתק מהמסלול, והחבל מתרפה.',
      'איך המהירות משתנה מנקודה לנקודה לומדים בפרק האנרגיה. כאן המהירות בכל נקודה נתונה בשאלה.',
    ],
    formulas: [
      { math: 'N = m · (g + v² / R)', text: 'תחתית המסלול' },
      { math: 'N = m · (g − v² / R)', text: 'ראש גבעה' },
      { math: 'T + m · g = (m · v²) / R', text: 'ראש הלולאה, או דלי בחבל' },
      { math: 'v꜀ = √(g · R)', text: 'המהירות הקריטית בראש הלולאה' },
      { math: 'aₜ = g · sin θ', text: 'התאוצה המשיקית, כש־θ היא הזווית מהתחתית' },
    ],
    symbols: [
      { sign: 'N', meaning: 'כוח נורמלי', unit: 'ניוטון' },
      { sign: 'T', meaning: 'מתיחות', unit: 'ניוטון' },
      { sign: 'v꜀', meaning: 'מהירות קריטית', unit: 'מטר לשנייה' },
      { sign: 'θ', meaning: 'הזווית בין הרדיוס לאנך כלפי מטה', unit: 'מעלות' },
      { sign: 'g', meaning: 'תאוצת הכובד', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'עוברים את תחתית השקע מהר יותר', result: 'הנורמל גדל, ומרגישים כבדים יותר.' },
      { change: 'עוברים את ראש הגבעה מהר יותר', result: 'הנורמל קטן, ובמהירות √(g · R) הוא אפס.' },
      { change: 'לולאה גדולה יותר', result: 'צריך מהירות גדולה יותר בראש כדי לא ליפול.' },
    ],
    explore: explorer({
      inputs: {
        v: { name: 'המהירות בתחתית', unit: 'מטר לשנייה', min: 0, max: 20, step: 1, start: 10 },
        R: { name: 'הרדיוס', unit: 'מטר', min: 5, max: 30, step: 5, start: 20 },
      },
      result: { name: 'הנורמל על אדם של 60 ק״ג', unit: 'ניוטון', value: (n) => 60 * (G + (n.v * n.v) / n.R) },
      math: (n) => `N = 60 · (${G} + ${n.v}² / ${n.R}) = ${f(60 * (G + (n.v * n.v) / n.R))} N`,
    }),
  },
  templates: [
    template<Dip>({
      id: 'circle-5-dip',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, DIPS) }),
      text: (n) => `${dipIntro(n)} מהו הכוח שהמסילה מפעילה על הקרון?`,
      unit: 'ניוטון',
      answer: dipNormal,
      hint: () => 'בתחתית הנורמל פונה אל המרכז, והמשקל ממנו.',
      solution: (n) => [{ text: 'N פחות המשקל שווה למסה כפול aᵣ.', math: `N = ${n.m} · (${G} + ${n.v}² / ${n.R}) = ${f(dipNormal(n))} N` }],
      mistakes: (n) => [{ value: n.m * G, explain: 'זה הנורמל במנוחה. כאן צריך גם להאיץ את הקרון אל המרכז.' }],
      scene: dipScene,
    }),
    template<Crest>({
      id: 'circle-5-crest',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, CRESTS) }),
      text: (n) => `${crestIntro(n)} מהו הכוח שהמסילה מפעילה על הקרון?`,
      unit: 'ניוטון',
      answer: crestNormal,
      hint: () => 'בראש הגבעה המרכז נמצא למטה.',
      solution: (n) => [{ text: 'המשקל פחות N שווה למסה כפול aᵣ.', math: `N = ${n.m} · (${G} − ${n.v}² / ${n.R}) = ${f(crestNormal(n))} N` }],
      mistakes: (n) => [{ value: n.m * (G + (n.v * n.v) / n.R), explain: 'כך בתחתית. בראש הגבעה הנורמל קטן מהמשקל.' }],
      scene: crestScene,
    }),
    template<Bucket>({
      id: 'circle-5-bucket',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, BUCKETS) }),
      text: (n) => `${bucketIntro(n)} מהירות הדלי בנקודה העליונה ${qty(n.v, 'm/s')}. מהי המתיחות בחבל באותה נקודה?`,
      unit: 'ניוטון',
      answer: topTension,
      hint: () => 'בנקודה העליונה גם המתיחות וגם המשקל פונים למטה, אל המרכז.',
      solution: (n) => [{ text: 'T ועוד המשקל שווים למסה כפול aᵣ.', math: `T = (${n.m} · ${n.v}²) / ${n.R} − ${n.m} · ${G} = ${f(topTension(n))} N` }],
      mistakes: (n) => [{ value: (n.m * n.v * n.v) / n.R + n.m * G, explain: 'כך בתחתית. בראש המשקל עוזר למתיחות.' }],
      scene: bucketScene,
    }),
    template<Loop>({
      id: 'circle-5-loop',
      difficulty: 'challenge',
      numbers: (rng) => ({ ...pick(rng, LOOPS) }),
      text: (n) => `${loopIntro(n)} בכמה גדול הכוח שהמסילה מפעילה בתחתית מהכוח שהיא מפעילה בראש?`,
      unit: 'ניוטון',
      answer: loopGap,
      hint: () => 'כתבו את החוק השני בכל נקודה בנפרד.',
      solution: (n) => [
        { text: 'בתחתית.', math: `N₁ = ${n.m} · (${n.u}² / ${n.R} + ${G}) = ${f(loopBottom(n))} N` },
        { text: 'בראש.', math: `N₂ = ${n.m} · (${n.w}² / ${n.R} − ${G}) = ${f(loopTop(n))} N` },
        { text: 'ההפרש.', math: `ΔN = ${f(loopBottom(n))} − ${f(loopTop(n))} = ${f(loopGap(n))} N` },
      ],
      mistakes: (n) => [{ value: (n.m * (n.u * n.u - n.w * n.w)) / n.R, explain: 'המשקל פועל פעם נגד הנורמל ופעם איתו.' }],
      scene: loopScene,
    }),
  ],
}
