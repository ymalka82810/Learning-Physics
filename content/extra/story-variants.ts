import { drawThing } from '../../src/engine/things'
import { along } from '../decor'
import { graphScene, moveScene } from '../../src/engine/scenes'
import {
  areaUnder,
  averageSpeed,
  brakingDistance,
  distanceWithAcceleration,
  positionWithTopSpeed,
  timeWithTopSpeed,
  toMetersPerSecond,
} from '../../src/physics/kinematics'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { part } from '../section'
import { extraQuestion } from './question'
import { sideBySide } from './velocity'

/*
 * שלבים במפה: וריאציות על שאלות התרגול בסגנון הספר. אותם עקרונות, מצב אחר ושאלה אחרת.
 * כמו כל שלב, הם מופיעים גם בתרגול, ולכן הפתיח והסעיפים מנוסחים בלי העלילה, והיא כתובה רק ב־event.
 */

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const nice = (value: number) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-6
const fromRest = (a: number, t: number) => distanceWithAcceleration({ acceleration: a, time: t })

type Pace = { v: number; d: number; m: number }
const paceMinutes = (n: Pace) => (n.d * 1000) / n.v / 60
const paceLeft = (n: Pace) => n.d - (n.v * n.m * 60) / 1000

const pace = extraQuestion<Pace>({
  subtopicId: 'velocity-2',
  id: 'velocity-2-pace',
  title: 'השליח על האופניים',
  event: 'שליח על אופניים יוצא לתחנה עם סוללות לקשר. המוקד שואל מתי לחכות לו.',
  win: 'הסוללות הגיעו בזמן.',
  fail: 'חיכיתם לשליח בזמן הלא נכון, והקשר נשאר בלי סוללות.',
  difficulty: 'medium',
  numbers: (rng) => {
    for (;;) {
      const n = { v: pick(rng, [5, 10, 15]), d: pick(rng, [6, 9, 12, 18]), m: pick(rng, [4, 5, 8]) }
      if (Number.isInteger(paceMinutes(n)) && n.m < paceMinutes(n) && nice(paceLeft(n))) return n
    }
  },
  intro: (n) => `רוכב אופניים רוכב בקו ישר במהירות קבועה של ${n.v} מטר לשנייה, לאורך ${n.d} ק״מ.`,
  parts: [
    part<Pace>({ weight: 2, unit: 'קמ״ש', sign: 'km/h', sym: 'u', got: 'המהירות בקמ״ש:', ask: () => 'מה מהירותו בקמ״ש?', answer: (n) => n.v * 3.6,
      hint: 'בשעה 3600 שניות, ובקילומטר 1000 מטר.', how: 'כופלים ב־3.6.', math: (n) => `u = ${n.v} · 3.6`,
      mistakes: (n) => [{ value: n.v / 3.6, explain: 'חילקת. ממטר לשנייה לקמ״ש כופלים.' }] }),
    part<Pace>({ weight: 2, unit: 'דקות', sign: 'min', sym: 't', got: 'זמן הרכיבה:', ask: () => 'כמה דקות נמשכת כל הרכיבה?', answer: paceMinutes,
      hint: 'עוברים למטרים, מוצאים שניות, ואז דקות.', how: 'דרך חלקי מהירות, וחלקי 60.', math: (n) => `t = (${n.d * 1000} / ${n.v}) / 60` }),
    part<Pace>({ weight: 3, unit: 'ק״מ', sign: 'km', sym: 'x', got: 'מה שנשאר:', ask: (n) => `כמה קילומטרים נשארו לו אחרי ${n.m} דקות רכיבה?`, answer: paceLeft,
      hint: 'כמה כבר עבר? מורידים מכל הדרך.', how: 'כל הדרך פחות מה שעבר.', math: (n) => `x = ${n.d} − (${n.v} · ${n.m * 60}) / 1000`,
      mistakes: (n) => [{ value: (n.v * n.m * 60) / 1000, explain: 'זו הדרך שכבר עבר. שאלו כמה נשאר.' }] }),
  ],
  scene: (n) =>
    moveScene({ who: 'bike', label: 'רוכב אופניים מתקדם בקו ישר בקצב קבוע', duration: paceMinutes(n) * 60, meters: n.d * 1000, position: (t) => n.v * t }),
})

