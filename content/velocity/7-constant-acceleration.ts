import { along } from '../decor'
import { moveScene } from '../../src/engine/scenes'
import { brakingDistance, distanceWithAcceleration, speedAfterDistance } from '../../src/physics/kinematics'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Start = { a: number; t: number }
type Brake = { v: number; a: number }
type React = Brake & { reaction: number }
type Ramp = { v0: number; a: number; v: number }

const reactDistance = (n: React) => n.v * n.reaction + brakingDistance(n.v, n.a)
const rampDistance = (n: Ramp) => (n.v ** 2 - n.v0 ** 2) / (2 * n.a)

/** נסיעה רגילה בזמן התגובה, ואז בלימה עד עצירה */
const brakeScene = ({ v, a, reaction = 0 }: Brake & { reaction?: number }, decor?: Parameters<typeof moveScene>[0]['decor']) =>
  moveScene({
    who: 'truck',
    label: 'משאית בולמת עד עצירה, וחץ המהירות שלה קטן',
    decor,
    duration: reaction + v / a,
    meters: v * reaction + brakingDistance(v, a),
    position: (t) => {
      const braking = Math.max(0, t - reaction)
      return v * Math.min(t, reaction) + distanceWithAcceleration({ speed: v, acceleration: -a, time: braking })
    },
    speed: (t) => v - a * Math.max(0, t - reaction),
    reveal: 0.35,
  })

/** בלימות של משאית: עד 90 קמ״ש, והדרך יוצאת מספר נוח */
const BRAKES = [2, 2.5, 4, 5].flatMap((a) => (a % 2.5 === 0 ? [10, 15, 20, 25] : [10, 20]).map((v) => ({ v, a })))
/** בלימה ברחוב, במהירות של עיר */
const CITY_BRAKES = [{ v: 10, a: 4 }, { v: 12, a: 4 }, { v: 10, a: 5 }, { v: 12, a: 5 }, { v: 15, a: 5 }]

