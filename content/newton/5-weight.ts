import { forcesScene } from '../../src/engine/scenes'
import { G, normalInElevator, weight } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Mass = { mass: number }
type Ride = { mass: number; a: number }

const rideScene = (n: Ride) =>
  forcesScene({
    label: 'גוף במעלית: משקל כלפי מטה, ואחרי שעונים גם הנורמל',
    move: { kind: 'up', a: n.a },
    bodies: [
      {
        text: `${n.mass} kg`,
        forces: [
          { to: 'down', size: weight(n.mass), text: 'W' },
          { to: 'up', size: normalInElevator(n.mass, n.a), text: `${f(normalInElevator(n.mass, n.a))} N`, color: '#0a5cbd', late: true },
        ],
      },
    ],
  })

/** מאזניים מתחת לרגליים */
const scales = (c: CanvasRenderingContext2D, { cx, ground }: { cx: number; ground: number }) => {
  c.fillStyle = '#8fa1ad'
  c.fillRect(cx - 20, ground - 2, 40, 7)
  c.fillStyle = '#f7fafb'
  c.fillRect(cx - 7, ground, 14, 4)
}

export const weightAndNormal: Subtopic = {
  id: 'newton-5',
  title: 'משקל ונורמל',
  lesson: {
    idea: [
      'כשהמעלית מתחילה לעלות מרגישים לרגע כבדים יותר, וכשהיא מתחילה לרדת מרגישים קלים. המשקל שלכם לא השתנה. מה שהשתנה הוא כמה חזק הרצפה דוחפת אתכם.',
      'הדחיפה הזאת נקראת נורמל, וזה גם מה שמאזניים מודדים.',
    ],
    formulas: [
      { math: 'W = m · g', text: 'המשקל: כמה חזק כדור הארץ מושך' },
      { math: 'N = m · (g + a)', text: 'הנורמל במעלית. כשהתאוצה כלפי מטה, a שלילי' },
    ],
    symbols: [
      { sign: 'W', meaning: 'המשקל', unit: 'ניוטון' },
      { sign: 'N', meaning: 'הנורמל, הדחיפה של הרצפה', unit: 'ניוטון' },
      { sign: 'm', meaning: 'המסה', unit: 'קילוגרם' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
      { sign: 'a', meaning: 'תאוצת המעלית', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'המעלית מאיצה כלפי מעלה', result: 'הנורמל גדול מהמשקל, ומרגישים כבדים.' },
      { change: 'המעלית מאיצה כלפי מטה', result: 'הנורמל קטן מהמשקל, ומרגישים קלים.' },
      { change: 'המעלית נוסעת במהירות קבועה', result: 'הנורמל שווה למשקל, בדיוק כמו בעמידה.' },
      { change: 'עוברים לירח', result: 'המסה נשארת אותה מסה, אבל המשקל קטן בערך פי 6.' },
    ],
    explore: explorer({
      inputs: {
        m: { name: 'המסה', unit: 'ק״ג', min: 10, max: 100, step: 5, start: 50 },
        a: { name: 'תאוצת המעלית כלפי מעלה', unit: 'מטר לשנייה בריבוע', min: -5, max: 5, step: 1, start: 0 },
      },
      result: { name: 'מה שיראו המאזניים', unit: 'ניוטון', value: (n) => normalInElevator(n.m, n.a) },
      math: (n) =>
        `N = ${n.m} · (${G} ${n.a < 0 ? '−' : '+'} ${Math.abs(n.a)}) = ${f(normalInElevator(n.m, n.a))} N`,
    }),
  },
  templates: [
    template<Mass>({
      id: 'newton-5-weight',
      difficulty: 'easy',
      numbers: (rng) => ({ mass: int(rng, 3, 40) }),
      text: (n) => `שק תפוחי אדמה של ${n.mass} ק״ג מונח על הרצפה. מה המשקל שלו? (g = ${G})`,
      unit: 'ניוטון',
      answer: (n) => weight(n.mass),
      hint: () => 'מסה נמדדת בקילוגרם, ומשקל הוא כוח. במה כופלים כדי לעבור ביניהם?',
      solution: (n) => [{ text: 'כופלים את המסה בתאוצת הכובד.', math: `W = ${n.mass} · ${G} = ${weight(n.mass)} N` }],
      mistakes: (n) => [
        { value: n.mass, explain: 'זו המסה, בקילוגרם. משקל הוא כוח, ונמדד בניוטון.' },
        { value: n.mass / G, explain: 'חילקת במקום לכפול.' },
      ],
      scene: () =>
        forcesScene({
          label: 'שק על הרצפה והכוחות שפועלים עליו',
          bodies: [
            {
              text: 'שק',
              look: 'sack',
              forces: [
                { to: 'down', size: 1, text: 'W' },
                { to: 'up', size: 1, text: 'N', late: true },
              ],
            },
          ],
        }),
    }),
    template<Ride>({
      id: 'newton-5-up',
      difficulty: 'medium',
      numbers: (rng) => ({ mass: int(rng, 10, 80, 10), a: int(rng, 1, 4) / 2 }),
      text: (n) =>
        `ארגז של ${n.mass} ק״ג עומד במעלית משא. המעלית מתחילה לעלות בתאוצה של ${n.a} מטר לשנייה בריבוע. באיזה כוח הרצפה דוחפת את הארגז? (g = ${G})`,
      unit: 'ניוטון',
      answer: (n) => normalInElevator(n.mass, n.a),
      hint: () => 'הרצפה צריכה גם להחזיק את הארגז וגם להאיץ אותו למעלה.',
      solution: (n) => [
        { text: 'כדי להחזיק את הארגז צריך כוח ששווה למשקל.', math: `W = ${n.mass} · ${G} = ${weight(n.mass)} N` },
        { text: 'כדי להאיץ אותו צריך עוד כוח.', math: `m · a = ${n.mass} · ${n.a} = ${n.mass * n.a} N` },
        { text: 'מחברים.', math: `N = ${weight(n.mass)} + ${n.mass * n.a} = ${normalInElevator(n.mass, n.a)} N` },
      ],
      mistakes: (n) => [
        { value: weight(n.mass), explain: 'זה הנורמל כשהמעלית עומדת. כאן היא מאיצה, וצריך עוד כוח.' },
        { value: normalInElevator(n.mass, -n.a), explain: 'החסרת במקום לחבר. זה מתאים למעלית שמאיצה כלפי מטה.' },
        { value: n.mass * n.a, explain: 'זה רק הכוח שמאיץ. הרצפה צריכה גם להחזיק את הארגז.' },
      ],
      scene: rideScene,
    }),
    template<Ride>({
      id: 'newton-5-scale',
      difficulty: 'hard',
      numbers: (rng) => ({ mass: int(rng, 40, 90, 5), a: int(rng, 1, 5) / 2 }),
      text: (n) =>
        `אדם שמסתו ${n.mass} ק״ג עומד על מאזניים בתוך מעלית. כשהמעלית מתחילה לעלות, המאזניים מראים ${f(normalInElevator(n.mass, n.a))} ניוטון. מה תאוצת המעלית? (g = ${G})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => normalInElevator(n.mass, n.a) / n.mass - G,
      hint: () => 'כמה היו המאזניים מראים בעמידה? ההפרש הוא הכוח שמאיץ.',
      solution: (n) => {
        const extra = normalInElevator(n.mass, n.a) - weight(n.mass)
        return [
          { text: 'המשקל הרגיל.', math: `W = ${n.mass} · ${G} = ${weight(n.mass)} N` },
          { text: 'הכוח שנשאר ומאיץ.', math: `ΣF = ${f(normalInElevator(n.mass, n.a))} − ${weight(n.mass)} = ${f(extra)} N` },
          { text: 'לפי החוק השני, מחלקים במסה.', math: `a = ${f(extra)} / ${n.mass} = ${f(n.a)} m/s²` },
        ]
      },
      mistakes: (n) => [
        {
          value: normalInElevator(n.mass, n.a) / n.mass,
          explain: 'חילקת את כל הנורמל. קודם מחסרים את המשקל, כי רק מה שנשאר מאיץ.',
        },
        { value: normalInElevator(n.mass, n.a) - weight(n.mass), explain: 'זה הכוח שמאיץ. נשאר לחלק אותו במסה.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'אדם על מאזניים במעלית שמאיצה למעלה',
          front: scales,
          move: { kind: 'up', a: n.a },
          bodies: [
            {
              text: '',
              look: 'person',
              forces: [
                { to: 'down', size: n.mass * 10, text: 'mg' },
                { to: 'up', size: normalInElevator(n.mass, n.a), text: `N = ${f(normalInElevator(n.mass, n.a))}` },
              ],
            },
          ],
        }),
    }),
  ],
}