type Equal = { v1: number; v2: number; d: number }
const equalTime = (n: Equal) => n.d / n.v1 + n.d / n.v2

const equal = extraQuestion<Equal>({
  subtopicId: 'velocity-2',
  id: 'velocity-2-equal',
  title: 'הלוך מהר, חזור לאט',
  event: 'הסיור רץ עד הגשר לבדוק אם הוא שלם, וחוזר בהליכה. חישוב המהירות הממוצעת מטעה כאן.',
  win: 'לא התפתיתם לממוצע, והסיור חזר כשציפיתם לו.',
  fail: 'ממוצע של שתי מהירויות, והסיור עדיין בדרך.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [v1, v2] = pick(rng, [[6, 3], [6, 2], [12, 4]] as const)
    return { v1, v2, d: int(rng, 120, 600, 120) }
  },
  intro: (n) => `רץ עובר ${n.d} מטר במהירות ${n.v1} מטר לשנייה, וחוזר באותה דרך במהירות ${n.v2} מטר לשנייה.`,
  parts: [
    part<Equal>({ weight: 3, ...SECOND, sym: 't', got: 'כל הזמן:', ask: () => 'כמה זמן נמשכים ההלוך והחזור יחד?', answer: equalTime,
      hint: 'כל כיוון לחוד: דרך חלקי מהירות.', how: 'מחברים את שני הזמנים.', math: (n) => `t = ${n.d / n.v1} + ${n.d / n.v2}` }),
    part<Equal>({ weight: 4, ...SPEED, sym: 'u', uses: ['t'], got: 'המהירות הממוצעת:', ask: () => 'מהי המהירות הממוצעת לאורך כל הדרך (הדרך הכוללת חלקי הזמן הכולל)?', answer: (n) => averageSpeed([{ distance: n.d, time: n.d / n.v1 }, { distance: n.d, time: n.d / n.v2 }]),
      hint: 'כל הדרך כוללת הלוך וגם חזור.', how: 'כל הדרך חלקי כל הזמן.', math: (n) => `u = ${2 * n.d} / ${f(equalTime(n))}`,
      mistakes: (n) => [{ value: (n.v1 + n.v2) / 2, explain: 'הרץ בילה יותר זמן בקטע האיטי, ולכן הממוצע קטן מזה.' }] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'person',
      label: 'אדם רץ קדימה וחוזר לאט',
      decor: along(['bridge', n.d, 30]),
      duration: equalTime(n),
      meters: n.d,
      position: (t) => (t <= n.d / n.v1 ? n.v1 * t : n.d - n.v2 * (t - n.d / n.v1)),
    }),
})

type Tree = { kmh: number; a: number; d: number }
const treeSpeed = (n: Tree) => toMetersPerSecond(n.kmh)
const treeLeft = (n: Tree) => n.d - brakingDistance(treeSpeed(n), n.a)

const tree = extraQuestion<Tree>({
  subtopicId: 'velocity-5',
  id: 'velocity-5-tree',
  title: 'בלימת חירום לפני העץ',
  event: 'עץ קרס על הכביש, ונהג הסיור בולם. כמה מקום יישאר לו?',
  win: 'הנהג נעצר בזמן, והזהרתם את השיירה.',
  fail: 'ההערכה שגויה, והסיור כמעט פגע בעץ.',
  difficulty: 'medium',
  numbers: (rng) => {
    const [kmh, a] = pick(rng, [[54, 5], [72, 4], [72, 5], [90, 5], [108, 6], [108, 5]] as const)
    return { kmh, a, d: brakingDistance(toMetersPerSecond(kmh), a) + int(rng, 10, 40, 5) }
  },
  intro: (n) => `מכונית נוסעת ${n.kmh} קמ״ש, ובמרחק ${f(n.d)} מטר ממנה שוכב עץ. הנהג בולם מיד בתאוטה של ${n.a} מטר לשנייה בריבוע.`,
  parts: [
    part<Tree>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות:', ask: () => 'מה המהירות במטר לשנייה?', answer: treeSpeed,
      hint: 'מחלקים ב־3.6.', how: 'מחלקים ב־3.6.', math: (n) => `v = ${n.kmh} / 3.6` }),
    part<Tree>({ weight: 2, ...SECOND, sym: 't', uses: ['v'], got: 'זמן הבלימה:', ask: () => 'כמה זמן נמשכת הבלימה?', answer: (n) => treeSpeed(n) / n.a,
      hint: 'כמה פעמים צריך להוריד את התאוטה של שנייה אחת?', how: 'מהירות חלקי תאוטה.', math: (n) => `t = ${treeSpeed(n)} / ${n.a}` }),
    part<Tree>({ weight: 3, ...METER, sym: 'x', uses: ['v'], got: 'המרחק שנשאר:', ask: () => 'כמה מטרים יישארו בין המכונית לעץ כשתיעצר?', answer: treeLeft,
      hint: 'קודם דרך הבלימה.', how: 'המרחק פחות דרך הבלימה.', math: (n) => `x = ${f(n.d)} − ${f(brakingDistance(treeSpeed(n), n.a))}`,
      mistakes: (n) => [{ value: brakingDistance(treeSpeed(n), n.a), explain: 'זו דרך הבלימה. שאלו כמה נשאר עד העץ.' }] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'car',
      label: 'מכונית בולמת לפני עץ ששוכב על הכביש',
      decor: along(['fallen', n.d, 34]),
      duration: treeSpeed(n) / n.a,
      meters: n.d,
      position: (t) => distanceWithAcceleration({ speed: treeSpeed(n), acceleration: -n.a, time: t }),
    }),
})

