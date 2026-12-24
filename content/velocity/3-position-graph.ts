import { onRoad } from '../decor'
import { graphScene } from '../../src/engine/scenes'
import { averageSpeed } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Line = { x0: number; speed: number; time: number }
type Later = Line & { later: number }
type Trip = { far: number; t1: number; t2: number; t3: number; home: number }

const end = (n: Line) => n.x0 + n.speed * n.time
const lineScene = (rider: 'scooter' | 'bike') => (n: Line) =>
  graphScene({ label: 'גרף מקום לפי זמן: קו ישר שעולה', rider, value: 'x [m]', points: [[0, n.x0], [n.time, end(n)]] })

export const positionGraph: Subtopic = {
  id: 'velocity-3',
  title: 'גרף מקום־זמן',
  lesson: {
    idea: [
      'גרף מקום־זמן הוא כמו יומן נסיעה: לכל רגע הוא מראה איפה הייתם.',
      'השיפוע של הקו הוא המהירות. קו תלול פירושו מהיר, קו מתון פירושו איטי, וקו אופקי פירושו שעומדים במקום.',
    ],
    formulas: [
      { math: 'v = (x₂ − x₁) / (t₂ − t₁)', text: 'המהירות: בכמה השתנה המקום, חלקי הזמן שעבר' },
      { math: 'x = x₀ + v · t', text: 'איפה נהיה אחרי זמן t' },
    ],
    symbols: [
      { sign: 'x', meaning: 'המקום', unit: 'מטרים' },
      { sign: 'x₀', meaning: 'המקום בהתחלה', unit: 'מטרים' },
      { sign: 'v', meaning: 'המהירות, שהיא שיפוע הגרף', unit: 'מטר לשנייה' },
      { sign: 't', meaning: 'הזמן', unit: 'שניות' },
    ],
    changes: [
      { change: 'המהירות גדלה', result: 'הקו נהיה תלול יותר, כי בכל שנייה עוברים יותר מטרים.' },
      { change: 'מתחילים ממקום אחר', result: 'כל הקו זז למעלה או למטה, אבל השיפוע לא משתנה.' },
      { change: 'הקו יורד', result: 'הגוף חוזר אחורה, לכיוון נקודת האפס.' },
    ],
    explore: explorer({
      inputs: {
        x0: { name: 'המקום בהתחלה', unit: 'מטר', min: 0, max: 50, step: 5, start: 10 },
        v: { name: 'המהירות', unit: 'מטר לשנייה', min: 0, max: 20, step: 1, start: 5 },
        t: { name: 'הזמן', unit: 'שניות', min: 0, max: 20, step: 1, start: 8 },
      },
      result: { name: 'המקום בסוף', unit: 'מטר', value: (n) => n.x0 + n.v * n.t },
      math: (n) => `x = ${n.x0} + ${n.v} · ${n.t} = ${n.x0 + n.v * n.t} m`,
    }),
  },
  templates: [
    template<Line>({
      id: 'velocity-3-slope',
      difficulty: 'easy',
      numbers: (rng) => ({ x0: int(rng, 5, 30, 5), speed: int(rng, 2, 7), time: int(rng, 4, 10) }),
      text: (n) =>
        `הגרף מראה את המקום של קורקינט. בהתחלה הוא היה במקום ${n.x0} מטר, ואחרי ${n.time} שניות במקום ${end(n)} מטר. מה המהירות שלו?`,
      unit: 'מטר לשנייה',
      answer: (n) => averageSpeed([{ distance: end(n) - n.x0, time: n.time }]),
      hint: (n) => `הוא לא התחיל מאפס. כמה מטרים הוא באמת עבר ב־${n.time} השניות?`,
      solution: (n) => [
        { text: 'מוצאים בכמה השתנה המקום.', math: `Δx = ${end(n)} − ${n.x0} = ${end(n) - n.x0} m` },
        { text: 'מחלקים בזמן. זה השיפוע של הגרף.', math: `v = ${end(n) - n.x0} / ${n.time} = ${n.speed} m/s` },
      ],
      mistakes: (n) => [
        { value: end(n) / n.time, explain: `חילקת את המקום הסופי. צריך קודם להחסיר את ${n.x0} המטרים שמהם הוא התחיל.` },
      ],
      scene: lineScene('scooter'),
    }),
    template<Later>({
      id: 'velocity-3-later',
      difficulty: 'medium',
      numbers: (rng) => {
        const time = int(rng, 4, 8)
        return { x0: int(rng, 5, 30, 5), speed: int(rng, 2, 9), time, later: time + int(rng, 4, 12) }
      },
      text: (n) =>
        `רוכבת אופניים נעה במהירות קבועה. בגרף רואים שבהתחלה היא במקום ${n.x0} מטר, ואחרי ${n.time} שניות במקום ${end(n)} מטר. אם תמשיך כך, באיזה מקום תהיה ${n.later} שניות אחרי ההתחלה?`,
      unit: 'מטר',
      answer: (n) => n.x0 + n.speed * n.later,
      hint: () => 'קודם מוצאים את המהירות מהגרף, ואז ממשיכים את הקו.',
      solution: (n) => [
        { text: 'המהירות היא השיפוע.', math: `v = (${end(n)} − ${n.x0}) / ${n.time} = ${n.speed} m/s` },
        {
          text: 'מתחילים מהמקום הראשון ומוסיפים את מה שהיא עוברת.',
          math: `x = ${n.x0} + ${n.speed} · ${n.later} = ${n.x0 + n.speed * n.later} m`,
        },
      ],
      mistakes: (n) => [
        { value: n.speed * n.later, explain: `זה מה שהיא עברה. היא התחילה ממקום ${n.x0} מטר, וצריך להוסיף אותו.` },
        { value: end(n) + n.speed * n.later, explain: 'ספרת את השניות הראשונות פעמיים. הזמן נמדד מההתחלה.' },
      ],
      scene: lineScene('bike'),
    }),
    template<Trip>({
      id: 'velocity-3-return',
      difficulty: 'hard',
      numbers: (rng) => {
        const back = int(rng, 2, 6)
        const speed = int(rng, 3, 9)
        const home = int(rng, 10, 30, 10)
        const t1 = int(rng, 6, 10)
        const t2 = t1 + int(rng, 3, 6)
        return { home, far: home + speed * back, t1, t2, t3: t2 + back }
      },
      text: (n) =>
        `הגרף מתאר מונית. היא יצאה ממקום 0, הגיעה למקום ${n.far} מטר אחרי ${n.t1} שניות, חיכתה לנוסע עד השנייה ה־${n.t2}, וחזרה אחורה למקום ${n.home} מטר בשנייה ה־${n.t3}. מה גודל המהירות שלה בדרך חזרה?`,
      unit: 'מטר לשנייה',
      answer: (n) => averageSpeed([{ distance: n.far - n.home, time: n.t3 - n.t2 }]),
      hint: () => 'הסתכלו רק על הקטע האחרון של הגרף, זה שיורד.',
      solution: (n) => [
        { text: 'כמה מטרים היא חזרה.', math: `${n.far} − ${n.home} = ${n.far - n.home} m` },
        { text: 'כמה זמן נמשכה החזרה.', math: `${n.t3} − ${n.t2} = ${n.t3 - n.t2} s` },
        { text: 'מחלקים.', math: `v = ${n.far - n.home} / ${n.t3 - n.t2} = ${f((n.far - n.home) / (n.t3 - n.t2))} m/s` },
      ],
      mistakes: (n) => [
        { value: n.far / (n.t3 - n.t2), explain: `היא לא חזרה עד 0, אלא רק עד ${n.home} מטר.` },
        { value: (n.far - n.home) / n.t3, explain: 'חילקת בכל הזמן. החזרה התחילה רק אחרי ההמתנה.' },
        { value: (n.far - n.home) / (n.t3 - n.t1), explain: 'ספרת גם את זמן ההמתנה. בזמן הזה המונית עמדה.' },
      ],
      scene: (n) =>
        graphScene({
          label: 'מונית, והגרף של המקום שלה',
          rider: 'taxi',
          decor: onRoad(['person', 1, 16]),
          value: 'x [m]',
          points: [[0, 0], [n.t1, n.far], [n.t2, n.far], [n.t3, n.home]],
        }),
    }),
  ],
}
