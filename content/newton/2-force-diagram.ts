import type { ThingName } from '../../src/engine/things'
import { beside, truckBed } from '../decor'
import { forcesScene, type Force } from '../../src/engine/scenes'
import { G, weight } from '../../src/physics/dynamics'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Case = { story: number; mass: number }
type Lift = { mass: number; up: number }
type Push = Lift & { down: number }

const BLUE = '#0a5cbd'

/** בכל מקרה: מה קורה, והכוחות שפועלים */
const cases: { text: (mass: number) => string; names: string[]; forces: Force['to'][]; hanging?: boolean; helper?: 'push' | 'pull'; look?: ThingName }[] = [
  {
    text: (m) => `ארגז של ${m} ק״ג מונח על רצפת המחסן, ואף אחד לא נוגע בו.`,
    names: ['משקל', 'נורמל'],
    forces: ['down', 'up'],
  },
  {
    text: (m) => `מנורה של ${m} ק״ג תלויה מהתקרה על כבל.`,
    names: ['משקל', 'מתיחות הכבל'],
    forces: ['down', 'up'],
    hanging: true,
    look: 'lamp',
  },
  {
    text: (m) => `דוחפים ארגז של ${m} ק״ג אופקית על רצפה חלקה לגמרי, בלי חיכוך.`,
    names: ['משקל', 'נורמל', 'הדחיפה'],
    forces: ['down', 'up', 'right'],
    helper: 'push',
  },
  {
    text: (m) => `גוררים ארגז של ${m} ק״ג בחבל אופקי על רצפה מחוספסת.`,
    names: ['משקל', 'נורמל', 'מתיחות החבל', 'חיכוך'],
    forces: ['down', 'up', 'right', 'left'],
    helper: 'pull',
  },
]
const names = { down: 'mg', up: 'N', right: 'F', left: 'f' }

