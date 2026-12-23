import { arrow, BLUE, drawLandscape, label, RED, ruler, type Scene } from '../../src/engine/scene'
import { drawSled } from '../../src/engine/vehicles'
import { acceleration, pullForStart } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Simple = { mass: number; force: number }
type Resisted = { mass: number; force: number; resistance: number }
type Start = { mass: number; speed: number; time: number; resistance: number }

function simple(rng: Rng): Simple {
  const mass = int(rng, 2, 12)
  return { mass, force: mass * int(rng, 2, 6) }
}

function resisted(rng: Rng): Resisted {
  const mass = int(rng, 4, 20, 2)
  const resistance = int(rng, 5, 30, 5)
  return { mass, resistance, force: mass * int(rng, 1, 5) + resistance }
}

function start(rng: Rng): Start {
  const time = int(rng, 2, 6)
  return { mass: int(rng, 20, 60, 10), time, speed: time * int(rng, 1, Math.min(4, Math.floor(12 / time))), resistance: int(rng, 20, 80, 20) }
}

/** כשהכוח המושך הוא התשובה, pullUnknown מציג במקומו F כדי שהציור לא יגלה אותה. */
function sledScene(input: { mass: number; pull: number; resistance?: number; pullUnknown?: boolean }): Scene {
  const { mass, pull, resistance = 0, pullUnknown = false } = input
  const a = acceleration(pull - resistance, mass)
  const duration = 4
  const meters = (a * duration * duration) / 2
  return {
    duration,
    revealUntil: duration * 0.4,
    label: 'מזחלת מטען נמשכת על קרח ומאיצה',
    draw(c, { w, h, t, skins }) {
      const ground = h - 46
      const start = 74
      const scale = (w - start - 110) / meters
      drawLandscape(c, w, h, ground)
      c.fillStyle = '#e8f6fb'
      c.fillRect(0, ground - 3, w, 9)
      const x = start + ((a * t * t) / 2) * scale
      drawSled(c, { x, ground, skins })
      label(c, `${mass} kg`, x, ground - 46)
      // כשהכוח לא ידוע, גם אורך החץ לא מגלה אותו
      const longest = pullUnknown ? pull : Math.max(pull, resistance)
      const back = pullUnknown ? 40 : Math.max(12, (62 * resistance) / longest)
      arrow(c, x + 24, ground - 23, x + 24 + (62 * pull) / longest, ground - 23, RED)
      label(c, pullUnknown ? 'F = ?' : `${f(pull)} N`, x + 56, ground - 34, RED)
      if (resistance > 0) {
        arrow(c, x - 23, ground - 23, x - 23 - back, ground - 23, BLUE)
        label(c, `${resistance} N`, x - 48, ground - 34, BLUE)
      }
      ruler(c, { x0: start, pxPerMeter: scale, meters, y: ground + 7 })
    },
  }
}