type Trip = { v: number; t1: number; t2: number; t3: number }
const tripPoints = (n: Trip): [number, number][] => [[0, 0], [n.t1, n.v], [n.t1 + n.t2, n.v], [n.t1 + n.t2 + n.t3, 0]]
const tripTime = (n: Trip) => n.t1 + n.t2 + n.t3
const tripAverage = (n: Trip) => areaUnder(tripPoints(n)) / tripTime(n)

const ambulance = extraQuestion<Trip>({
  subtopicId: 'velocity-6',
  id: 'velocity-6-ambulance',
  title: 'הנסיעה של האמבולנס',
  event: 'האמבולנס מדווח לקשר גרף של הנסיעה האחרונה שלו. מה אפשר לגלות ממנו?',
  win: 'שחזרתם את כל הנסיעה מהגרף.',
  fail: 'הגרף לא פוענח, ואי אפשר לתכנן את הנסיעה הבאה.',
  difficulty: 'hard',
  numbers: (rng) => {
    for (;;) {
      const n = { v: pick(rng, [10, 12, 16, 20]), t1: pick(rng, [4, 5, 8]), t2: int(rng, 10, 30, 5), t3: pick(rng, [4, 5, 8]) }
      if (nice(n.v / n.t3) && nice(tripAverage(n))) return n
    }
  },
  intro: (n) =>
    `הגרף מתאר אמבולנס: הוא יוצא ממנוחה, מגיע ל־${n.v} מטר לשנייה אחרי ${n.t1} שניות, נוסע כך עד ${n.t1 + n.t2} שניות, ובולם עד עצירה בזמן ${tripTime(n)} שניות.`,
  parts: [
    part<Trip>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוטה:', ask: () => 'מה גודל התאוטה בזמן הבלימה?', answer: (n) => n.v / n.t3,
      hint: 'שיפוע הקטע האחרון.', how: 'שינוי המהירות חלקי זמן הבלימה.', math: (n) => `a = ${n.v} / ${n.t3}`,
      mistakes: (n) => [{ value: n.v / tripTime(n), explain: 'בלימה נמשכת רק בקטע האחרון, לא כל הזמן.' }] }),
    part<Trip>({ weight: 3, ...METER, sym: 'Δx', got: 'כל הדרך:', ask: () => 'מה כל הדרך שהאמבולנס עבר?', answer: (n) => areaUnder(tripPoints(n)),
      hint: 'השטח מתחת לגרף: משולש, מלבן ומשולש.', how: 'מחברים את שלושת השטחים.', math: (n) => `Δx = (${n.v} · ${n.t1}) / 2 + ${n.v} · ${n.t2} + (${n.v} · ${n.t3}) / 2` }),
    part<Trip>({ weight: 4, ...SPEED, sym: 'v̄', uses: ['Δx'], got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת בכל הנסיעה?', answer: tripAverage,
      hint: 'כל הדרך חלקי כל הזמן.', how: 'כל הדרך חלקי כל הזמן.', math: (n) => `v̄ = ${areaUnder(tripPoints(n))} / ${tripTime(n)}`,
      mistakes: (n) => [{ value: n.v, explain: 'בהאצה ובבלימה הוא נסע לאט יותר מהמהירות הגבוהה.' }] }),
  ],
  scene: (n) => graphScene({ label: 'אמבולנס, והגרף של המהירות שלו', value: 'v [m/s]', area: true, points: tripPoints(n), rider: 'ambulance' }),
})