export const constantAcceleration: Subtopic = {
  id: 'velocity-7',
  title: 'תנועה בתאוצה קבועה',
  lesson: {
    idea: [
      'משאית לא עוצרת במקום. מרגע שלוחצים על הבלם היא ממשיכה להתקדם, והשאלה החשובה היא כמה.',
      'כשהתאוצה קבועה אפשר לחשב מראש כמה דרך עוברים, גם בבלימה וגם בהאצה.',
    ],
    formulas: [
      { math: 'Δx = v₀ · t + (a · t²) / 2', text: 'הדרך, כשיודעים את הזמן' },
      { math: 'Δx = v² / (2 · a)', text: 'מרחק הבלימה עד עצירה' },
      { math: 'v² = v₀² + 2 · a · Δx', text: 'המהירות, כשיודעים את הדרך ולא את הזמן' },
    ],
    symbols: [
      { sign: 'Δx', meaning: 'ההעתק. כשנוסעים רק קדימה הוא שווה לדרך', unit: 'מטרים' },
      { sign: 'v₀', meaning: 'המהירות בהתחלה', unit: 'מטר לשנייה' },
      { sign: 'v', meaning: 'המהירות. בנוסחת הבלימה זו המהירות לפני הבלימה', unit: 'מטר לשנייה' },
      { sign: 'a', meaning: 'גודל התאוצה או עוצמת הבלימה', unit: 'מטר לשנייה בריבוע' },
      { sign: 't', meaning: 'הזמן', unit: 'שניות' },
    ],
    changes: [
      {
        change: 'נוסעים פי 2 יותר מהר',
        result: 'מרחק הבלימה גדל פי 4, ולא פי 2, כי המהירות בנוסחה בריבוע. לכן מהירות כל כך מסוכנת.',
      },
      { change: 'בולמים חזק פי 2', result: 'מרחק הבלימה קטן פי 2.' },
      { change: 'הכביש רטוב', result: 'הבלימה חלשה יותר, ולכן מרחק העצירה גדל.' },
    ],
    explore: explorer({
      inputs: {
        v: { name: 'המהירות לפני הבלימה', unit: 'מטר לשנייה', min: 5, max: 40, step: 5, start: 10 },
        a: { name: 'עוצמת הבלימה', unit: 'מטר לשנייה בריבוע', min: 1, max: 10, step: 1, start: 5 },
      },
      result: { name: 'מרחק הבלימה', unit: 'מטר', value: (n) => brakingDistance(n.v, n.a) },
      math: (n) => `Δx = ${n.v}² / (2 · ${n.a}) = ${f(brakingDistance(n.v, n.a))} m`,
    }),
  },
  templates: [
    template<Start>({
      id: 'velocity-7-start',
      difficulty: 'easy',
      numbers: (rng) => {
        const a = int(rng, 1, 5)
        return { a, t: int(rng, 2, Math.min(10, Math.floor(16 / a)), 2) }
      },
      text: (n) =>
        `מכונית יוצאת ממנוחה בתאוצה קבועה של ${n.a} מטר לשנייה בריבוע. איזו דרך היא תעבור ב־${n.t} השניות הראשונות?`,
      unit: 'מטר',
      answer: (n) => distanceWithAcceleration({ acceleration: n.a, time: n.t }),
      hint: () => 'היא התחילה ממנוחה, ולכן נשאר רק החלק עם התאוצה. אל תשכחו את הריבוע ואת החצי.',
      solution: (n) => [
        { text: 'המהירות בהתחלה היא אפס, ולכן הנוסחה מתקצרת.', math: `Δx = (a · t²) / 2` },
        { text: 'מציבים.', math: `Δx = (${n.a} · ${n.t}²) / 2 = ${(n.a * n.t ** 2) / 2} m` },
      ],
      mistakes: (n) => [
        { value: n.a * n.t ** 2, explain: 'כמעט. שכחת לחלק ב־2.' },
        { value: (n.a * n.t) / 2, explain: 'שכחת להעלות את הזמן בריבוע.' },
        { value: n.a * n.t, explain: 'זו המהירות בסוף, ולא הדרך.' },
      ],
      scene: (n) =>
        moveScene({
          who: 'car',
          label: 'מכונית מאיצה ממנוחה',
          duration: n.t,
          meters: distanceWithAcceleration({ acceleration: n.a, time: n.t }),
          position: (t) => distanceWithAcceleration({ acceleration: n.a, time: t }),
          speed: (t) => n.a * t,
        }),
    }),
    template<Brake>({
      id: 'velocity-7-brake',
      difficulty: 'medium',
      numbers: (rng) => pick(rng, BRAKES),
      text: (n) =>
        `נהג משאית רואה מחסום. הוא נוסע במהירות ${n.v} מטר לשנייה, ובולם כך שהמהירות יורדת ב־${n.a} מטר לשנייה בכל שנייה. כמה מטרים תעבור המשאית עד שתעצור?`,
      unit: 'מטר',
      answer: (n) => brakingDistance(n.v, n.a),
      hint: () => 'הזמן לא נתון, ולכן בוחרים בנוסחה של מרחק הבלימה.',
      solution: (n) => [
        { text: 'מציבים בנוסחת מרחק הבלימה.', math: `Δx = ${n.v}² / (2 · ${n.a})` },
        { text: 'מחשבים.', math: `Δx = ${n.v ** 2} / ${2 * n.a} = ${f(brakingDistance(n.v, n.a))} m` },
      ],
      mistakes: (n) => [
        { value: n.v ** 2 / n.a, explain: 'שכחת את ה־2 שבמכנה.' },
        { value: n.v / n.a, explain: 'זה הזמן עד העצירה, בשניות. השאלה היא על הדרך.' },
        { value: n.v / (2 * n.a), explain: 'שכחת להעלות את המהירות בריבוע.' },
      ],
      scene: (n) => brakeScene(n, along(['barrier', brakingDistance(n.v, n.a), 20])),
    }),
    template<React>({
      id: 'velocity-7-reaction',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, CITY_BRAKES), reaction: int(rng, 1, 4) / 2 }),
      text: (n) =>
        `משאית נוסעת במהירות ${n.v} מטר לשנייה, ופתאום ילד רץ אחרי כדור לכביש. לנהגת לוקח ${seconds(n.reaction)} להגיב, ואז היא בולמת, והמהירות יורדת ב־${n.a} מטר לשנייה בכל שנייה. מה כל הדרך עד העצירה, מהרגע שראתה את הילד?`,
      unit: 'מטר',
      answer: reactDistance,
      hint: () => 'בזמן התגובה המשאית עדיין נוסעת במהירות מלאה. חשבו את הקטע הזה לחוד.',
      solution: (n) => [
        { text: 'הדרך בזמן התגובה, במהירות קבועה.', math: `Δx₁ = ${n.v} · ${n.reaction} = ${n.v * n.reaction} m` },
        { text: 'מרחק הבלימה.', math: `Δx₂ = ${n.v}² / (2 · ${n.a}) = ${f(brakingDistance(n.v, n.a))} m` },
        {
          text: 'מחברים.',
          math: `Δx = ${n.v * n.reaction} + ${f(brakingDistance(n.v, n.a))} = ${f(reactDistance(n))} m`,
        },
      ],
      mistakes: (n) => [
        { value: brakingDistance(n.v, n.a), explain: 'זה רק מרחק הבלימה. עוד לפני שלחצה על הבלם המשאית כבר התקדמה.' },
        { value: n.v * n.reaction, explain: 'זו רק הדרך בזמן התגובה. עכשיו צריך להוסיף את הבלימה.' },
      ],
      scene: (n) => {
        const stop = n.v * n.reaction + brakingDistance(n.v, n.a)
        return brakeScene(n, along(['child', stop, 14], ['ball', stop, 30]))
      },
    }),
    template<Ramp>({
      id: 'velocity-7-ramp',
      difficulty: 'challenge',
      numbers: (rng) => {
        const v0 = int(rng, 5, 15, 5)
        return { v0, v: v0 + int(rng, 5, 15, 5), a: pick(rng, [1, 2.5, 5]) }
      },
      text: (n) =>
        `מכונית עולה על כביש מהיר. היא נכנסת לנתיב ההאצה במהירות ${n.v0} מטר לשנייה, ומאיצה בתאוצה של ${n.a} מטר לשנייה בריבוע לאורך ${f(rampDistance(n))} מטר. באיזו מהירות היא משתלבת בתנועה?`,
      unit: 'מטר לשנייה',
      answer: (n) => speedAfterDistance({ speed: n.v0, acceleration: n.a, distance: rampDistance(n) }),
      hint: () => 'הזמן לא נתון וגם לא מבקשים אותו. איזו נוסחה מסתדרת בלעדיו?',
      solution: (n) => [
        { text: 'בוחרים בנוסחה בלי הזמן, ומציבים.', math: `v² = ${n.v0}² + 2 · ${n.a} · ${f(rampDistance(n))} = ${n.v ** 2}` },
        { text: 'מוציאים שורש.', math: `v = √(${n.v ** 2}) = ${n.v} m/s` },
      ],
      mistakes: (n) => [
        { value: n.v ** 2, explain: 'זו המהירות בריבוע. נשאר להוציא שורש.' },
        {
          value: Math.sqrt(2 * n.a * rampDistance(n)),
          explain: 'שכחת שהמכונית כבר נסעה כשנכנסה לנתיב. צריך להוסיף את המהירות ההתחלתית בריבוע.',
        },
      ],
      scene: (n) =>
        moveScene({
          who: 'car',
          label: 'מכונית מאיצה בנתיב השתלבות',
          duration: (n.v - n.v0) / n.a,
          meters: rampDistance(n),
          position: (t) => distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: t }),
        }),
    }),
  ],
}
