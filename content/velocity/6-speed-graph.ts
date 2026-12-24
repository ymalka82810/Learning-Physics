import { onRoad } from '../decor'
import { graphScene } from '../../src/engine/scenes'
import { areaUnder } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Flat = { v: number; t: number }
type Rise = { v: number; t1: number; t2: number }
type Full = Rise & { t3: number }

const risePoints = (n: Rise): [number, number][] => [[0, 0], [n.t1, n.v], [n.t1 + n.t2, n.v]]
const fullPoints = (n: Full): [number, number][] => [...risePoints(n), [n.t1 + n.t2 + n.t3, 0]]
const scene = (points: [number, number][], label: string, more: Pick<Parameters<typeof graphScene>[0], 'rider' | 'decor'>) =>
  graphScene({ label, value: 'v [m/s]', area: true, points, ...more })

export const speedGraph: Subtopic = {
  id: 'velocity-6',
  title: 'גרף מהירות־זמן',
  lesson: {
    idea: [
      'הגרף הזה מראה מה כתוב במד המהירות בכל רגע, ולא איפה אתם.',
      'הטריק: השטח שמתחת לקו הוא הדרך שעברתם. במהירות קבועה זה מלבן, ובהאצה ממנוחה זה משולש.',
    ],
    formulas: [
      { math: 'Δx = v · t', text: 'שטח מלבן: נסיעה במהירות קבועה' },
      { math: 'Δx = (v · t) / 2', text: 'שטח משולש: האצה ממנוחה, או בלימה עד עצירה' },
    ],
    symbols: [
      { sign: 'Δx', meaning: 'ההעתק, שהוא השטח מתחת לגרף', unit: 'מטרים' },
      { sign: 'v', meaning: 'המהירות, שהיא הגובה בגרף', unit: 'מטר לשנייה' },
      { sign: 't', meaning: 'הזמן, שהוא הרוחב בגרף', unit: 'שניות' },
    ],
    changes: [
      { change: 'הקו גבוה יותר', result: 'נוסעים מהר יותר, השטח גדל, ועוברים יותר דרך.' },
      { change: 'ההאצה נמשכת פי 2 יותר זמן', result: 'המשולש רחב פי 2, ולכן גם הדרך בהאצה גדולה פי 2.' },
      { change: 'הקו תלול יותר', result: 'התאוצה גדולה יותר. בגרף הזה השיפוע הוא התאוצה.' },
    ],
    explore: explorer({
      inputs: {
        v: { name: 'המהירות שמגיעים אליה', unit: 'מטר לשנייה', min: 2, max: 30, step: 2, start: 10 },
        t1: { name: 'זמן ההאצה', unit: 'שניות', min: 0, max: 10, step: 1, start: 4 },
        t2: { name: 'זמן במהירות קבועה', unit: 'שניות', min: 0, max: 20, step: 1, start: 6 },
      },
      result: { name: 'הדרך', unit: 'מטר', value: (n) => areaUnder(risePoints(n)) },
      math: (n) => `Δx = (${n.v} · ${n.t1}) / 2 + ${n.v} · ${n.t2} = ${f(areaUnder(risePoints(n)))} m`,
    }),
  },
  templates: [
    template<Flat>({
      id: 'velocity-6-rectangle',
      difficulty: 'easy',
      numbers: (rng) => ({ v: int(rng, 5, 15), t: int(rng, 4, 20, 2) }),
      text: (n) =>
        `בגרף רואים משאית שנוסעת במהירות קבועה של ${n.v} מטר לשנייה במשך ${n.t} שניות. איזו דרך היא עברה?`,
      unit: 'מטר',
      answer: (n) => areaUnder([[0, n.v], [n.t, n.v]]),
      hint: () => 'השטח הצבוע הוא מלבן. מה הגובה שלו ומה הרוחב?',
      solution: (n) => [{ text: 'הדרך היא שטח המלבן: גובה כפול רוחב.', math: `Δx = ${n.v} · ${n.t} = ${n.v * n.t} m` }],
      mistakes: (n) => [
        { value: n.v / n.t, explain: 'חילקת במקום לכפול. הדרך היא השטח מתחת לגרף.' },
        { value: (n.v * n.t) / 2, explain: 'חצי שטח מתאים למשולש. כאן המהירות קבועה, והצורה היא מלבן.' },
      ],
      scene: (n) => scene([[0, n.v], [n.t, n.v]], 'משאית, והגרף של המהירות שלה', { rider: 'truck' }),
    }),
    template<Rise>({
      id: 'velocity-6-rise',
      difficulty: 'medium',
      numbers: (rng) => {
        const t1 = int(rng, 3, 8)
        return { v: int(rng, 6, Math.min(20, 4 * t1), 2), t1, t2: int(rng, 3, 10) }
      },
      text: (n) =>
        `אופנוע יוצא ממנוחה ומגיע ל־${n.v} מטר לשנייה תוך ${n.t1} שניות. אחר כך הוא ממשיך במהירות הזאת עוד ${n.t2} שניות. איזו דרך הוא עבר בסך הכול?`,
      unit: 'מטר',
      answer: (n) => areaUnder(risePoints(n)),
      hint: () => 'מחלקים את השטח לשתי צורות: משולש ומלבן.',
      solution: (n) => [
        { text: 'שטח המשולש, בזמן ההאצה.', math: `(${n.v} · ${n.t1}) / 2 = ${(n.v * n.t1) / 2} m` },
        { text: 'שטח המלבן, במהירות קבועה.', math: `${n.v} · ${n.t2} = ${n.v * n.t2} m` },
        { text: 'מחברים.', math: `Δx = ${(n.v * n.t1) / 2} + ${n.v * n.t2} = ${areaUnder(risePoints(n))} m` },
      ],
      mistakes: (n) => [
        { value: n.v * (n.t1 + n.t2), explain: 'חישבת כאילו הוא נסע מהר מהרגע הראשון. בזמן ההאצה השטח הוא משולש, חצי מלבן.' },
        { value: n.v * n.t2, explain: 'זו רק הדרך במהירות הקבועה. גם בזמן ההאצה הוא התקדם.' },
      ],
      scene: (n) => scene(risePoints(n), 'אופנוע בדרך לגשר, והגרף של המהירות שלו', { rider: 'motorcycle', decor: onRoad(['bridge', 1, 8]) }),
    }),
    template<Full>({
      id: 'velocity-6-station',
      difficulty: 'hard',
      numbers: (rng) => ({ v: int(rng, 10, 20, 2), t1: int(rng, 10, 20, 2), t2: int(rng, 10, 40, 5), t3: int(rng, 10, 20, 2) }),
      text: (n) =>
        `רכבת נוסעת בין שתי תחנות. היא מאיצה ממנוחה ל־${n.v} מטר לשנייה תוך ${n.t1} שניות, נוסעת כך ${n.t2} שניות, ובולמת עד עצירה תוך ${n.t3} שניות. מה המרחק בין התחנות?`,
      unit: 'מטר',
      answer: (n) => areaUnder(fullPoints(n)),
      hint: () => 'יש כאן שלוש צורות: משולש, מלבן ועוד משולש.',
      solution: (n) => {
        const [a, b, c] = [(n.v * n.t1) / 2, n.v * n.t2, (n.v * n.t3) / 2]
        return [
          { text: 'ההאצה: משולש.', math: `(${n.v} · ${n.t1}) / 2 = ${a} m` },
          { text: 'הנסיעה הקבועה: מלבן.', math: `${n.v} · ${n.t2} = ${b} m` },
          { text: 'הבלימה: עוד משולש.', math: `(${n.v} · ${n.t3}) / 2 = ${c} m` },
          { text: 'מחברים את שלושתם.', math: `Δx = ${a} + ${b} + ${c} = ${areaUnder(fullPoints(n))} m` },
        ]
      },
      mistakes: (n) => [
        { value: n.v * (n.t1 + n.t2 + n.t3), explain: 'חישבת מלבן אחד גדול. בהאצה ובבלימה המהירות קטנה יותר, והשטח הוא משולש.' },
        { value: areaUnder(risePoints(n)), explain: 'שכחת את הבלימה. גם תוך כדי עצירה הרכבת מתקדמת.' },
      ],
      scene: (n) => scene(fullPoints(n), 'רכבת בין שתי תחנות, והגרף של המהירות שלה', { rider: 'train', decor: onRoad(['station', 0, -24], ['station', 1, 6]) }),
    }),
  ],
}