type Cover = { a: number; t1: number; t2: number }

const cover = extraQuestion<Cover>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-cover',
  title: 'עלייה למחסה',
  event: 'טיפות ראשונות. מכונית הציוד יוצאת ממנוחה לעבר מחסה בקטע ישר.',
  win: 'חישבתם נכון, והמכונית תחת גג.',
  fail: 'המכונית עוד לא הגיעה, והציוד נרטב.',
  difficulty: 'hard',
  numbers: (rng) => ({ a: pick(rng, [2, 4]), t1: int(rng, 4, 6), t2: pick(rng, [8, 10, 12]) }),
  intro: (n) => `מכונית יוצאת ממנוחה ומאיצה בקו ישר בתאוצה קבועה של ${n.a} מטר לשנייה בריבוע.`,
  parts: [
    part<Cover>({ weight: 3, ...METER, sym: 'x₁', got: 'הדרך בהתחלה:', ask: (n) => `איזו דרך תעבור ב־${n.t1} השניות הראשונות?`, answer: (n) => fromRest(n.a, n.t1),
      hint: 'יוצאים ממנוחה.', how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `x₁ = (${n.a} · ${n.t1}²) / 2` }),
    part<Cover>({ weight: 3, ...SPEED, sym: 'v₁', got: 'המהירות אז:', ask: (n) => `מה תהיה מהירותה אחרי ${seconds(n.t1)}?`, answer: (n) => n.a * n.t1,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v₁ = ${n.a} · ${n.t1}` }),
    part<Cover>({ weight: 4, ...SECOND, sym: 't', got: 'הזמן למהירות:', ask: (n) => `אחרי כמה זמן מהיציאה מהירותה תהיה ${n.a * n.t2} מטר לשנייה?`, answer: (n) => n.t2,
      hint: 'מבודדים את הזמן.', how: 'מהירות חלקי תאוצה.', math: (n) => `t = ${n.a * n.t2} / ${n.a}` }),
    part<Cover>({ weight: 4, ...METER, sym: 'x₂', uses: ['t'], got: 'הדרך עד אז:', ask: (n) => `באיזה מרחק מנקודת היציאה תהיה המכונית ברגע שמהירותה ${n.a * n.t2} מטר לשנייה?`, answer: (n) => fromRest(n.a, n.t2),
      hint: 'אותה נוסחה, עם הזמן שמצאתם.', how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `x₂ = (${n.a} · ${n.t2}²) / 2`,
      mistakes: (n) => [{ value: n.a * n.t2 * n.t2, explain: 'חסר החצי. המכונית לא נסעה כל הזמן במהירות הסופית.' }] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'car', label: 'מכונית מאיצה ממנוחה אל מחסה', duration: n.t2, meters: fromRest(n.a, n.t2), position: (t) => fromRest(n.a, t),
      // המחסה בסוף הדרך, והמכונית נעצרת מתחת לגג שלו
      decor: (c, { x, ground }) => {
        const end = x(fromRest(n.a, n.t2))
        c.fillStyle = '#8a6a45'
        for (const post of [end - 70, end + 6]) c.fillRect(post, ground - 46, 5, 46)
        c.fillStyle = '#b4533a'
        c.beginPath()
        c.moveTo(end - 80, ground - 44)
        c.lineTo(end - 32, ground - 66)
        c.lineTo(end + 20, ground - 44)
        c.fill()
      },
    }),
})

type Third = { v0: number; a: number }
const inSecond = (n: Third, k: number) => n.v0 + n.a * (k - 0.5)

const third = extraQuestion<Third>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-third',
  title: 'כמה מהר היא מאיצה?',
  event: 'חיישן רושם כמה עברה מכונית ההצלה בשנייה אחת בלבד, ואתם כבר יודעים באיזו מהירות התחילה.',
  win: 'גיליתם את התאוצה, ואת מה שיקרה בהמשך.',
  fail: 'מהחיישן לא הצלחתם להסיק דבר.',
  difficulty: 'hard',
  numbers: (rng) => ({ v0: int(rng, 5, 12), a: pick(rng, [2, 4, 6]) }),
  intro: (n) => `רכב נוסע במהירות ${n.v0} מטר לשנייה, ומתחיל להאיץ בתאוצה קבועה. בשנייה השלישית של ההאצה הוא עובר ${inSecond(n, 3)} מטר.`,
  parts: [
    part<Third>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה של הרכב?', answer: (n) => n.a,
      hint: 'המהירות הממוצעת בשנייה השלישית היא המהירות בזמן 2.5 שניות.', how: 'ההפרש מהמהירות ההתחלתית, חלקי 2.5 שניות.', math: (n) => `a = (${inSecond(n, 3)} − ${n.v0}) / 2.5`,
      mistakes: (n) => [{ value: (inSecond(n, 3) - n.v0) / 3, explain: 'אמצע השנייה השלישית הוא 2.5, לא 3.' }] }),
    part<Third>({ weight: 4, ...METER, sym: 'x', uses: ['a'], got: 'הדרך בשנייה השישית:', ask: () => 'איזו דרך יעבור בשנייה השישית של ההאצה?', answer: (n) => inSecond(n, 6),
      hint: 'אמצע השנייה השישית הוא בזמן 5.5.', how: 'המהירות באמצע השנייה, כפול שנייה אחת.', math: (n) => `x = ${n.v0} + ${n.a} · 5.5`,
      mistakes: (n) => [{ value: distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: 6 }), explain: 'זו כל הדרך בשש שניות, ולא רק השנייה השישית.' }] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'car',
      label: 'מכונית נוסעת ומאיצה',
      duration: 6,
      meters: distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: 6 }),
      position: (t) => distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: t }),
    }),
})

type Must = { v: number; r: number; t: number }
const mustX = (n: Must) => n.v * (n.r + n.t)
const mustA = (n: Must) => (2 * mustX(n)) / n.t ** 2

const must = extraQuestion<Must>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-must',
  title: 'לתפוס את המשאית',
  event: 'משאית אספקה עברה את הצומת בלי לראות אתכם. מכונית יוצאת אחריה, ויש לה זמן מוגבל.',
  win: 'השגתם את המשאית בזמן.',
  fail: 'המשאית נעלמה לפני שהשגתם אותה.',
  difficulty: 'hard',
  numbers: (rng) => {
    for (;;) {
      const n = { v: pick(rng, [10, 15, 20]), r: int(rng, 2, 5), t: pick(rng, [8, 10, 12, 15, 20]) }
      if (nice(mustA(n)) && mustA(n) <= 5) return n
    }
  },
  intro: (n) =>
    `משאית עוברת צומת במהירות קבועה של ${n.v} מטר לשנייה. מכונית יוצאת מהצומת ממנוחה ${seconds(n.r)} אחר כך, וצריכה להשיג את המשאית בתוך ${n.t} שניות מרגע יציאתה.`,
  parts: [
    part<Must>({ weight: 3, ...METER, sym: 'x₀', got: 'היתרון של המשאית:', ask: () => 'כמה מטרים כבר עברה המשאית כשהמכונית יוצאת?', answer: (n) => n.v * n.r,
      hint: 'המהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `x₀ = ${n.v} · ${n.r}` }),
    part<Must>({ weight: 4, ...METER, sym: 'x', uses: ['x₀'], got: 'מקום ההשגה:', ask: (n) => `איפה תהיה המשאית ${n.t} שניות אחרי שהמכונית יצאה?`, answer: mustX,
      hint: 'היתרון ועוד מה שתעבור מאז.', how: 'מהירות כפול כל הזמן שעבר.', math: (n) => `x = ${n.v} · (${n.r} + ${n.t})`,
      mistakes: (n) => [{ value: n.v * n.t, explain: 'המשאית יצאה קודם, ויש לה יתרון.' }] }),
    part<Must>({ weight: 4, ...ACCEL, sym: 'a', uses: ['x'], got: 'התאוצה הדרושה:', ask: () => 'איזו תאוצה קבועה צריכה המכונית כדי להשיג אותה בדיוק אז?', answer: mustA,
      hint: 'המכונית צריכה לעבור את אותו מרחק מאפס.', how: 'מ־x = a·t²/2 מבודדים את התאוצה.', math: (n) => `a = (2 · ${mustX(n)}) / ${n.t ** 2}` }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'משאית עוברת צומת, ומכונית יוצאת אחריה',
      decor: (c, { x, ground, skins }) => drawThing(c, 'junction', x(0), ground, skins),
      duration: n.t,
      meters: mustX(n),
      first: (t) => fromRest(mustA(n), t),
      second: (t) => n.v * (n.r + t),
    }),
})

export type Race = { d: number; a1: number; top1: number; a2: number; top2: number }
const time1 = (n: Race) => timeWithTopSpeed({ acceleration: n.a1, top: n.top1, distance: n.d })
const time2 = (n: Race) => timeWithTopSpeed({ acceleration: n.a2, top: n.top2, distance: n.d })
const handicap = (n: Race) => time2(n) - time1(n)

const headstart = extraQuestion<Race>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-headstart',
  title: 'מרוץ הוגן',
  event: 'שני נהגים מתווכחים מי ייקח את הציוד. אתם מציעים מרוץ, עם יתרון זמן לאיטי.',
  win: 'שניהם סיימו יחד, והוויכוח נגמר.',
  fail: 'היתרון לא היה הוגן, והוויכוח נמשך.',
  difficulty: 'challenge',
  numbers: (rng) => {
    for (;;) {
      const n = { d: pick(rng, [800, 1000, 1200]), a1: pick(rng, [4, 5]), top1: 40, a2: pick(rng, [2, 2.5]), top2: 50 }
      if (handicap(n) > 0 && nice(time1(n)) && nice(time2(n)) && nice(handicap(n))) return n
    }
  },
  intro: (n) =>
    `למרוץ של ${n.d} מטר: מכונית א מאיצה ממנוחה ב־${n.a1} מטר לשנייה בריבוע עד ${n.top1} מטר לשנייה, ומכונית ב ב־${n.a2} עד ${n.top2}. כל אחת ממשיכה אחר כך במהירות המרבית שלה.`,
  parts: [
    part<Race>({ weight: 3, ...SECOND, sym: 't₁', got: 'הזמן של א:', ask: () => 'כמה זמן לוקח למכונית א?', answer: time1,
      hint: 'האצה, ואז מהירות קבועה.', how: 'זמן ההאצה, ועוד השאר חלקי המהירות המרבית.', math: (n) => `t₁ = ${f(n.top1 / n.a1)} + (${n.d} − ${f(brakingDistance(n.top1, n.a1))}) / ${n.top1}` }),
    part<Race>({ weight: 3, ...SECOND, sym: 't₂', got: 'הזמן של ב:', ask: () => 'כמה זמן לוקח למכונית ב?', answer: time2,
      hint: 'אותו חישוב.', how: 'זמן ההאצה, ועוד השאר חלקי המהירות המרבית.', math: (n) => `t₂ = ${f(n.top2 / n.a2)} + (${n.d} − ${f(brakingDistance(n.top2, n.a2))}) / ${n.top2}` }),
    part<Race>({ weight: 4, ...SECOND, sym: 't', uses: ['t₁', 't₂'], got: 'היתרון:', ask: () => 'כמה שניות לפני מכונית א צריכה לצאת מכונית ב, כדי שיגיעו יחד?', answer: handicap,
      hint: 'ההפרש בין הזמנים.', how: 'מחסרים.', math: (n) => `t = ${f(time2(n))} − ${f(time1(n))}` }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'שתי מכוניות במרוץ',
      decor: (c, { x, ground, skins }) => drawThing(c, 'finish', x(1000), ground, skins),
      twoCars: true,
      duration: time2(n),
      meters: n.d,
      first: (t) => positionWithTopSpeed({ acceleration: n.a1, top: n.top1, time: t }),
      second: (t) => positionWithTopSpeed({ acceleration: n.a2, top: n.top2, time: t }),
    }),
})

export const storyVariants = [pace, equal, tree, ambulance, cover, third, must, headstart]
