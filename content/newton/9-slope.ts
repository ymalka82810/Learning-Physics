import { forcesScene } from '../../src/engine/scenes'
import { G, slopeAcceleration, weight } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Slope = { mass: number; angle: number; sin: number; cos: number }
type Rough = Slope & { mu: number }

/** זוויות עם סינוס וקוסינוס נוחים. ב־37 וב־53 אלה ערכים מעוגלים, כמקובל. */
const slope = (rng: Rng) =>
  pick(rng, [
    { angle: 17, sin: 0.3, cos: 0.96 },
    { angle: 24, sin: 0.4, cos: 0.91 },
    { angle: 30, sin: 0.5, cos: 0.87 },
    { angle: 37, sin: 0.6, cos: 0.8 },
  ])
const along = (n: Slope) => weight(n.mass) * n.sin

const scene = (n: Slope, kind: 'smooth' | 'held' | 'rough', look?: 'sledder' | 'fridge') =>
  forcesScene({
    label: `גוף על מדרון בזווית ${n.angle} מעלות`,
    angle: n.angle,
    move: kind === 'held' ? undefined : { kind: 'along', a: kind === 'rough' ? 2 : G * n.sin },
    bodies: [
      {
        look,
        text: '',
        forces: [
          { to: 'down', size: 1, text: 'mg' },
          { to: 'up', size: n.cos, text: 'N', color: '#0a5cbd' },
          ...(kind === 'held' ? [{ to: 'left', size: n.sin, text: 'F = ?' } as const] : []),
          ...(kind === 'rough' ? [{ to: 'left', size: 0.5, text: 'f', color: '#0a5cbd' } as const] : []),
        ],
      },
    ],
  })

const sine = (degrees: number) => Math.sin((degrees * Math.PI) / 180)

