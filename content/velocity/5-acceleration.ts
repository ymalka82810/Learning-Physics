import { along, collapsingTree } from '../decor'
import { moveScene } from '../../src/engine/scenes'
import { distanceWithAcceleration } from '../../src/physics/kinematics'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Speeding = { v0: number; a: number; t: number }
type TwoStage = { a1: number; t1: number; a2: number; t2: number }

const final = (n: Speeding) => n.v0 + n.a * n.t
const scene = (n: Speeding, decor?: Parameters<typeof moveScene>[0]['decor'], label = 'מכונית מאיצה, וחץ המהירות שלה גדל') =>
  moveScene({
    decor,
    who: 'car',
    label,
    duration: n.t,
    meters: distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: n.t }),
    position: (t) => distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: t }),
  })

export const acceleration: Subtopic = {
  id: 'velocity-5',
  title: 'תאוצה',
  lesson: {
    idea: [
      'כשהרמזור מתחלף לירוק, המכונית לא קופצת מיד למהירות מלאה. המהירות גדלה בהדרגה.',
      'תאוצה אומרת בכמה המהירות משתנה בכל שנייה. תאוצה של 3 פירושה שבכל שנייה נוספים 3 מטר לשנייה.',
    ],
    formulas: [
      { math: 'a = (v − v₀) / t', text: 'תאוצה היא שינוי המהירות חלקי הזמן' },
      { math: 'v = v₀ + a · t', text: 'המהירות אחרי זמן t' },
    ],
    symbols: [
      { sign: 'a', meaning: 'תאוצה', unit: 'מטר לשנייה בריבוע (m/s²)' },
      { sign: 'v₀', meaning: 'המהירות בהתחלה', unit: 'מטר לשנייה' },
      { sign: 'v', meaning: 'המהירות בסוף', unit: 'מטר לשנייה' },
      { sign: 't', meaning: 'הזמן', unit: 'שניות' },
    ],
    changes: [
      { change: 'מגיעים לאותה מהירות בפי 2 יותר זמן', result: 'התאוצה קטנה פי 2, והנסיעה מרגישה רכה יותר.' },
      { change: 'התאוצה גדלה', result: 'בכל שנייה נוספת יותר מהירות, ומגיעים מהר יותר למהירות הרצויה.' },
      { change: 'בולמים', result: 'התאוצה נגד כיוון הנסיעה, ולכן המהירות קטנה בכל שנייה.' },
    ],
    explore: explorer({
      inputs: {
        v0: { name: 'המהירות בהתחלה', unit: 'מטר לשנייה', min: 0, max: 20, step: 1, start: 0 },
        a: { name: 'התאוצה', unit: 'מטר לשנייה בריבוע', min: 0, max: 8, step: 0.5, start: 2 },
        t: { name: 'הזמן', unit: 'שניות', min: 1, max: 12, step: 1, start: 5 },
      },
      result: { name: 'המהירות בסוף', unit: 'מטר לשנייה', value: (n) => n.v0 + n.a * n.t },
      math: (n) => `v = ${n.v0} + ${n.a} · ${n.t} = ${f(n.v0 + n.a * n.t)} m/s`,
    }),
  },
  templates: [
    template<Speeding>({
      id: 'velocity-5-from-rest',
      difficulty: 'easy',
      // עד 16 מטר לשנייה, כי בשלב במפה מגיעים גם למהירות כפולה
      numbers: (rng) => {
        const a = int(rng, 1, 5)
        return { v0: 0, a, t: int(rng, 3, Math.min(8, Math.floor(16 / a))) }
      },
      text: (n) =>
        `הרמזור התחלף לירוק. מכונית יצאה ממנוחה והגיעה למהירות ${final(n)} מטר לשנייה תוך ${n.t} שניות. מה התאוצה שלה?`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => final(n) / n.t,
      hint: () => 'בכמה גדלה המהירות בכל שנייה?',
      solution: (n) => [{ text: 'מחלקים את שינוי המהירות בזמן.', math: `a = ${final(n)} / ${n.t} = ${n.a} m/s²` }],
      mistakes: (n) => [{ value: final(n) * n.t, explain: 'כפלת במקום לחלק. תאוצה היא השינוי במהירות בשנייה אחת.' }],
      scene: (n) => scene(n, along(['light', 0, 10]), 'מכונית יוצאת מרמזור ירוק ומאיצה'),
    }),
    template<Speeding>({
      id: 'velocity-5-overtake',
      difficulty: 'medium',
      numbers: (rng) => {
        const a = int(rng, 1, 4)
        return { v0: int(rng, 10, 20), a, t: int(rng, 3, Math.min(8, Math.floor(12 / a))) }
      },
      text: (n) =>
        `כדי לעקוף, נהגת האיצה מ־${n.v0} ל־${final(n)} מטר לשנייה במשך ${n.t} שניות. מה התאוצה של המכונית?`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => (final(n) - n.v0) / n.t,
      hint: () => 'המכונית כבר נסעה. בכמה המהירות השתנתה?',
      solution: (n) => [
        { text: 'מוצאים את שינוי המהירות.', math: `Δv = ${final(n)} − ${n.v0} = ${final(n) - n.v0} m/s` },
        { text: 'מחלקים בזמן.', math: `a = ${final(n) - n.v0} / ${n.t} = ${n.a} m/s²` },
      ],
      mistakes: (n) => [
        { value: final(n) / n.t, explain: 'חילקת את המהירות הסופית. צריך לחלק רק את השינוי במהירות.' },
        { value: (final(n) + n.v0) / n.t, explain: 'חיברת את המהירויות. שינוי הוא הסוף פחות ההתחלה.' },
      ],
      scene: (n) => scene(n, collapsingTree(distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: n.t }) * 0.55, n.t), 'מכונית מאיצה ועוברת לפני שעץ קורס על הכביש'),
    }),
    template<TwoStage>({
      id: 'velocity-5-two-stages',
      difficulty: 'hard',
      numbers: (rng) => ({ a1: int(rng, 2, 3), t1: int(rng, 4, 6), a2: int(rng, 1, 2), t2: int(rng, 1, 3) }),
      text: (n) =>
        `רכבת קלה יוצאת מהתחנה ממנוחה ומאיצה ${n.t1} שניות בתאוצה של ${n.a1} מטר לשנייה בריבוע. לפני הסיבוב היא בולמת ${seconds(n.t2)}, והמהירות יורדת ב־${n.a2} מטר לשנייה בכל שנייה. מה המהירות שלה בכניסה לסיבוב?`,
      unit: 'מטר לשנייה',
      answer: (n) => n.a1 * n.t1 - n.a2 * n.t2,
      hint: () => 'מחלקים לשני שלבים. המהירות בסוף השלב הראשון היא ההתחלה של השני.',
      solution: (n) => [
        { text: 'המהירות בסוף ההאצה.', math: `v₁ = ${n.a1} · ${n.t1} = ${n.a1 * n.t1} m/s` },
        { text: 'כמה מהירות ירדה בבלימה.', math: `${n.a2} · ${n.t2} = ${n.a2 * n.t2} m/s` },
        { text: 'מחסרים.', math: `v = ${n.a1 * n.t1} − ${n.a2 * n.t2} = ${n.a1 * n.t1 - n.a2 * n.t2} m/s` },
      ],
      mistakes: (n) => [
        { value: n.a1 * n.t1 + n.a2 * n.t2, explain: 'בבלימה המהירות קטנה, ולכן מחסרים.' },
        { value: n.a1 * n.t1, explain: 'זו המהירות לפני הבלימה. נשאר עוד שלב אחד.' },
      ],
      scene: (n) => {
        const top = n.a1 * n.t1
        const first = (n.a1 * n.t1 ** 2) / 2
        const braking = (t: number) => first + top * t - (n.a2 * t ** 2) / 2
        return moveScene({
          who: 'train',
          decor: along(['station', 0, 20], ['bend', braking(n.t2), 22]),
          label: 'רכבת קלה מאיצה מהתחנה ואז בולמת',
          duration: n.t1 + n.t2,
          meters: braking(n.t2),
          position: (t) => (t <= n.t1 ? (n.a1 * t ** 2) / 2 : braking(t - n.t1)),
          reveal: 0.7,
        })
      },
    }),
  ],
}
