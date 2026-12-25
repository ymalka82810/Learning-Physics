import { flightScene, type Around } from '../../src/engine/scenes'
import { INK, label } from '../../src/engine/scene'
import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { pick, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { ANGLES, qty, trig, type Angle } from '../quantity'

export type Kick = Angle & { v0: number }
export type Wall = Kick & { t: number }

const near = (x: number) => Math.round(x * 100) / 100
export const across = (n: Kick) => near(n.v0 * n.cos)
export const upward = (n: Kick) => near(n.v0 * n.sin)
export const topTime = (n: Kick) => upward(n) / G
export const flightTime = (n: Kick) => 2 * topTime(n)
export const peakHeight = (n: Kick) => upward(n) ** 2 / (2 * G)
export const obliqueRange = (n: Kick) => across(n) * flightTime(n)
export const wallDistance = (n: Wall) => near(across(n) * n.t)
export const wallHeight = (n: Wall) => upward(n) * n.t - (G * n.t ** 2) / 2

/** מהירויות וזוויות שהרכיבים שלהן יוצאים מספרים שלמים וזוגיים למעלה */
const KICKS: Kick[] = ([[10, 0], [10, 1], [20, 0], [20, 1], [30, 0], [30, 1], [15, 1], [25, 1], [40, 0], [40, 1]] as const).map(([v0, at]) => ({ v0, ...ANGLES[at]! }))
const WALLS: Wall[] = KICKS.flatMap((k) => [1, 2, 3].filter((t) => t < (k.v0 * k.sin) / 5 - 0.1).map((t) => ({ ...k, t })))
const kick = (rng: Rng) => pick(rng, KICKS)

const air = () => `התנגדות האוויר זניחה. (g = ${G})`
export const kickIntro = (n: Kick) =>
  `בועטים בכדור מהקרקע במהירות התחלתית של ${qty(n.v0, 'm/s')}, בזווית של ${n.angle}° מעל האופק. ${trig(n)}. ${air()}`

export const obliqueScene = (n: Kick, wall?: number) =>
  flightScene({
    label: wall === undefined ? 'כדור נבעט מהקרקע בזווית ונופל בפרבולה' : 'כדור נבעט מהקרקע בזווית ועובר מעל קיר',
    look: 'ball',
    up: upward(n),
    across: across(n),
    duration: flightTime(n),
    decor: (c: CanvasRenderingContext2D, { edge, land, ground }: Around & { edge: number; land: number }) => {
      label(c, `${f(n.v0)} m/s`, edge + 8, ground - 62, INK, 'left')
      label(c, `${f(n.angle)}°`, edge + 8, ground + 14, INK, 'left')
      if (wall === undefined) return
      const x = edge + ((land - edge) * wall) / obliqueRange(n)
      c.fillStyle = '#b4533a'
      c.fillRect(x - 4, ground - 30, 8, 30)
      label(c, `${f(wall)} m`, x, ground + 22)
    },
  })

export const obliqueThrow: Subtopic = {
  id: 'fall-4',
  title: 'זריקה משופעת',
  lesson: {
    idea: [
      'בועטים בכדור קדימה ולמעלה. הוא עולה, מגיע לשיא ויורד, והמסלול שלו הוא פרבולה.',
      'מפרקים את המהירות ההתחלתית לשני רכיבים. אופקית המהירות קבועה. אנכית זו בדיוק זריקה ישר למעלה.',
      'מה שמחבר בין שתי התנועות הוא הזמן. בשיא הרכיב האנכי אפס, אבל הרכיב האופקי לא השתנה.',
    ],
    formulas: [
      { math: 'vₓ = v₀ · cosθ', text: 'הרכיב האופקי. הוא לא משתנה לאורך הדרך' },
      { math: 'vᵧ = v₀ · sinθ − g · t', text: 'הרכיב האנכי, שקטן בכל שנייה ב־g' },
      { math: 'h = (v₀ · sinθ)² / (2 · g)', text: 'גובה השיא' },
      { math: 'Δx = vₓ · t₂', text: 'המרחק עד שחוזרים לגובה הזריקה, בזמן הטיסה t₂' },
    ],
    symbols: [
      { sign: 'v₀', meaning: 'מהירות הזריקה', unit: 'מטר לשנייה' },
      { sign: 'θ', meaning: 'זווית הזריקה מעל האופק', unit: 'מעלות' },
      { sign: 'h', meaning: 'גובה השיא', unit: 'מטר' },
      { sign: 't₂', meaning: 'זמן הטיסה, כפול מהזמן עד השיא', unit: 'שניות' },
      { sign: 'Δx', meaning: 'המרחק האופקי', unit: 'מטר' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'זורקים פי 2 יותר מהר באותה זווית', result: 'הגובה והמרחק גדלים פי 4, וזמן הטיסה פי 2.' },
      { change: 'מגדילים את הזווית', result: 'השיא גבוה יותר והזמן באוויר ארוך יותר. המרחק הגדול ביותר מתקבל ב־45 מעלות.' },
      { change: 'זוויות שמשלימות ל־90 מעלות', result: 'שתיהן נוחתות באותו מרחק, אחת גבוה ואחת נמוך.' },
    ],
    explore: explorer({
      inputs: {
        v0: { name: 'מהירות הזריקה', unit: 'מטר לשנייה', min: 0, max: 40, step: 1, start: 20 },
        a: { name: 'זווית הזריקה', unit: 'מעלות', min: 0, max: 90, step: 5, start: 45 },
      },
      result: { name: 'המרחק עד הנחיתה', unit: 'מטר', value: (n) => Math.abs((n.v0 ** 2 * Math.sin((2 * n.a * Math.PI) / 180)) / G) },
      math: (n) => `Δx = (${n.v0}² · sin(2 · ${n.a}°)) / ${G} = ${f(Math.abs((n.v0 ** 2 * Math.sin((2 * n.a * Math.PI) / 180)) / G))} m`,
    }),
  },
  templates: [
    template<Kick>({
      id: 'fall-4-components',
      difficulty: 'easy',
      numbers: kick,
      text: (n) => `${kickIntro(n)} מה גודל הרכיב האנכי של המהירות ההתחלתית?`,
      unit: 'מטר לשנייה',
      answer: upward,
      hint: () => 'הרכיב האנכי נמצא מול הזווית.',
      solution: (n) => [{ text: 'הרכיב שמול הזווית הוא לפי הסינוס.', math: `vᵧ = ${n.v0} · ${n.sin} = ${f(upward(n))} m/s` }],
      mistakes: (n) => [
        { value: across(n), explain: 'זה הרכיב האופקי. האנכי הוא לפי הסינוס.' },
        { value: n.v0, explain: 'זו כל המהירות. רק חלק ממנה מכוון למעלה.' },
      ],
      scene: (n) => obliqueScene(n),
    }),
    template<Kick>({
      id: 'fall-4-peak',
      difficulty: 'medium',
      numbers: kick,
      text: (n) => `${kickIntro(n)} מה גובה השיא של הכדור?`,
      unit: 'מטר',
      answer: peakHeight,
      hint: () => 'רק הרכיב האנכי קובע את הגובה. בשיא הוא אפס.',
      solution: (n) => [
        { text: 'הרכיב האנכי.', math: `vᵧ = ${n.v0} · ${n.sin} = ${f(upward(n))} m/s` },
        { text: 'כמו בזריקה ישר למעלה.', math: `h = ${f(upward(n))}² / (2 · ${G}) = ${f(peakHeight(n))} m` },
      ],
      mistakes: (n) => [
        { value: n.v0 ** 2 / (2 * G), explain: 'זה הגובה בזריקה ישר למעלה. כאן רק הרכיב האנכי מרים את הכדור.' },
        { value: upward(n) ** 2 / G, explain: 'שכחת את ה־2 במכנה.' },
        { value: topTime(n), explain: 'זה הזמן עד השיא, ולא הגובה.' },
      ],
      scene: (n) => obliqueScene(n),
    }),
    template<Kick>({
      id: 'fall-4-range',
      difficulty: 'hard',
      numbers: kick,
      text: (n) => `${kickIntro(n)} באיזה מרחק אופקי מנקודת הבעיטה הכדור פוגע בקרקע?`,
      unit: 'מטר',
      answer: obliqueRange,
      hint: () => 'כמה זמן הכדור באוויר? בזמן הזה המהירות האופקית קבועה.',
      solution: (n) => [
        { text: 'זמן הטיסה הוא פעמיים הזמן עד השיא.', math: `t₂ = (2 · ${f(upward(n))}) / ${G} = ${f(flightTime(n))} s` },
        { text: 'קדימה המהירות קבועה.', math: `Δx = ${f(across(n))} · ${f(flightTime(n))} = ${f(obliqueRange(n))} m` },
      ],
      mistakes: (n) => [
        { value: across(n) * topTime(n), explain: 'זה המרחק עד השיא בלבד. הכדור צריך עוד לרדת.' },
        { value: n.v0 * flightTime(n), explain: 'קדימה מתקדמים רק לפי הרכיב האופקי.' },
      ],
      scene: (n) => obliqueScene(n),
    }),
    template<Wall>({
      id: 'fall-4-wall',
      difficulty: 'challenge',
      numbers: (rng) => pick(rng, WALLS),
      text: (n) => `${kickIntro(n)} קיר נמוך עומד במרחק אופקי של ${qty(wallDistance(n), 'm')} מנקודת הבעיטה. באיזה גובה נמצא הכדור כשהוא עובר מעליו?`,
      unit: 'מטר',
      answer: wallHeight,
      hint: () => 'מהמרחק האופקי מוצאים את הזמן, ומהזמן את הגובה.',
      solution: (n) => [
        { text: 'הזמן עד הקיר, מתוך התנועה האופקית.', math: `t = ${f(wallDistance(n))} / ${f(across(n))} = ${n.t} s` },
        { text: 'הגובה ברגע הזה, מתוך התנועה האנכית.', math: `h = ${f(upward(n))} · ${n.t} − (${G} · ${n.t}²) / 2 = ${f(wallHeight(n))} m` },
      ],
      mistakes: (n) => [
        { value: upward(n) * n.t, explain: 'שכחת את הכובד, שמוריד את הכדור בזמן הזה.' },
        { value: peakHeight(n), explain: 'זה גובה השיא. מעל הקיר הכדור לא בהכרח בשיא.' },
      ],
      scene: (n) => obliqueScene(n, wallDistance(n)),
    }),
  ],
}
