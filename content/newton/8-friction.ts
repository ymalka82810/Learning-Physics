import { BLUE } from '../../src/engine/scene'
import { forcesScene, moveScene } from '../../src/engine/scenes'
import { acceleration, frictionForce, G, weight } from '../../src/physics/dynamics'
import { brakingDistance, distanceWithAcceleration } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Drag = { mass: number; mu: number }
type Pull = Drag & { a: number }
type Slide = { v: number; mu: number }

const pull = (n: Pull) => n.mass * n.a + frictionForce(n.mu, n.mass)
const slideDistance = (n: Slide) => brakingDistance(n.v, n.mu * G)

export const friction: Subtopic = {
  id: 'newton-8',
  title: 'חיכוך',
  lesson: {
    idea: [
      'קל להחליק ארגז על קרח וקשה לגרור אותו על שטיח. ההבדל הוא החיכוך, שתמיד פועל נגד ההחלקה.',
      'גודל החיכוך תלוי בשני דברים: כמה המשטחים מחוספסים, וכמה חזק הם נלחצים זה לזה.',
    ],
    formulas: [
      { math: 'f = μ · N', text: 'כוח החיכוך בזמן החלקה' },
      { math: 'a = (F − f) / m', text: 'התאוצה: מה שנשאר מהכוח אחרי החיכוך, חלקי המסה' },
    ],
    symbols: [
      { sign: 'f', meaning: 'כוח החיכוך', unit: 'ניוטון' },
      { sign: 'μ', meaning: 'מקדם החיכוך (קוראים לו ״מיו״). קטן בקרח וגדול בשטיח, בלי יחידות', unit: '' },
      { sign: 'N', meaning: 'הנורמל. על רצפה ישרה הוא שווה למשקל', unit: 'ניוטון' },
      { sign: 'F', meaning: 'הכוח המושך', unit: 'ניוטון' },
      { sign: 'm', meaning: 'המסה', unit: 'קילוגרם' },
      { sign: 'a', meaning: 'התאוצה', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'הארגז כבד פי 2', result: 'הוא נלחץ אל הרצפה חזק יותר, והחיכוך גדל פי 2.' },
      { change: 'שופכים מים על הרצפה', result: 'מקדם החיכוך קטן, והארגז מחליק בקלות רבה יותר.' },
      { change: 'מניחים את הארגז על צד אחר', result: 'החיכוך לא משתנה. שטח המגע לא מופיע בנוסחה.' },
      { change: 'מכונית בולמת בהחלקה', result: 'המסה מתקזזת: משאית ומכונית יעצרו באותו מרחק, אם המהירות והמקדם זהים.' },
    ],
    explore: explorer({
      inputs: {
        mu: { name: 'מקדם החיכוך', unit: '', min: 0, max: 1, step: 0.1, start: 0.2 },
        m: { name: 'המסה', unit: 'ק״ג', min: 1, max: 20, step: 1, start: 5 },
      },
      result: { name: 'כוח החיכוך', unit: 'ניוטון', value: (n) => frictionForce(n.mu, n.m) },
      math: (n) => `f = ${f(n.mu)} · ${n.m} · ${G} = ${f(frictionForce(n.mu, n.m))} N`,
    }),
  },
  templates: [
    template<Drag>({
      id: 'newton-8-force',
      difficulty: 'easy',
      numbers: (rng) => ({ mass: int(rng, 20, 80, 5), mu: int(rng, 2, 6) / 10 }),
      text: (n) =>
        `מזיזים ארון של ${n.mass} ק״ג על רצפה ישרה. מקדם החיכוך בין הארון לרצפה הוא ${n.mu}. מה כוח החיכוך בזמן שהארון מחליק? (g = ${G})`,
      unit: 'ניוטון',
      answer: (n) => frictionForce(n.mu, n.mass),
      hint: () => 'קודם מוצאים את הנורמל. על רצפה ישרה הוא שווה למשקל.',
      solution: (n) => [
        { text: 'הנורמל שווה למשקל.', math: `N = ${n.mass} · ${G} = ${weight(n.mass)} N` },
        { text: 'כופלים במקדם החיכוך.', math: `f = ${n.mu} · ${weight(n.mass)} = ${f(frictionForce(n.mu, n.mass))} N` },
      ],
      mistakes: (n) => [
        { value: n.mu * n.mass, explain: 'כפלת במסה. הנורמל הוא כוח, וצריך לכפול גם ב־10.' },
        { value: weight(n.mass), explain: 'זה הנורמל. נשאר לכפול במקדם החיכוך.' },
      ],
      scene: () =>
        forcesScene({
          label: 'ארון נדחף על הרצפה, והחיכוך מתנגד',
          move: { kind: 'along', a: 1 },
          bodies: [
            {
              text: 'ארון',
              look: 'cupboard',
              forces: [
                { to: 'right', size: 1.3, text: 'F', color: BLUE },
                { to: 'left', size: 1, text: 'f' },
              ],
            },
          ],
        }),
    }),
    template<Pull>({
      id: 'newton-8-acceleration',
      difficulty: 'medium',
      numbers: (rng) => ({ mass: int(rng, 5, 30, 5), mu: int(rng, 1, 5) / 10, a: int(rng, 1, 5) }),
      text: (n) =>
        `גוררים ארגז של ${n.mass} ק״ג על רצפת מחסן בכוח אופקי של ${f(pull(n))} ניוטון. הארגז כבר בתנועה, ומקדם החיכוך הוא ${n.mu}. מה התאוצה שלו? (g = ${G})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => acceleration(pull(n) - frictionForce(n.mu, n.mass), n.mass),
      hint: () => 'חלק מהכוח הולך על החיכוך. רק מה שנשאר מאיץ.',
      solution: (n) => [
        { text: 'כוח החיכוך.', math: `f = ${n.mu} · ${n.mass} · ${G} = ${f(frictionForce(n.mu, n.mass))} N` },
        { text: 'מה שנשאר מהכוח.', math: `ΣF = ${f(pull(n))} − ${f(frictionForce(n.mu, n.mass))} = ${n.mass * n.a} N` },
        { text: 'מחלקים במסה.', math: `a = ${n.mass * n.a} / ${n.mass} = ${n.a} m/s²` },
      ],
      mistakes: (n) => [
        { value: pull(n) / n.mass, explain: 'שכחת את החיכוך. צריך להחסיר אותו לפני שמחלקים במסה.' },
        { value: (pull(n) + frictionForce(n.mu, n.mass)) / n.mass, explain: 'החיכוך פועל נגד התנועה, ולכן מחסרים אותו.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'ארגז נגרר ימינה, והחיכוך פועל שמאלה',
          helper: 'pull',
          move: { kind: 'along', a: n.a },
          bodies: [
            {
              text: `${n.mass} kg`,
              forces: [
                { to: 'right', size: pull(n), text: `${f(pull(n))} N` },
                { to: 'left', size: frictionForce(n.mu, n.mass), text: 'f = ?', color: '#0a5cbd' },
              ],
            },
          ],
        }),
    }),
    template<Slide>({
      id: 'newton-8-skid',
      difficulty: 'hard',
      numbers: (rng) => ({ v: int(rng, 10, 16, 2), mu: pick(rng, [0.2, 0.25, 0.4, 0.5]) }),
      text: (n) =>
        `מכונית נוסעת במהירות ${n.v} מטר לשנייה. הנהג בולם בפתאומיות, הגלגלים ננעלים והמכונית מחליקה עד שהיא נעצרת. מקדם החיכוך עם הכביש הוא ${n.mu}. מה מרחק ההחלקה? (g = ${G})`,
      unit: 'מטר',
      answer: slideDistance,
      hint: () => 'רק החיכוך עוצר את המכונית. מצאו את התאוצה שהוא נותן, ותראו שהמסה מצטמצמת.',
      solution: (n) => [
        { text: 'החיכוך מאט את המכונית, והמסה מצטמצמת.', math: `a = μ · g = ${n.mu} · ${G} = ${f(n.mu * G)} m/s²` },
        {
          text: 'מציבים בנוסחת מרחק הבלימה.',
          math: `Δx = ${n.v}² / (2 · ${f(n.mu * G)}) = ${f(slideDistance(n))} m`,
        },
      ],
      mistakes: (n) => [
        { value: n.v ** 2 / (n.mu * G), explain: 'שכחת את ה־2 שבמכנה של נוסחת הבלימה.' },
        { value: n.v ** 2 / (2 * n.mu), explain: 'השתמשת במקדם כאילו הוא התאוצה. צריך לכפול אותו ב־10.' },
        { value: n.v / (n.mu * G), explain: 'זה הזמן עד העצירה. השאלה היא על המרחק.' },
      ],
      scene: (n) =>
        moveScene({
          who: 'car',
          forces: () => [{ to: 'left', size: 1, text: 'f', color: '#b4232a' }],
          label: 'מכונית מחליקה עד עצירה',
          duration: n.v / (n.mu * G),
          meters: slideDistance(n),
          position: (t) => distanceWithAcceleration({ speed: n.v, acceleration: -n.mu * G, time: t }),
          speed: (t) => n.v - n.mu * G * t,
          reveal: 0.35,
        }),
    }),
  ],
}