export const secondLaw: Subtopic = {
  id: 'newton-4',
  title: 'החוק השני',
  lesson: {
    idea: [
      'עגלת קניות ריקה מאיצה בדחיפה קלה. אותה דחיפה על עגלה מלאה כמעט לא מזיזה אותה.',
      'החוק השני אומר בדיוק את זה: ככל שדוחפים חזק יותר מאיצים יותר, וככל שהגוף כבד יותר מאיצים פחות.',
    ],
    formulas: [
      { math: 'ΣF = m · a', text: 'שקול הכוחות שווה למסה כפול התאוצה' },
      { math: 'a = ΣF / m', text: 'אותה נוסחה, כשמחפשים את התאוצה' },
    ],
    symbols: [
      { sign: 'ΣF', meaning: 'שקול הכוחות, כל הכוחות יחד', unit: 'ניוטון' },
      { sign: 'm', meaning: 'המסה', unit: 'קילוגרם' },
      { sign: 'a', meaning: 'התאוצה', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'דוחפים פי 2 יותר חזק', result: 'התאוצה גדלה פי 2.' },
      { change: 'הגוף כבד פי 2', result: 'התאוצה קטנה פי 2.' },
      { change: 'מוסיפים כוח שמתנגד', result: 'קודם מחסרים אותו. רק מה שנשאר מאיץ את הגוף.' },
    ],
    explore: explorer({
      inputs: {
        F: { name: 'הכוח המושך', unit: 'ניוטון', min: 10, max: 100, step: 5, start: 20 },
        r: { name: 'כוח שמתנגד', unit: 'ניוטון', min: 0, max: 10, step: 1, start: 0 },
        m: { name: 'המסה', unit: 'ק״ג', min: 1, max: 20, step: 1, start: 4 },
      },
      result: { name: 'התאוצה', unit: 'מטר לשנייה בריבוע', value: (n) => acceleration(n.F - n.r, n.m) },
      math: (n) => `a = (${n.F} − ${n.r}) / ${n.m} = ${f(acceleration(n.F - n.r, n.m))} m/s²`,
    }),
  },
  templates: [
    template<Simple>({
      id: 'newton-4-acceleration',
      difficulty: 'easy',
      numbers: simple,
      text: (n) =>
        `מזחלת מטען שמסתה ${n.mass} ק״ג נמצאת על קרח חלק, בלי חיכוך. מושכים אותה בכוח אופקי של ${n.force} ניוטון. מה התאוצה שלה?`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => acceleration(n.force, n.mass),
      hint: () => 'החוק השני קושר בין כוח, מסה ותאוצה: F = m · a. מה נתון ומה חסר?',
      solution: (n) => [
        { text: 'הכוח השקול שווה לכוח המושך, כי אין חיכוך.', math: `F = ${n.force} N` },
        { text: 'מחלקים את הכוח במסה.', math: `a = ${n.force} / ${n.mass} = ${f(n.force / n.mass)} m/s²` },
      ],
      mistakes: (n) => [
        { value: n.force * n.mass, explain: 'כפלת במקום לחלק. מסה גדולה יותר מקטינה את התאוצה.' },
        { value: n.mass / n.force, explain: 'חילקת הפוך. התאוצה היא הכוח חלקי המסה.' },
      ],
      scene: (n) => sledScene({ mass: n.mass, pull: n.force }),
    }),
    template<Resisted>({
      id: 'newton-4-net-force',
      difficulty: 'medium',
      numbers: resisted,
      text: (n) =>
        `מושכים מזחלת שמסתה ${n.mass} ק״ג בכוח אופקי של ${n.force} ניוטון. כוח התנגדות של ${n.resistance} ניוטון פועל נגד התנועה. מה התאוצה שלה?`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => acceleration(n.force - n.resistance, n.mass),
      hint: () => 'בחוק השני משתמשים בכוח השקול. שני הכוחות פועלים בכיוונים מנוגדים.',
      solution: (n) => [
        {
          text: 'מוצאים את הכוח השקול.',
          math: `${n.force} − ${n.resistance} = ${n.force - n.resistance} N`,
        },
        {
          text: 'מחלקים את הכוח השקול במסה.',
          math: `a = ${n.force - n.resistance} / ${n.mass} = ${f((n.force - n.resistance) / n.mass)} m/s²`,
        },
      ],
      mistakes: (n) => [
        { value: n.force / n.mass, explain: 'השתמשת רק בכוח המושך. צריך להחסיר קודם את כוח ההתנגדות.' },
        {
          value: (n.force + n.resistance) / n.mass,
          explain: 'חיברת את הכוחות, אבל הם פועלים בכיוונים מנוגדים ולכן מחסרים.',
        },
      ],
      scene: (n) => sledScene({ mass: n.mass, pull: n.force, resistance: n.resistance }),
    }),
    template<Start>({
      id: 'newton-4-pull',
      difficulty: 'hard',
      numbers: start,
      text: (n) =>
        `מזחלת שמסתה ${n.mass} ק״ג עומדת במקום. היא צריכה להגיע למהירות ${n.speed} מטר לשנייה בתוך ${n.time} שניות, וכוח התנגדות של ${n.resistance} ניוטון פועל נגד התנועה. באיזה כוח אופקי קבוע צריך למשוך אותה?`,
      unit: 'ניוטון',
      answer: (n) => pullForStart(n),
      hint: () => 'התחילו מהתאוצה הדרושה: בכמה גדלה המהירות בכל שנייה?',
      solution: (n) => {
        const a = n.speed / n.time
        return [
          { text: 'מוצאים את התאוצה הדרושה.', math: `a = ${n.speed} / ${n.time} = ${f(a)} m/s²` },
          { text: 'מוצאים את הכוח השקול לפי החוק השני.', math: `${n.mass} · ${f(a)} = ${f(n.mass * a)} N` },
          {
            text: 'הכוח המושך צריך גם להתגבר על ההתנגדות, ולכן מוסיפים אותה.',
            math: `F = ${f(n.mass * a)} + ${n.resistance} = ${f(pullForStart(n))} N`,
          },
        ]
      },
      mistakes: (n) => [
        {
          value: (n.mass * n.speed) / n.time,
          explain: 'זה הכוח השקול. הכוח המושך גדול ממנו, כי הוא מתגבר גם על ההתנגדות.',
        },
        {
          value: n.mass * n.speed + n.resistance,
          explain: 'השתמשת במהירות במקום בתאוצה. צריך קודם לחלק את המהירות בזמן.',
        },
      ],
      scene: (n) => sledScene({ mass: n.mass, pull: pullForStart(n), resistance: n.resistance, pullUnknown: true }),
    }),
  ],
}
