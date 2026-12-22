import { arrow, BLUE, drawLandscape, INK, label, RED, ruler, type Scene } from '../../src/engine/scene'
import { meeting as solve } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, type Rng } from '../../src/questions/random'
import { template, type Subtopic } from '../../src/questions/types'

type Trains = { distance: number; speedA: number; speedB: number; time: number }

/** בוחרים קודם את זמן המפגש, ולכן המרחק והתשובות יוצאים מספרים שלמים. */
function trains(rng: Rng): Trains {
  const speedB = int(rng, 10, 20, 5)
  const speedA = speedB + int(rng, 5, 15, 5)
  const time = int(rng, 6, 20, 2)
  return { speedA, speedB, time, distance: (speedA + speedB) * time }
}

type Delayed = { distance: number; speedA: number; speedB: number; delayB: number }

function delayedTrains(rng: Rng): Delayed {
  const speedB = int(rng, 10, 20, 5)
  const speedA = speedB + int(rng, 5, 15, 5)
  const delayB = int(rng, 2, 5)
  const together = int(rng, 6, 14, 2)
  return { speedA, speedB, delayB, distance: speedA * delayB + (speedA + speedB) * together }
}

function trainScene(input: { distance: number; speedA: number; speedB: number; delayB?: number }): Scene {
  const { distance, speedA, speedB, delayB = 0 } = input
  const { time } = solve(input)
  return {
    duration: time,
    revealUntil: delayB + (time - delayB) * 0.35,
    label: 'שתי רכבות נוסעות זו לקראת זו על מסילה ישרה',
    draw(c, { w, h, t }) {
      const ground = h - 46
      const margin = 34
      const scale = (w - margin * 2) / distance
      drawLandscape(c, w, h, ground)
      c.fillStyle = INK
      c.fillRect(0, ground - 4, w, 3)
      const xA = margin + speedA * t * scale
      const xB = margin + (distance - speedB * Math.max(0, t - delayB)) * scale
      drawTrain(c, xA, ground - 5, -1, RED)
      drawTrain(c, xB, ground - 5, 1, BLUE)
      arrow(c, xA - 14, ground - 42, xA - 14 + speedA * 1.8, ground - 42, RED)
      label(c, `${speedA} m/s`, xA - 14, ground - 54, RED)
      // הכחולה מסומנת גבוה יותר, כדי שהכיתובים לא יעלו זה על זה במפגש
      if (t >= delayB) arrow(c, xB + 14, ground - 80, xB + 14 - speedB * 1.8, ground - 80, BLUE)
      label(c, t >= delayB ? `${speedB} m/s` : '0 m/s', xB + 10, ground - 92, BLUE)
      ruler(c, { x0: margin, pxPerMeter: scale, meters: distance, y: ground + 6 })
    },
  }
}

/** החזית של הרכבת נמצאת בדיוק ב־x, כי ממנה נמדד המרחק. */
function drawTrain(c: CanvasRenderingContext2D, x: number, rail: number, side: 1 | -1, color: string) {
  const length = 30
  const left = side === 1 ? x : x - length
  c.fillStyle = color
  c.beginPath()
  c.roundRect(left, rail - 24, length, 19, side === 1 ? [9, 2, 2, 4] : [2, 9, 4, 2])
  c.fill()
  c.fillStyle = '#eaf7fb'
  for (const offset of [5, 13, 21]) c.fillRect(left + offset, rail - 19, 5, 6)
  c.fillStyle = INK
  for (const offset of [7, 23]) {
    c.beginPath()
    c.arc(left + offset, rail - 3, 3.5, 0, Math.PI * 2)
    c.fill()
  }
}

const intro = (n: { distance: number; speedA: number; speedB: number }) =>
  `שתי רכבות נמצאות במרחק ${n.distance} מטר זו מזו, ונוסעות זו לקראת זו. ` +
  `האדומה נוסעת במהירות ${n.speedA} מטר לשנייה והכחולה במהירות ${n.speedB} מטר לשנייה.`

