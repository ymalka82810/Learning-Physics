import { distanceWithAcceleration as way } from '../../src/physics/kinematics'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { qty } from '../quantity'
import { part } from '../section'
import { extraQuestion } from './question'
import { sideBySide } from './velocity'

/* שני גופים בתאוצות שונות, בתנועה. שלבי בונוס. */

const METER = { unit: 'מטר', sign: 'm' }
const SECOND = { unit: 'שניות', sign: 's' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }

/** a1 גדולה מ־a2. אחרי T שניות המרחק ביניהן d */
type Pair = { a1: number; a2: number; t: number; T: number }
const apart = (n: Pair, t: number) => way({ acceleration: n.a1, time: t }) - way({ acceleration: n.a2, time: t })

const pair = extraQuestion<Pair>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-two-cars',
  title: 'שתי מכוניות, שתי תאוצות',
  event: 'שתי מכוניות אספקה יוצאות יחד. הקשר בין הנהגים עובד רק מקרוב.',
  win: 'ידעתם מתי הקשר ינותק, ועדכנתם את הנהגים בזמן.',
  fail: 'הקשר נותק באמצע המשפט.',
  bonus: true,
  difficulty: 'hard',
  numbers: (rng) => {
    const [a1, a2, t, T] = pick(rng, [[4, 2, 5, 10], [5, 3, 4, 8], [3, 1, 6, 10], [6, 2, 3, 5], [5, 2, 4, 10]] as const)
    return { a1, a2, t, T }
  },
  intro: (n) =>
    `שתי מכוניות מתחילות לנוע ממנוחה, באותו רגע ומאותה נקודה, באותו כיוון. תאוצת מכונית א ${qty(n.a1, 'm/s²')}, ותאוצת מכונית ב ${qty(n.a2, 'm/s²')}.`,
  parts: [
    part<Pair>({ weight: 3, ...METER, sym: 'd', got: 'המרחק ביניהן:', ask: (n) => `מה המרחק ביניהן כעבור ${seconds(n.t)}?`, answer: (n) => apart(n, n.t),
      hint: 'מצאו את הדרך של כל אחת.', how: 'הפרש הדרכים.', math: (n) => `d = (${n.a1} · ${n.t}²) / 2 − (${n.a2} · ${n.t}²) / 2`,
      mistakes: (n) => [{ value: (n.a1 - n.a2) * n.t, explain: 'זה הפרש המהירויות. שאלו על המרחק.' }] }),
    part<Pair>({ weight: 4, ...SECOND, sym: 'T', got: 'הזמן:', ask: (n) => `כעבור כמה זמן מהיציאה יהיה המרחק ביניהן ${f(apart(n, n.T))} מטר?`, answer: (n) => n.T,
      hint: 'כתבו את המרחק כפונקציה של הזמן.', how: 'המרחק גדל לפי הפרש התאוצות, וחילוץ t נותן שורש.', math: (n) => `T = √(2 · ${f(apart(n, n.T))} / (${n.a1} − ${n.a2}))` }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'שתי מכוניות יוצאות יחד ומאיצות בתאוצות שונות',
      twoCars: true,
      duration: n.T,
      meters: way({ acceleration: n.a1, time: n.T }),
      first: (t) => way({ acceleration: n.a1, time: t }),
      second: (t) => way({ acceleration: n.a2, time: t }),
    }),
})

/** השנייה יוצאת delay שניות אחרי הראשונה, בתאוצה גדולה יותר. k = שורש(a1/a2) */
type Late = { a1: number; a2: number; delay: number }
const meet = (n: Late) => n.delay / (1 - Math.sqrt(n.a1 / n.a2))
const head = (n: Late) => way({ acceleration: n.a1, time: n.delay })
const place = (n: Late) => way({ acceleration: n.a1, time: meet(n) })

const late = extraQuestion<Late>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-late-start',
  title: 'היציאה המאוחרת',
  event: 'משאית תרופות כבר בדרך, והאופנוע שעם המפתח למחסן יוצא אחריה באיחור.',
  win: 'האופנוע השיג את המשאית, והמפתח אצלכם.',
  fail: 'חיכיתם לאופנוע במקום הלא נכון.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [a1, a2, delay] = pick(rng, [[1, 4, 4], [2, 8, 3], [4, 9, 2], [1, 9, 4], [2, 8, 5]] as const)
    return { a1, a2, delay }
  },
  intro: (n) =>
    `משאית מתחילה לנוע ממנוחה בתאוצה של ${qty(n.a1, 'm/s²')}. כעבור ${seconds(n.delay)} יוצא אחריה אופנוע מאותה נקודה, ממנוחה, בתאוצה של ${qty(n.a2, 'm/s²')}.`,
  parts: [
    part<Late>({ weight: 3, ...METER, sym: 'x₀', got: 'היתרון:', ask: () => 'איזו דרך עברה המשאית עד שהאופנוע יצא?', answer: head,
      hint: 'תנועה ממנוחה.', how: 'חצי התאוצה כפול הזמן בריבוע.', math: (n) => `x₀ = (${n.a1} · ${n.delay}²) / 2` }),
    part<Late>({ weight: 4, ...SECOND, sym: 't', got: 'זמן ההשגה:', ask: () => 'כעבור כמה זמן מיציאת המשאית ישיג אותה האופנוע?', answer: meet,
      hint: 'בהשגה שניהם באותו מקום, ולאופנוע פחות זמן.', how: 'משווים דרכים ומוציאים שורש משני האגפים.', math: (n) => `t = ${n.delay} / (1 − √(${n.a1} / ${n.a2}))`,
      lead: (n) => [{ text: 'בהשגה הדרכים שוות.', math: `${n.a1} · t² = ${n.a2} · (t − ${n.delay})²` }] }),
    part<Late>({ weight: 4, ...SPEED, sym: 'Δv', uses: ['t'], got: 'הפרש המהירויות:', ask: () => 'בכמה גדולה מהירות האופנוע ממהירות המשאית ברגע ההשגה?', answer: (n) => n.a2 * (meet(n) - n.delay) - n.a1 * meet(n),
      hint: 'מהירות כל אחד: התאוצה כפול זמן התנועה שלו.', how: 'הפרש המהירויות.', math: (n) => `Δv = ${n.a2} · (${f(meet(n))} − ${n.delay}) − ${n.a1} · ${f(meet(n))}` }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'אופנוע יוצא באיחור אחרי משאית',
      chaser: 'motorcycle',
      duration: meet(n),
      meters: place(n),
      first: (t) => (t <= n.delay ? 0 : way({ acceleration: n.a2, time: t - n.delay })),
      second: (t) => way({ acceleration: n.a1, time: t }),
    }),
})

export const twoAccelerations = [pair, late]
