import { along } from '../decor'
import { moveScene } from '../../src/engine/scenes'
import { averageSpeed } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Constant = { speed: number; time: number }
type Parts = { v1: number; t1: number; v2: number; t2: number }
type Halves = { v1: number; v2: number; half: number }

const partsAverage = (n: Parts) =>
  averageSpeed([
    { distance: n.v1 * n.t1, time: n.t1 },
    { distance: n.v2 * n.t2, time: n.t2 },
  ])
const halvesAverage = (n: Halves) =>
  averageSpeed([
    { distance: n.half, time: n.half / n.v1 },
    { distance: n.half, time: n.half / n.v2 },
  ])

export const average: Subtopic = {
  id: 'velocity-2',
  title: 'מהירות קבועה וממוצעת',
  lesson: {
    idea: [
      'מהירות אומרת כמה מתקדמים בכל שנייה. מכונית במהירות 20 מטר לשנייה מתקדמת 20 מטר בכל שנייה שעוברת.',
      'בנסיעה אמיתית מאיטים ומאיצים. מהירות ממוצעת היא המהירות הקבועה שהייתה מביאה אתכם באותו זמן בדיוק.',
    ],
    formulas: [
      { math: 'v = Δx / t', text: 'מהירות היא הדרך חלקי הזמן' },
      { math: 'v̄ = (Δx₁ + Δx₂) / (t₁ + t₂)', text: 'מהירות ממוצעת: כל הדרך חלקי כל הזמן' },
    ],
    symbols: [
      { sign: 'v', meaning: 'מהירות', unit: 'מטר לשנייה (m/s)' },
      { sign: 'v̄', meaning: 'מהירות ממוצעת', unit: 'מטר לשנייה' },
      { sign: 'Δx', meaning: 'ההעתק. כשנוסעים רק קדימה הוא שווה לדרך', unit: 'מטרים' },
      { sign: 't', meaning: 'הזמן', unit: 'שניות' },
    ],
    changes: [
      { change: 'אותה דרך בפי 2 יותר זמן', result: 'המהירות קטנה פי 2.' },
      { change: 'פי 2 יותר דרך באותו זמן', result: 'המהירות גדלה פי 2.' },
      {
        change: 'חצי מהדרך לאט וחצי מהר',
        result: 'הממוצע קרוב יותר למהירות האיטית, כי בחלק האיטי מבלים יותר זמן.',
      },
    ],
    explore: explorer({
      inputs: {
        s: { name: 'הדרך', unit: 'מטר', min: 100, max: 1000, step: 100, start: 200 },
        t: { name: 'הזמן', unit: 'שניות', min: 5, max: 50, step: 5, start: 20 },
      },
      result: { name: 'המהירות', unit: 'מטר לשנייה', value: (n) => n.s / n.t },
      math: (n) => `v = ${n.s} / ${n.t} = ${f(n.s / n.t)} m/s`,
    }),
  },
  templates: [
    template<Constant>({
      id: 'velocity-2-constant',
      difficulty: 'easy',
      numbers: (rng) => ({ speed: int(rng, 8, 30), time: int(rng, 5, 20, 5) }),
      text: (n) => `מכונית נוסעת במהירות קבועה ועוברת ${n.speed * n.time} מטר ב־${n.time} שניות. מה המהירות שלה?`,
      unit: 'מטר לשנייה',
      answer: (n) => averageSpeed([{ distance: n.speed * n.time, time: n.time }]),
      hint: () => 'מהירות היא כמה מטרים עוברים בשנייה אחת. במה צריך לחלק את הדרך?',
      solution: (n) => [
        { text: 'מחלקים את הדרך בזמן.', math: `v = ${n.speed * n.time} / ${n.time} = ${n.speed} m/s` },
      ],
      mistakes: (n) => [
        { value: n.speed * n.time * n.time, explain: 'כפלת במקום לחלק. מהירות היא כמה עוברים בשנייה אחת.' },
        { value: 1 / n.speed, explain: 'חילקת הפוך. הדרך למעלה והזמן למטה.' },
      ],
      scene: (n) =>
        moveScene({
          who: 'car',
          label: 'מכונית נוסעת במהירות קבועה',
          duration: n.time,
          meters: n.speed * n.time,
          position: (t) => n.speed * t,
        }),
    }),
    template<Parts>({
      id: 'velocity-2-two-parts',
      difficulty: 'medium',
      numbers: (rng) => {
        const t1 = int(rng, 20, 80, 10)
        const v2 = int(rng, 8, 14)
        return { t1, t2: 100 - t1, v2, v1: v2 + int(rng, 5, 10, 5) }
      },
      text: (n) =>
        `אוטובוס נסע ${n.t1} שניות במהירות ${n.v1} מטר לשנייה בכביש פתוח, ואז נכנס לעיר ונסע עוד ${n.t2} שניות במהירות ${n.v2} מטר לשנייה. מה המהירות הממוצעת בכל הנסיעה?`,
      unit: 'מטר לשנייה',
      answer: partsAverage,
      hint: () => 'קודם מוצאים את כל הדרך, ואז מחלקים בכל הזמן.',
      solution: (n) => {
        const [s1, s2] = [n.v1 * n.t1, n.v2 * n.t2]
        return [
          { text: 'הדרך בכביש הפתוח.', math: `Δx₁ = ${n.v1} · ${n.t1} = ${s1} m` },
          { text: 'הדרך בעיר.', math: `Δx₂ = ${n.v2} · ${n.t2} = ${s2} m` },
          { text: 'כל הדרך חלקי כל הזמן.', math: `v̄ = (${s1} + ${s2}) / (${n.t1} + ${n.t2}) = ${f(partsAverage(n))} m/s` },
        ]
      },
      mistakes: (n) => [
        { value: (n.v1 + n.v2) / 2, explain: 'זה הממוצע של שתי המהירויות. הוא נכון רק כשנוסעים בכל מהירות אותו זמן.' },
      ],
      scene: (n) =>
        moveScene({
          who: 'bus',
          decor: along(['building', n.v1 * n.t1], ['house', n.v1 * n.t1 + (n.v2 * n.t2) / 2]),
          label: 'אוטובוס נוסע מהר בכביש ולאט בעיר',
          duration: n.t1 + n.t2,
          meters: n.v1 * n.t1 + n.v2 * n.t2,
          position: (t) => n.v1 * Math.min(t, n.t1) + n.v2 * Math.max(0, t - n.t1),
          speed: (t) => (t < n.t1 ? n.v1 : n.v2),
        }),
    }),
    template<Halves>({
      id: 'velocity-2-halves',
      difficulty: 'hard',
      numbers: (rng) => {
        const [a, b] = pick(rng, [[60, 30], [60, 20], [60, 40], [90, 45], [90, 30]] as const)
        return { v1: a, v2: b, half: a * (a / b > 2 ? 1 : int(rng, 1, 2)) }
      },
      text: (n) =>
        `משאית נסעה ${n.half} ק״מ במהירות ${n.v1} קמ״ש, ואז פקק: את ${n.half} הק״מ הבאים היא עברה במהירות ${n.v2} קמ״ש. מה המהירות הממוצעת בכל הדרך?`,
      unit: 'קמ״ש',
      answer: halvesAverage,
      hint: () => 'כמה שעות לקח כל חלק? בחלק האיטי עבר הרבה יותר זמן.',
      solution: (n) => [
        { text: 'הזמן בחלק המהיר.', math: `t₁ = ${n.half} / ${n.v1} = ${f(n.half / n.v1)} h` },
        { text: 'הזמן בחלק האיטי.', math: `t₂ = ${n.half} / ${n.v2} = ${f(n.half / n.v2)} h` },
        {
          text: 'כל הדרך חלקי כל הזמן.',
          math: `v̄ = ${n.half * 2} / (${f(n.half / n.v1)} + ${f(n.half / n.v2)}) = ${f(halvesAverage(n))} km/h`,
        },
      ],
      mistakes: (n) => [
        {
          value: (n.v1 + n.v2) / 2,
          explain: 'זה הממוצע הרגיל. בחלק האיטי המשאית בילתה יותר זמן, ולכן הממוצע האמיתי נמוך יותר.',
        },
      ],
      scene: (n) => {
        const slowFrom = n.half / n.v1
        return moveScene({
          who: 'truck',
          label: 'משאית נוסעת חצי דרך מהר וחצי דרך בפקק',
          decor: along(['car', 1.3 * n.half, 0, 0.6], ['bus', 1.55 * n.half, 0, 0.6], ['car', 1.8 * n.half, 0, 0.6]),
          duration: slowFrom + n.half / n.v2,
          meters: 2 * n.half,
          position: (t) => (t <= slowFrom ? n.v1 * t : n.half + n.v2 * (t - slowFrom)),
          speed: (t) => (t < slowFrom ? n.v1 : n.v2),
          units: { distance: 'km', speed: 'km/h', time: 'שעות' },
        })
      },
    }),
  ],
}