export const inclinedPlane: Subtopic = {
  id: 'newton-9',
  title: 'מישור משופע',
  lesson: {
    idea: [
      'במגלשה המשקל מושך אתכם ישר למטה, אבל המגלשה לא נותנת לכם לעבור דרכה. לכן רק חלק מהמשקל מושך לאורך המדרון.',
      'ככל שהמדרון תלול יותר, החלק הזה גדול יותר. על רצפה ישרה הוא אפס, ובקיר אנכי הוא כל המשקל.',
    ],
    formulas: [
      { math: 'F = m · g · sinθ', text: 'החלק של המשקל שמושך במורד המדרון' },
      { math: 'a = g · sinθ', text: 'התאוצה במדרון חלק. המסה לא משנה' },
      { math: 'a = g · (sinθ − μ · cosθ)', text: 'התאוצה כשיש חיכוך' },
    ],
    symbols: [
      { sign: 'θ', meaning: 'זווית המדרון (קוראים לה ״תטא״)', unit: 'מעלות' },
      { sign: 'F', meaning: 'הכוח במורד המדרון', unit: 'ניוטון' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
      { sign: 'μ', meaning: 'מקדם החיכוך, בלי יחידות', unit: '' },
      { sign: 'a', meaning: 'התאוצה במורד המדרון', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'המדרון תלול יותר', result: 'הכוח במורד גדל, והגוף מאיץ יותר.' },
      { change: 'הגוף כבד יותר', result: 'במדרון חלק התאוצה לא משתנה. מושכים אותו חזק יותר, אבל גם קשה יותר להאיץ אותו.' },
      { change: 'מוסיפים חיכוך', result: 'התאוצה קטנה. אם החיכוך מספיק גדול, הגוף לא יחליק בכלל.' },
    ],
    explore: explorer({
      inputs: {
        q: { name: 'זווית המדרון', unit: 'מעלות', min: 0, max: 90, step: 5, start: 30 },
        m: { name: 'המסה', unit: 'ק״ג', min: 1, max: 50, step: 1, start: 10 },
      },
      result: { name: 'הכוח במורד המדרון', unit: 'ניוטון', value: (n) => weight(n.m) * sine(n.q) },
      math: (n) => `F = ${n.m} · ${G} · ${f(sine(n.q))} = ${f(weight(n.m) * sine(n.q))} N`,
    }),
  },
  templates: [
    template<Slope>({
      id: 'newton-9-smooth',
      difficulty: 'easy',
      numbers: (rng) => ({ ...slope(rng), mass: int(rng, 20, 60, 5) }),
      text: (n) =>
        `ילדה עם מזחלת, ${n.mass} ק״ג יחד, מחליקה במדרון שלג חלק בזווית ${n.angle} מעלות. מה התאוצה שלה? (g = ${G}, sin ${n.angle}° = ${n.sin})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => slopeAcceleration({ sin: n.sin, cos: n.cos }),
      hint: () => 'אין חיכוך. שימו לב שהמסה מצטמצמת, ואין בה צורך.',
      solution: (n) => [{ text: 'במדרון חלק התאוצה תלויה רק בזווית.', math: `a = ${G} · ${n.sin} = ${f(G * n.sin)} m/s²` }],
      mistakes: (n) => [
        { value: G, explain: 'זו התאוצה בנפילה חופשית. במדרון רק חלק מהמשקל מושך למטה.' },
        { value: along(n), explain: 'זה הכוח במורד המדרון. חלקו אותו במסה.' },
        { value: G * n.cos, explain: 'השתמשת בקוסינוס. במורד המדרון פועל החלק עם הסינוס.' },
      ],
      scene: (n) => scene(n, 'smooth', 'sledder'),
    }),
    template<Slope>({
      id: 'newton-9-hold',
      difficulty: 'medium',
      numbers: (rng) => ({ ...slope(rng), mass: int(rng, 40, 90, 5) }),
      text: (n) =>
        `פורקים מקרר של ${n.mass} ק״ג ממשאית, על רמפה חלקה בזווית ${n.angle} מעלות. באיזה כוח לאורך הרמפה צריך להחזיק אותו כדי שלא יחליק? (g = ${G}, sin ${n.angle}° = ${n.sin})`,
      unit: 'ניוטון',
      answer: along,
      hint: () => 'כדי שהמקרר יעמוד במקום, צריך להחזיק בדיוק נגד החלק של המשקל שמושך במורד.',
      solution: (n) => [
        { text: 'המשקל.', math: `W = ${n.mass} · ${G} = ${weight(n.mass)} N` },
        { text: 'החלק שמושך במורד הרמפה.', math: `F = ${weight(n.mass)} · ${n.sin} = ${f(along(n))} N` },
      ],
      mistakes: (n) => [
        { value: weight(n.mass), explain: 'זה כל המשקל. הרמפה עצמה מחזיקה חלק ממנו.' },
        { value: weight(n.mass) * n.cos, explain: 'זה הנורמל, מה שהרמפה מחזיקה. במורד פועל החלק עם הסינוס.' },
      ],
      scene: (n) => scene(n, 'held', 'fridge'),
    }),
    template<Rough>({
      id: 'newton-9-rough',
      difficulty: 'hard',
      numbers: (rng) => ({
        ...pick(rng, [
          { angle: 37, sin: 0.6, cos: 0.8, mu: 0.25 },
          { angle: 37, sin: 0.6, cos: 0.8, mu: 0.5 },
          { angle: 53, sin: 0.8, cos: 0.6, mu: 0.25 },
          { angle: 53, sin: 0.8, cos: 0.6, mu: 0.5 },
        ]),
        mass: int(rng, 5, 60, 5),
      }),
      text: (n) =>
        `ארגז של ${n.mass} ק״ג השתחרר ומחליק במורד רמפה בזווית ${n.angle} מעלות. מקדם החיכוך הוא ${n.mu}. מה התאוצה שלו? (g = ${G}, sin ${n.angle}° = ${n.sin}, cos ${n.angle}° = ${n.cos})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => slopeAcceleration({ sin: n.sin, cos: n.cos, coefficient: n.mu }),
      hint: () => 'במורד מושך החלק עם הסינוס, והחיכוך מתנגד. במדרון הנורמל קטן מהמשקל, ולכן מופיע בו הקוסינוס.',
      solution: (n) => [
        { text: 'מה שמושך במורד, לכל קילוגרם.', math: `${G} · ${n.sin} = ${f(G * n.sin)} m/s²` },
        { text: 'מה שהחיכוך מוריד, לכל קילוגרם.', math: `${n.mu} · ${G} · ${n.cos} = ${f(n.mu * G * n.cos)} m/s²` },
        {
          text: 'מחסרים. המסה הצטמצמה.',
          math: `a = ${f(G * n.sin)} − ${f(n.mu * G * n.cos)} = ${f(slopeAcceleration({ sin: n.sin, cos: n.cos, coefficient: n.mu }))} m/s²`,
        },
      ],
      mistakes: (n) => [
        { value: G * n.sin, explain: 'זו התאוצה במדרון חלק. כאן יש גם חיכוך.' },
        { value: G * (n.sin - n.mu), explain: 'השתמשת בכל המשקל בתור הנורמל. במדרון הנורמל קטן יותר, וכופלים בקוסינוס.' },
        { value: G * (n.sin + n.mu * n.cos), explain: 'החיכוך מתנגד להחלקה, ולכן מחסרים אותו.' },
      ],
      scene: (n) => scene(n, 'rough'),
    }),
  ],
}
