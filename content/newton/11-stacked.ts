import { stackScene } from '../../src/engine/scenes'
import { clean, G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Limit = { mu: number }
type Ride = { mass: number; mu: number; a: number }
type Stack = { top: number; bottom: number; mu: number }

const limit = (n: Limit) => clean(n.mu * G)
const together = (n: Stack) => clean((n.top + n.bottom) * n.mu * G)

export const stacked: Subtopic = {
  id: 'newton-11',
  title: 'גוף על גוף',
  lesson: {
    idea: [
      'ארגז על משאית שמאיצה. מה גורם לארגז להאיץ? רק החיכוך בינו לבין המשאית.',
      'לחיכוך יש גבול, ולכן יש תאוצה מקסימלית שבה הארגז נוסע יחד עם המשאית. מעליה הוא מחליק לאחור.',
    ],
    formulas: [
      { math: 'a = μₛ · g', text: 'התאוצה הגדולה ביותר שבה הגוף העליון לא מחליק' },
      { math: 'fₛ = m · a', text: 'החיכוך שמאיץ את הגוף העליון' },
    ],
    symbols: [
      { sign: 'a', meaning: 'התאוצה', unit: 'מטר לשנייה בריבוע' },
      { sign: 'm', meaning: 'מסת הגוף העליון', unit: 'קילוגרם' },
      { sign: 'fₛ', meaning: 'החיכוך בין הגופים', unit: 'ניוטון' },
      { sign: 'μₛ', meaning: 'מקדם החיכוך ביניהם', unit: '' },
      { sign: 'g', meaning: 'תאוצת הכובד', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'הארגז כבד יותר', result: 'התאוצה המקסימלית לא משתנה: צריך יותר חיכוך, ויש בדיוק יותר.' },
      { change: 'המשטח מחוספס יותר', result: 'אפשר להאיץ חזק יותר.' },
      { change: 'עוברים את הגבול', result: 'הגוף העליון מחליק ומאיץ פחות מהתחתון.' },
    ],
    explore: explorer({
      inputs: { mu: { name: 'מקדם החיכוך', unit: '', min: 0.1, max: 0.9, step: 0.1, start: 0.4 } },
      result: { name: 'התאוצה המקסימלית', unit: 'מטר לשנייה בריבוע', value: (n) => clean(n.mu * G) },
      math: (n) => `a = ${f(n.mu)} · ${G} = ${f(n.mu * G)} m/s²`,
    }),
  },
  templates: [
    template<Limit>({
      id: 'newton-11-limit',
      difficulty: 'easy',
      numbers: (rng) => ({ mu: int(rng, 2, 8) / 10 }),
      text: (n) => `ארגז מונח על משאית. מקדם החיכוך הסטטי ביניהם ${n.mu}. מה התאוצה הגדולה ביותר שבה הארגז לא מחליק? (g = ${G})`,
      unit: 'מטר לשנייה בריבוע',
      answer: limit,
      hint: () => 'את הארגז מאיץ רק החיכוך. המסה מצטמצמת.',
      solution: (n) => [{ text: 'החיכוך המקסימלי חלקי המסה.', math: `a = ${n.mu} · ${G} = ${f(limit(n))} m/s²` }],
      mistakes: (n) => [{ value: n.mu, explain: 'המקדם לבדו הוא לא תאוצה. כפלו ב־g.' }],
      scene: () => stackScene({ label: 'ארגז על משטח של משאית', top: 'm', bottom: '', pull: 'a = ?', carrier: 'truck' }),
    }),
    template<Ride>({
      id: 'newton-11-ride',
      difficulty: 'medium',
      numbers: (rng) => ({ mass: int(rng, 10, 80, 5), mu: int(rng, 5, 8) / 10, a: int(rng, 1, 4) }),
      text: (n) => `ארגז של ${n.mass} ק״ג מונח על משאית שמאיצה ב־${n.a} מטר לשנייה בריבוע. מקדם החיכוך הסטטי ${n.mu}, והארגז לא מחליק. מה כוח החיכוך עליו?`,
      unit: 'ניוטון',
      answer: (n) => n.mass * n.a,
      hint: () => 'איזה כוח אופקי פועל על הארגז, ואיזו תאוצה יש לו?',
      solution: (n) => [{ text: 'החיכוך הוא הכוח האופקי היחיד.', math: `fₛ = ${n.mass} · ${n.a} = ${n.mass * n.a} N` }],
      mistakes: (n) => [{ value: clean(n.mu * n.mass * G), explain: 'זה הגבול של החיכוך. בפועל הוא רק כמה שצריך כדי להאיץ.' }],
      scene: (n) => stackScene({ label: 'ארגז על משאית מאיצה', top: `${n.mass} kg`, bottom: '', pull: `${n.a} m/s²`, carrier: 'truck' }),
    }),
    template<Stack>({
      id: 'newton-11-pull',
      difficulty: 'hard',
      numbers: (rng) => ({ top: int(rng, 2, 10), bottom: int(rng, 5, 20), mu: int(rng, 2, 6) / 10 }),
      text: (n) => `ארגז של ${n.top} ק״ג מונח על לוח של ${n.bottom} ק״ג, והלוח על רצפה חלקה. מקדם החיכוך הסטטי בין הארגז ללוח ${n.mu}. מה הכוח הגדול ביותר שבו אפשר למשוך את הלוח כך ששניהם יזוזו יחד? (g = ${G})`,
      unit: 'ניוטון',
      answer: together,
      hint: () => 'מה התאוצה הגדולה ביותר של הארגז העליון? ומה צריך כדי להאיץ כך את שניהם?',
      solution: (n) => [
        { text: 'התאוצה המקסימלית.', math: `a = ${n.mu} · ${G} = ${f(n.mu * G)} m/s²` },
        { text: 'החוק השני על שניהם יחד.', math: `F = ${n.top + n.bottom} · ${f(n.mu * G)} = ${f(together(n))} N` },
      ],
      mistakes: (n) => [{ value: clean(n.top * n.mu * G), explain: 'זה החיכוך על הארגז. הכוח המושך צריך להאיץ גם את הלוח.' }],
      scene: (n) => stackScene({ label: 'ארגז על לוח שנמשך', top: `${n.top} kg`, bottom: `${n.bottom} kg`, pull: 'F = ?', ice: true }),
    }),
  ],
}
