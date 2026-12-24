import { drawThing } from '../../src/engine/things'
import { flightScene } from '../../src/engine/scenes'
import { G } from '../../src/physics/dynamics'
import { fallDistance, fallSpeed, fallTime, landingSpeed, throwRange } from '../../src/physics/flight'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Throw = { v0: number; h: number }

const launch = (rng: Rng): Throw => ({ v0: int(rng, 3, 12), h: fallDistance(int(rng, 1, 3)) })
const scene = (n: Throw, shown: Partial<Parameters<typeof flightScene>[0]>) =>
  flightScene({ label: 'חבילה נזרקת אופקית ממצוק ונופלת בחצי פרבולה', from: n.h, across: n.v0, duration: fallTime(n.h), ...shown })

/** מהירויות אופקית ואנכית שנותנות יחד מספר שלם */
const LANDINGS = [
  { v0: 24, down: 10 },
  { v0: 15, down: 20 },
  { v0: 21, down: 20 },
  { v0: 16, down: 30 },
  { v0: 12, down: 16 },
  { v0: 10, down: 24 },
  { v0: 15, down: 36 },
]

export const horizontalThrow: Subtopic = {
  id: 'fall-3',
  title: 'זריקה אופקית',
  lesson: {
    idea: [
      'כדור מתגלגל מקצה השולחן. הוא ממשיך קדימה, ובאותו זמן נופל. יחד יוצאת חצי פרבולה.',
      'הסוד: אלה שתי תנועות נפרדות. קדימה, מהירות קבועה. למטה, נפילה חופשית רגילה. מה שמחבר ביניהן הוא הזמן.',
      'לכן כדור שנזרק קדימה וכדור שנשמט מאותו גובה פוגעים בקרקע באותו רגע.',
    ],
    formulas: [
      { math: 'h = (g · t²) / 2', text: 'למטה: נפילה חופשית. מכאן מוצאים את הזמן' },
      { math: 't = √(2 · h / g)', text: 'אותה נוסחה, כשמחפשים את הזמן' },
      { math: 'Δx = v₀ · t', text: 'קדימה: מהירות קבועה' },
      { math: 'v = √(v₀² + (g · t)²)', text: 'המהירות בפגיעה: מחברים את שני הכיוונים כמו במשולש ישר זווית' },
    ],
    symbols: [
      { sign: 'v₀', meaning: 'מהירות הזריקה, קדימה', unit: 'מטר לשנייה' },
      { sign: 'h', meaning: 'הגובה שממנו זורקים', unit: 'מטר' },
      { sign: 't', meaning: 'הזמן באוויר', unit: 'שניות' },
      { sign: 'Δx', meaning: 'המרחק האופקי עד הפגיעה', unit: 'מטר' },
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
      { sign: 'v', meaning: 'גודל המהירות בפגיעה', unit: 'מטר לשנייה' },
    ],
    changes: [
      { change: 'זורקים פי 2 יותר מהר', result: 'המרחק גדל פי 2. הזמן באוויר לא משתנה.' },
      { change: 'זורקים מגובה גדול פי 4', result: 'הזמן באוויר גדל רק פי 2, ולכן גם המרחק.' },
      { change: 'הגוף כבד יותר', result: 'שום דבר לא משתנה, כמו בכל נפילה חופשית.' },
    ],
    explore: explorer({
      inputs: {
        v0: { name: 'מהירות הזריקה', unit: 'מטר לשנייה', min: 0, max: 30, step: 1, start: 10 },
        h: { name: 'הגובה', unit: 'מטר', min: 5, max: 125, step: 5, start: 20 },
      },
      result: { name: 'המרחק עד הפגיעה', unit: 'מטר', value: (n) => throwRange(n.v0, n.h) },
      math: (n) => `Δx = ${n.v0} · √(2 · ${n.h} / ${G}) = ${f(throwRange(n.v0, n.h))} m`,
    }),
  },
  templates: [
    template<Throw>({
      id: 'fall-3-time',
      difficulty: 'easy',
      numbers: launch,
      text: (n) =>
        `כדור מתגלגל מקצה גג שטוח בגובה ${n.h} מטר, במהירות אופקית של ${n.v0} מטר לשנייה. כמה זמן הוא באוויר? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'שניות',
      answer: (n) => fallTime(n.h),
      hint: () => 'יש כאן נתון מיותר. מה קובע מתי הכדור יפגע בקרקע, המהירות קדימה או הגובה?',
      solution: (n) => [
        { text: 'המהירות קדימה לא משפיעה על הנפילה. מסתכלים רק על הגובה.', math: `${n.h} = (${G} · t²) / 2` },
        { text: 'מוצאים את הזמן.', math: `t = √(2 · ${n.h} / ${G}) = ${f(fallTime(n.h))} s` },
      ],
      mistakes: (n) => [
        { value: (2 * n.h) / G, explain: 'זה הזמן בריבוע. נשאר להוציא שורש.' },
        { value: n.h / n.v0, explain: 'חילקת את הגובה במהירות האופקית. היא מקדמת את הכדור קדימה, ולא למטה.' },
        { value: n.h / G, explain: 'חילקת את הגובה בתאוצה. בנפילה הדרך גדלה בריבוע הזמן.' },
      ],
      scene: (n) => scene(n, { height: `${n.h} m`, look: 'ball', start: 'roof', label: 'כדור מתגלגל מקצה גג שטוח של בית' }),
    }),
    template<Throw>({
      id: 'fall-3-range',
      difficulty: 'medium',
      numbers: launch,
      text: (n) =>
        `זורקים חבילה אופקית מראש מצוק בגובה ${n.h} מטר, במהירות ${n.v0} מטר לשנייה. באיזה מרחק מרגלי המצוק היא נוחתת? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר',
      answer: (n) => throwRange(n.v0, n.h),
      hint: () => 'שני שלבים: מהגובה מוצאים את הזמן, ומהזמן את המרחק.',
      solution: (n) => [
        { text: 'למטה: נפילה חופשית. מוצאים את הזמן.', math: `t = √(2 · ${n.h} / ${G}) = ${f(fallTime(n.h))} s` },
        { text: 'קדימה: מהירות קבועה באותו זמן.', math: `Δx = ${n.v0} · ${f(fallTime(n.h))} = ${f(throwRange(n.v0, n.h))} m` },
      ],
      mistakes: (n) => [
        { value: (n.v0 * 2 * n.h) / G, explain: 'שכחת להוציא שורש כשחישבת את הזמן.' },
        { value: n.v0, explain: 'זה המרחק בשנייה אחת. צריך לכפול בזמן שהחבילה באוויר.' },
        { value: fallTime(n.h), explain: 'זה הזמן באוויר. נשאר למצוא כמה החבילה מתקדמת בו.' },
        { value: n.v0 * n.h, explain: 'כפלת את המהירות בגובה. כופלים אותה בזמן.' },
      ],
      scene: (n) => scene(n, { height: `${n.h} m`, range: 'Δx = ?', look: 'parcel', label: 'חבילה נזרקת מהמצוק אל הצוות',
        decor: (c, { land, ground, skins }) => drawThing(c, 'person', land - 6, ground, skins) }),
    }),
    template<Throw>({
      id: 'fall-3-aim',
      difficulty: 'hard',
      numbers: launch,
      text: (n) =>
        `מגג בגובה ${n.h} מטר זורקים תיק אופקית, והוא צריך לנחות על מזרן במרחק ${n.v0 * fallTime(n.h)} מטר מהבניין. באיזו מהירות צריך לזרוק? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר לשנייה',
      answer: (n) => n.v0,
      hint: () => 'כמה זמן יש לתיק עד שהוא פוגע בקרקע? בזמן הזה הוא חייב לעבור את כל המרחק.',
      solution: (n) => [
        { text: 'הזמן באוויר, לפי הגובה.', math: `t = √(2 · ${n.h} / ${G}) = ${f(fallTime(n.h))} s` },
        {
          text: 'המהירות שעוברת את המרחק בזמן הזה.',
          math: `v₀ = ${f(n.v0 * fallTime(n.h))} / ${f(fallTime(n.h))} = ${n.v0} m/s`,
        },
      ],
      mistakes: (n) => [
        { value: fallSpeed(n.h), explain: 'זו המהירות כלפי מטה בפגיעה. שואלים על המהירות קדימה.' },
        { value: n.v0 * fallTime(n.h) ** 2, explain: 'כפלת את המרחק בזמן. מהירות היא מרחק חלקי זמן.' },
        { value: n.v0 / fallTime(n.h), explain: 'שכחת להוציא שורש כשחישבת את הזמן.' },
      ],
      scene: (n) => scene(n, { height: `${n.h} m`, range: `${f(n.v0 * fallTime(n.h))} m`, look: 'bag', start: 'roof', label: 'תיק נזרק מגג אל מזרן',
        decor: (c, { land, ground, skins }) => drawThing(c, 'mattress', land - 8, ground, skins) }),
    }),
    template<Throw>({
      id: 'fall-3-impact',
      difficulty: 'challenge',
      numbers: (rng) => {
        const { v0, down } = pick(rng, LANDINGS)
        return { v0, h: fallDistance(down / G) }
      },
      text: (n) =>
        `רחפן טס אופקית במהירות ${n.v0} מטר לשנייה בגובה ${n.h} מטר, ומשחרר חבילה. מה גודל המהירות של החבילה כשהיא פוגעת בקרקע? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר לשנייה',
      answer: (n) => landingSpeed(n.v0, n.h),
      hint: () => 'ברגע הפגיעה יש לחבילה מהירות קדימה וגם מהירות למטה. הן ניצבות זו לזו, ולכן משתמשים בפיתגורס.',
      solution: (n) => [
        { text: 'המהירות קדימה לא השתנתה.', math: `v₀ = ${n.v0} m/s` },
        { text: 'המהירות למטה, כמו בנפילה חופשית.', math: `√(2 · ${G} · ${n.h}) = ${f(fallSpeed(n.h))} m/s` },
        {
          text: 'מחברים לפי פיתגורס.',
          math: `v = √(${n.v0}² + ${f(fallSpeed(n.h))}²) = ${f(landingSpeed(n.v0, n.h))} m/s`,
        },
      ],
      mistakes: (n) => [
        { value: n.v0 + fallSpeed(n.h), explain: 'שתי המהירויות בכיוונים שונים, ולכן לא מחברים אותן כמו מספרים. משתמשים בפיתגורס.' },
        { value: fallSpeed(n.h), explain: 'זו רק המהירות כלפי מטה. החבילה גם מתקדמת קדימה.' },
        { value: n.v0, explain: 'זו רק המהירות קדימה. בזמן הנפילה נוספה מהירות כלפי מטה.' },
      ],
      scene: (n) => scene(n, { height: `${n.h} m`, drone: true, look: 'parcel', label: 'רחפן טס אופקית ומשחרר חבילה' }),
    }),
  ],
}