export const forceDiagram: Subtopic = {
  id: 'newton-2',
  title: 'תרשים כוחות',
  lesson: {
    idea: [
      'לפני שמחשבים, מציירים: הגוף באמצע, וחץ לכל כוח שפועל עליו. זה מונע את רוב הטעויות.',
      'שאלו שתי שאלות. מה נוגע בגוף? כל דבר שנוגע יכול להפעיל כוח. ומה פועל בלי מגע? כמעט תמיד רק המשקל.',
    ],
    formulas: [
      { math: 'W = m · g', text: 'המשקל, תמיד כלפי מטה' },
      { math: 'N + F↑ = W + F↓', text: 'גוף שלא זז למעלה או למטה: מה שדוחף מעלה שווה למה שדוחף מטה' },
    ],
    symbols: [
      { sign: 'W', meaning: 'המשקל', unit: 'ניוטון' },
      { sign: 'm', meaning: 'המסה', unit: 'קילוגרם' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
      { sign: 'N', meaning: 'הנורמל, הכוח שבו הרצפה דוחפת בחזרה', unit: 'ניוטון' },
      { sign: 'F↑, F↓', meaning: 'כוחות נוספים, למעלה או למטה', unit: 'ניוטון' },
    ],
    changes: [
      { change: 'מישהו מרים קצת את הארגז', result: 'הנורמל קטן, כי הרצפה צריכה להחזיק פחות.' },
      { change: 'מישהו נשען על הארגז', result: 'הנורמל גדל, כי הרצפה מחזיקה גם אותו.' },
      { change: 'מרימים בכוח ששווה למשקל', result: 'הנורמל מתאפס, והארגז עומד להתנתק מהרצפה.' },
    ],
    explore: explorer({
      inputs: {
        m: { name: 'המסה', unit: 'ק״ג', min: 10, max: 50, step: 5, start: 20 },
        u: { name: 'מרימים בכוח', unit: 'ניוטון', min: 0, max: 100, step: 10, start: 0 },
        d: { name: 'נשענים בכוח', unit: 'ניוטון', min: 0, max: 100, step: 10, start: 0 },
      },
      result: { name: 'הנורמל', unit: 'ניוטון', value: (n) => weight(n.m) + n.d - n.u },
      math: (n) => `N = ${n.m} · ${G} + ${n.d} − ${n.u} = ${weight(n.m) + n.d - n.u} N`,
    }),
  },
  templates: [
    template<Case>({
      id: 'newton-2-count',
      difficulty: 'easy',
      numbers: (rng) => ({ story: int(rng, 0, cases.length - 1), mass: int(rng, 2, 12) }),
      text: (n) => `${cases[n.story]!.text(n.mass)} כמה כוחות פועלים על הגוף?`,
      unit: 'כוחות',
      answer: (n) => cases[n.story]!.forces.length,
      hint: () => 'התחילו מהמשקל. אחר כך עברו על כל דבר שנוגע בגוף, ושאלו אם הוא דוחף או מושך.',
      solution: (n) => {
        const list = cases[n.story]!.names
        return [
          ...list.map((name, i) => ({ text: `כוח ${i + 1}: ${name}.` })),
          { text: 'סופרים.', math: `${list.map(() => 1).join(' + ')} = ${list.length} כוחות` },
        ]
      },
      mistakes: (n) => {
        const count = cases[n.story]!.forces.length
        return [
          { value: count - 1, explain: 'חסר כוח אחד. זכרתם גם את המשקל וגם את מה שמחזיק את הגוף?' },
          { value: count + 1, explain: 'יש כוח אחד יותר מדי. לכל כוח צריך להיות מישהו שמפעיל אותו.' },
        ]
      },
      scene: (n) => {
        const one = cases[n.story]!
        return forcesScene({
          label: 'גוף, ואחרי שעונים גם הכוחות שפועלים עליו',
          hanging: one.hanging,
          helper: one.helper,
          move: one.helper && { kind: 'along', a: 2 },
          bodies: [
            {
              text: `${n.mass} kg`,
              look: one.look,
              forces: one.forces.map((to) => ({
                to,
                size: 1,
                text: one.hanging && to === 'up' ? 'T' : names[to],
                color: to === 'up' || to === 'left' ? BLUE : undefined,
                late: true,
              })),
            },
          ],
        })
      },
    }),
    template<Lift>({
      id: 'newton-2-lift',
      difficulty: 'medium',
      numbers: (rng) => {
        const mass = int(rng, 10, 40, 5)
        return { mass, up: int(rng, 20, mass * G - 20, 10) }
      },
      text: (n) =>
        `מזוודה של ${n.mass} ק״ג עומדת על הרצפה. אתם מושכים את הידית למעלה בכוח של ${n.up} ניוטון, והיא עדיין לא מתרוממת. באיזה כוח הרצפה דוחפת אותה למעלה? (g = ${G})`,
      unit: 'ניוטון',
      answer: (n) => weight(n.mass) - n.up,
      hint: () => 'המזוודה לא זזה, ולכן הכוחות למעלה שווים יחד למשקל. אתם כבר מחזיקים חלק ממנו.',
      solution: (n) => [
        { text: 'מחשבים את המשקל.', math: `W = ${n.mass} · ${G} = ${weight(n.mass)} N` },
        { text: 'הרצפה מחזיקה את מה שנשאר.', math: `N = ${weight(n.mass)} − ${n.up} = ${weight(n.mass) - n.up} N` },
      ],
      mistakes: (n) => [
        { value: weight(n.mass), explain: 'זה המשקל כולו. חלק ממנו כבר מוחזק על ידי היד שלכם.' },
        { value: weight(n.mass) + n.up, explain: 'המשיכה היא כלפי מעלה ועוזרת לרצפה, ולכן מחסרים אותה.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'מזוודה על הרצפה: משקל למטה, ומשיכה ונורמל למעלה',
          decor: (c, at) => { truckBed(c, at); beside(['person', -62])(c, at) },
          bodies: [
            {
              text: `${n.mass} kg`,
              look: 'suitcase',
              forces: [
                { to: 'down', size: weight(n.mass), text: 'W' },
                { to: 'up', size: weight(n.mass) - n.up, text: `N = ${weight(n.mass) - n.up} N`, color: BLUE, shift: -14, late: true },
                { to: 'up', size: n.up, text: `${n.up} N`, shift: 14 },
              ],
            },
          ],
        }),
    }),
    template<Push>({
      id: 'newton-2-push-and-lift',
      difficulty: 'hard',
      numbers: (rng) => {
        const mass = int(rng, 15, 40, 5)
        return { mass, up: int(rng, 30, 100, 10), down: int(rng, 20, 90, 10) }
      },
      text: (n) =>
        `ארגז של ${n.mass} ק״ג נמצא על רצפת משאית. עובד אחד נשען עליו בכוח של ${n.down} ניוטון כלפי מטה, ועובדת אחרת מושכת אותו בחבל כלפי מעלה בכוח של ${n.up} ניוטון. הארגז לא זז. מה הנורמל שמפעילה הרצפה? (g = ${G})`,
      unit: 'ניוטון',
      answer: (n) => weight(n.mass) + n.down - n.up,
      hint: () => 'רשמו מה דוחף למטה ומה דוחף למעלה. שני הצדדים שווים.',
      solution: (n) => [
        { text: 'כל מה שדוחף למטה: המשקל וההישענות.', math: `${n.mass} · ${G} + ${n.down} = ${weight(n.mass) + n.down} N` },
        {
          text: 'למעלה עוזר החבל, והרצפה משלימה את השאר.',
          math: `N = ${weight(n.mass) + n.down} − ${n.up} = ${weight(n.mass) + n.down - n.up} N`,
        },
      ],
      mistakes: (n) => [
        { value: weight(n.mass), explain: 'הנורמל שווה למשקל רק כשאין עוד כוחות למעלה או למטה.' },
        { value: weight(n.mass) - n.down + n.up, explain: 'התבלבלו הכיוונים. ההישענות מכבידה על הרצפה, והחבל מקל עליה.' },
        { value: weight(n.mass) + n.down + n.up, explain: 'החבל מושך למעלה, ולכן הוא מקטין את הנורמל.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'ארגז על משאית, שעובד אחד לוחץ ועובדת מושכת',
          decor: (c, at) => { truckBed(c, at); beside(['worker', -64], ['worker', 44])(c, at) },
          bodies: [
            {
              text: 'ארגז',
              forces: [
                { to: 'down', size: n.mass * 10, text: 'mg', shift: -12 },
                { to: 'down', size: n.down, text: `${n.down} N`, shift: 12 },
                { to: 'up', size: n.up, text: `${n.up} N`, shift: -12 },
                { to: 'up', size: n.mass * 10 + n.down - n.up, text: 'N', shift: 12, late: true },
              ],
            },
          ],
        }),
    }),
  ],
}