export const meeting: Subtopic = {
  id: 'velocity-4',
  title: 'מפגש בין שני גופים',
  templates: [
    template<Trains>({
      id: 'velocity-4-when',
      difficulty: 'easy',
      numbers: trains,
      text: (n) => `${intro(n)} הן יוצאות באותו רגע. אחרי כמה זמן הן ייפגשו?`,
      unit: 'שניות',
      answer: (n) => solve(n).time,
      hint: () => 'בכל שנייה שתי הרכבות מתקרבות. בכמה מטרים מתקצר המרחק ביניהן בשנייה אחת?',
      solution: (n) => [
        {
          text: 'הרכבות נוסעות זו לקראת זו, ולכן מהירות ההתקרבות היא סכום המהירויות.',
          math: `${n.speedA} + ${n.speedB} = ${n.speedA + n.speedB} m/s`,
        },
        {
          text: 'מחלקים את המרחק במהירות ההתקרבות.',
          math: `t = ${n.distance} / ${n.speedA + n.speedB} = ${f(solve(n).time)} s`,
        },
      ],
      mistakes: (n) => [
        {
          value: n.distance / (n.speedA - n.speedB),
          explain: 'חיסרת את המהירויות. זה מתאים כשרכבת אחת רודפת אחרי השנייה, וכאן הן מתקרבות זו לזו.',
        },
        {
          value: n.distance / n.speedA,
          explain: 'זה הזמן שהאדומה הייתה צריכה כדי לעבור לבדה את כל המרחק. גם הכחולה נוסעת.',
        },
      ],
      scene: trainScene,
    }),
    template<Trains>({
      id: 'velocity-4-where',
      difficulty: 'medium',
      numbers: trains,
      text: (n) =>
        `${intro(n)} הן יוצאות באותו רגע. באיזה מרחק מנקודת היציאה של האדומה צריך להכין את הרציף, כך שיהיה בדיוק במקום המפגש?`,
      unit: 'מטר',
      answer: (n) => solve(n).positionFromA,
      hint: () => 'קודם מצאו אחרי כמה זמן הן נפגשות, ואז כמה הספיקה האדומה לעבור בזמן הזה.',
      solution: (n) => [
        {
          text: 'מוצאים את זמן המפגש לפי מהירות ההתקרבות.',
          math: `t = ${n.distance} / (${n.speedA} + ${n.speedB}) = ${f(solve(n).time)} s`,
        },
        {
          text: 'מחשבים כמה עברה האדומה בזמן הזה.',
          math: `x = ${n.speedA} · ${f(solve(n).time)} = ${f(solve(n).positionFromA)} m`,
        },
      ],
      mistakes: (n) => [
        {
          value: n.speedB * solve(n).time,
          explain: 'זה המרחק מנקודת היציאה של הכחולה. השאלה היא על המרחק מהאדומה.',
        },
        {
          value: n.distance / 2,
          explain: 'הן היו נפגשות באמצע רק אם המהירויות היו שוות. האדומה מהירה יותר, ולכן עברה יותר.',
        },
      ],
      scene: trainScene,
    }),
    template<Delayed>({
      id: 'velocity-4-delay',
      difficulty: 'hard',
      numbers: delayedTrains,
      text: (n) =>
        `${intro(n)} האדומה יוצאת ראשונה, והכחולה יוצאת ${n.delayB} שניות אחריה. כמה זמן אחרי היציאה של האדומה הן ייפגשו?`,
      unit: 'שניות',
      answer: (n) => solve(n).time,
      hint: (n) => `חלקו לשני שלבים: ב־${n.delayB} השניות הראשונות נוסעת רק האדומה. מה המרחק שנשאר אחריהן?`,
      solution: (n) => {
        const lead = n.speedA * n.delayB
        const left = n.distance - lead
        const together = left / (n.speedA + n.speedB)
        return [
          { text: 'מחשבים כמה עברה האדומה לבדה.', math: `${n.speedA} · ${n.delayB} = ${lead} m` },
          { text: 'מחסרים כדי למצוא את המרחק שנשאר ביניהן.', math: `${n.distance} − ${lead} = ${left} m` },
          {
            text: 'מכאן שתיהן נוסעות, ומתקרבות בסכום המהירויות.',
            math: `${left} / (${n.speedA} + ${n.speedB}) = ${f(together)} s`,
          },
          {
            text: 'מוסיפים את הזמן שבו האדומה נסעה לבדה.',
            math: `t = ${n.delayB} + ${f(together)} = ${f(solve(n).time)} s`,
          },
        ]
      },
      mistakes: (n) => [
        {
          value: solve(n).time - n.delayB,
          explain: 'זה הזמן מרגע היציאה של הכחולה. השאלה היא על הזמן מרגע היציאה של האדומה.',
        },
        {
          value: n.distance / (n.speedA + n.speedB),
          explain: 'כך היה יוצא אם שתיהן היו יוצאות יחד. הכחולה יצאה מאוחר יותר.',
        },
      ],
      scene: trainScene,
    }),
  ],
}
