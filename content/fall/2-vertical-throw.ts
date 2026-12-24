import { flightScene } from '../../src/engine/scenes'
import { G } from '../../src/physics/dynamics'
import { fallDistance, heightAfter, throwHeight } from '../../src/physics/flight'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Up = { v0: number }
type Later = { v0: number; t: number }

export const verticalThrow: Subtopic = {
  id: 'fall-2',
  title: 'זריקה אנכית',
  lesson: {
    idea: [
      'זורקים כדור ישר למעלה. הוא מאט, עוצר לרגע בשיא, וחוזר ונופל לאותו מקום.',
      'כל הדרך פועלת עליו אותה תאוצה, בערך 10 מטר לשנייה בריבוע כלפי מטה. בעלייה היא מאטה אותו, ובירידה היא מאיצה אותו.',
      'בשיא המהירות היא אפס, אבל התאוצה לא. אם גם היא הייתה אפס, הכדור היה נשאר תלוי באוויר.',
    ],
    formulas: [
      { math: 'v = v₀ − g · t', text: 'המהירות אחרי זמן t. מינוס פירושו שהגוף כבר יורד' },
      { math: 'y = v₀ · t − (g · t²) / 2', text: 'הגובה אחרי זמן t' },
      { math: 'h = v₀² / (2 · g)', text: 'הגובה של השיא' },
    ],
    symbols: [
      { sign: 'v₀', meaning: 'מהירות הזריקה כלפי מעלה', unit: 'מטר לשנייה' },
      { sign: 'v', meaning: 'המהירות ברגע מסוים', unit: 'מטר לשנייה' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
      { sign: 'y', meaning: 'הגובה מעל נקודת הזריקה', unit: 'מטר' },
      { sign: 'h', meaning: 'הגובה של השיא', unit: 'מטר' },
      { sign: 't', meaning: 'הזמן מהזריקה', unit: 'שניות' },
    ],
    changes: [
      { change: 'זורקים פי 2 יותר מהר', result: 'הזמן עד השיא גדל פי 2, והשיא גבוה פי 4.' },
      { change: 'הגוף מגיע לשיא', result: 'המהירות אפס לרגע אחד. התאוצה עדיין 10 כלפי מטה.' },
      { change: 'הגוף חוזר לנקודת הזריקה', result: 'הוא חוזר באותה מהירות שבה נזרק, אבל כלפי מטה. הירידה נמשכת בדיוק כמו העלייה.' },
    ],
    explore: explorer({
      inputs: { v0: { name: 'מהירות הזריקה', unit: 'מטר לשנייה', min: 0, max: 40, step: 5, start: 20 } },
      result: { name: 'הגובה של השיא', unit: 'מטר', value: (n) => throwHeight(n.v0) },
      math: (n) => `h = ${n.v0}² / (2 · ${G}) = ${f(throwHeight(n.v0))} m`,
    }),
  },
  templates: [
    template<Up>({
      id: 'fall-2-top',
      difficulty: 'easy',
      numbers: (rng) => ({ v0: int(rng, 5, 20) }),
      text: (n) =>
        `זורקים כדור ישר למעלה במהירות ${n.v0} מטר לשנייה. אחרי כמה זמן הוא מגיע לשיא? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'שניות',
      answer: (n) => n.v0 / G,
      hint: () => 'בשיא המהירות היא אפס. בכל שנייה יורדים מהמהירות 10 מטר לשנייה.',
      solution: (n) => [
        { text: 'בשיא המהירות היא אפס.', math: `0 = ${n.v0} − ${G} · t` },
        { text: 'מחלקים בתאוצת הכובד.', math: `t = ${n.v0} / ${G} = ${f(n.v0 / G)} s` },
      ],
      mistakes: (n) => [
        { value: (2 * n.v0) / G, explain: 'זה הזמן עד שהכדור חוזר ליד. עד השיא עובר רק חצי ממנו.' },
        { value: n.v0 * G, explain: 'כפלת במקום לחלק. שאלו כמה פעמים 10 נכנס במהירות.' },
      ],
      scene: (n) => flightScene({ label: 'כדור נזרק למעלה, מאט ומגיע לשיא', look: 'ball', up: n.v0, duration: n.v0 / G }),
    }),
    template<Up>({
      id: 'fall-2-height',
      difficulty: 'medium',
      numbers: (rng) => ({ v0: int(rng, 6, 24, 2) }),
      text: (n) =>
        `זורקים כדור ישר למעלה במהירות ${n.v0} מטר לשנייה. לאיזה גובה מעל נקודת הזריקה הוא מגיע? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר',
      answer: (n) => throwHeight(n.v0),
      hint: () => 'בשיא המהירות היא אפס, והזמן לא נתון. זה כמו מרחק בלימה, רק כלפי מעלה.',
      solution: (n) => [
        { text: 'מציבים בנוסחת הגובה של השיא.', math: `h = ${n.v0}² / (2 · ${G})` },
        { text: 'מחשבים.', math: `h = ${n.v0 ** 2} / ${2 * G} = ${f(throwHeight(n.v0))} m` },
      ],
      mistakes: (n) => [
        { value: n.v0 ** 2 / G, explain: 'שכחת את ה־2 שבמכנה.' },
        { value: n.v0 / G, explain: 'זה הזמן עד השיא, בשניות. השאלה היא על הגובה.' },
        { value: n.v0 / (2 * G), explain: 'שכחת להעלות את המהירות בריבוע.' },
      ],
      scene: (n) => flightScene({ label: 'כדור נזרק למעלה, והגובה של השיא לא ידוע', look: 'ball', up: n.v0, duration: n.v0 / G, height: 'h = ?' }),
    }),
    template<Later>({
      id: 'fall-2-later',
      difficulty: 'hard',
      numbers: (rng) => {
        const v0 = int(rng, 15, 40, 5)
        return { v0, t: int(rng, 1, Math.ceil((2 * v0) / G) - 1) }
      },
      text: (n) =>
        `יורים זיקוק ישר למעלה, מהקרקע, במהירות ${n.v0} מטר לשנייה. הוא כבה מיד, וממשיך רק בהשפעת הכובד. באיזה גובה הוא נמצא אחרי ${seconds(n.t)}? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר',
      answer: (n) => heightAfter(n.v0, n.t),
      hint: () => 'חשבו לאן היה מגיע בלי כוח הכובד, והורידו את מה שהוא נופל באותו זמן.',
      solution: (n) => [
        { text: 'בלי כוח הכובד הוא היה עולה במהירות קבועה.', math: `${n.v0} · ${n.t} = ${n.v0 * n.t} m` },
        { text: 'באותו זמן הוא ״נופל״ לעומת זה.', math: `(${G} · ${n.t}²) / 2 = ${fallDistance(n.t)} m` },
        { text: 'מחסרים.', math: `y = ${n.v0 * n.t} − ${fallDistance(n.t)} = ${f(heightAfter(n.v0, n.t))} m` },
      ],
      mistakes: (n) => [
        { value: n.v0 * n.t, explain: 'שכחת את כוח הכובד. בלי להוריד את הנפילה, הזיקוק היה ממשיך לעלות לנצח.' },
        { value: n.v0 * n.t + fallDistance(n.t), explain: 'כוח הכובד מושך למטה, ולכן מחסרים ולא מחברים.' },
        { value: n.v0 * n.t - G * n.t ** 2, explain: 'שכחת לחלק ב־2 את החלק של הנפילה.' },
        { value: throwHeight(n.v0), explain: 'זה הגובה של השיא. השאלה היא על רגע אחר.' },
      ],
      scene: (n) => flightScene({ label: 'זיקוק נורה למעלה, עולה ואולי כבר יורד', look: 'firework', up: n.v0, duration: n.t }),
    }),
  ],
}
