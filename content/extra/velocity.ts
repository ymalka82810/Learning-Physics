import { drawLandscape, INK, label, ruler, type Scene } from '../../src/engine/scene'
import { graphScene, moveScene } from '../../src/engine/scenes'
import { drawThing, type ThingName } from '../../src/engine/things'
import { CAR_LENGTH, drawBus, drawCar, drawTruck } from '../../src/engine/vehicles'
import {
  areaUnder,
  averageSpeed,
  brakingDistance,
  distanceWithAcceleration,
  positionWithTopSpeed,
  timeWithTopSpeed,
  toMetersPerSecond,
} from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { part } from '../section'
import { extraQuestion } from './question'

/*
 * שאלות תרגול בלבד, בסגנון פרק ״תנועה בקו ישר״ של ספר הקורס, בניסוח ובמספרים משלנו. הן לא במפת הסיפור.
 * רמה א בספר היא אצלנו קלה ובינונית, ורמה ב היא קשה ומאתגרת. רמה ג לא נדרשת מהתלמידים.
 */

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const nice = (value: number) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-6

/** שני כלי רכב שיוצאים מאותו קו ונוסעים ימינה: מכונית ומשאית (או אוטובוס), או שתי מכוניות שמסומנות א ו־ב */
export function sideBySide(o: { label: string; duration: number; meters: number; first: (t: number) => number; second: (t: number) => number; twoCars?: boolean; bus?: boolean; chaser?: ThingName; decor?: (c: CanvasRenderingContext2D, at: { w: number; ground: number; x: (meter: number) => number; skins: Parameters<Scene['draw']>[1]['skins'] }) => void }): Scene {
  return {
    duration: o.duration,
    revealUntil: o.duration * 0.35,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 46
      const margin = CAR_LENGTH + 30
      const scale = (w - margin - 30) / o.meters
      drawLandscape(c, w, h, ground)
      c.fillStyle = INK
      c.fillRect(0, ground - 52, w, 2)
      o.decor?.(c, { w, ground, x: (meter) => margin + meter * scale, skins })
      if (o.chaser) drawThing(c, o.chaser, margin + o.first(t) * scale - CAR_LENGTH / 2, ground - 52, skins)
      else drawCar(c, { x: margin + o.first(t) * scale, ground: ground - 52, skins })
      ;(o.twoCars ? drawCar : o.bus ? drawBus : drawTruck)(c, { x: margin + o.second(t) * scale, ground, skins })
      if (o.twoCars) {
        label(c, 'א', 12, ground - 64, INK)
        label(c, 'ב', 12, ground - 12, INK)
      }
      ruler(c, { x0: margin, pxPerMeter: scale, meters: o.meters, y: ground + 6 })
    },
  }
}

/* ---------- רמה א בספר: בינונית אצלנו ---------- */

type Walker = { kmh: number; minutes: number; after: number }
const walkerSpeed = (n: Walker) => toMetersPerSecond(n.kmh)

const walker = extraQuestion<Walker>({
  subtopicId: 'velocity-2',
  id: 'velocity-2-units',
  difficulty: 'medium',
  numbers: (rng) => ({ kmh: pick(rng, [3.6, 5.4, 7.2]), minutes: pick(rng, [10, 20, 30]), after: pick(rng, [15, 25, 40]) }),
  intro: (n) => `הולכת רגל צועדת בקו ישר במהירות קבועה של ${n.kmh} קמ״ש.`,
  parts: [
    part<Walker>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות:', ask: () => 'מה המהירות שלה במטר לשנייה?', answer: walkerSpeed,
      hint: 'בקילומטר יש 1000 מטר, ובשעה 3600 שניות.', how: 'מחלקים ב־3.6.', math: (n) => `v = ${n.kmh} / 3.6`,
      mistakes: (n) => [{ value: n.kmh * 3.6, explain: 'כפלת. ממטר לשנייה לקמ״ש כופלים, ובכיוון ההפוך מחלקים.' }] }),
    part<Walker>({ weight: 2, ...METER, sym: 'Δx', uses: ['v'], got: 'ההעתק:', ask: (n) => `מה ההעתק שלה במשך ${n.minutes} דקות?`, answer: (n) => walkerSpeed(n) * n.minutes * 60,
      hint: 'קודם הופכים את הדקות לשניות.', how: 'מהירות כפול זמן בשניות.', math: (n) => `Δx = ${f(walkerSpeed(n))} · ${n.minutes * 60}`,
      mistakes: (n) => [{ value: walkerSpeed(n) * n.minutes, explain: 'הזמן נתון בדקות, והמהירות במטר לשנייה.' }] }),
    part<Walker>({ weight: 3, unit: 'דקות', sign: 'min', sym: 't', uses: ['v'], got: 'הזמן:', ask: (n) => `תוך כמה דקות היא עוברת ${f((walkerSpeed(n) * n.after * 60) / 1000)} ק״מ?`, answer: (n) => n.after,
      hint: 'הופכים את הדרך למטרים, מוצאים את הזמן בשניות, ואז עוברים לדקות.', how: 'דרך במטרים חלקי מהירות, וחלקי 60.', math: (n) => `t = (${f(walkerSpeed(n) * n.after * 60)} / ${f(walkerSpeed(n))}) / 60`,
      mistakes: (n) => [{ value: n.after * 60, explain: 'זה הזמן בשניות. שאלו בדקות.' }] }),
  ],
  scene: (n) =>
    moveScene({ who: 'person', label: 'אדם הולך בקו ישר בקצב קבוע', duration: n.after * 60, meters: walkerSpeed(n) * n.after * 60, position: (t) => walkerSpeed(n) * t }),
})

type Stop = { kmh: number; t: number }
const stopSpeed = (n: Stop) => toMetersPerSecond(n.kmh)

const stop = extraQuestion<Stop>({
  subtopicId: 'velocity-5',
  id: 'velocity-5-stop',
  difficulty: 'medium',
  numbers: (rng) => {
    const [kmh, t] = pick(rng, [[72, 4], [72, 5], [90, 5], [108, 6], [144, 8], [144, 10], [180, 10]] as const)
    return { kmh, t }
  },
  intro: (n) => `אופנוע נוסע בקו ישר במהירות ${n.kmh} קמ״ש, ובולם בקצב קבוע עד עצירה תוך ${n.t} שניות.`,
  parts: [
    part<Stop>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות לפני הבלימה:', ask: () => 'מה הייתה המהירות שלו במטר לשנייה?', answer: stopSpeed,
      hint: 'מקמ״ש למטר לשנייה מחלקים ב־3.6.', how: 'מחלקים ב־3.6.', math: (n) => `v = ${n.kmh} / 3.6` }),
    part<Stop>({ weight: 2, ...ACCEL, sym: 'a', uses: ['v'], got: 'התאוטה:', ask: () => 'מה גודל התאוטה שלו?', answer: (n) => stopSpeed(n) / n.t,
      hint: 'בכמה יורדת המהירות בכל שנייה?', how: 'שינוי המהירות חלקי הזמן.', math: (n) => `a = ${stopSpeed(n)} / ${n.t}`,
      mistakes: (n) => [{ value: n.kmh / n.t, explain: 'חילקת את המהירות בקמ״ש. קודם עוברים למטר לשנייה.' }] }),
    part<Stop>({ weight: 3, ...METER, sym: 'Δx', uses: ['v'], got: 'דרך הבלימה:', ask: () => 'איזו דרך הוא עובר בזמן הבלימה?', answer: (n) => brakingDistance(stopSpeed(n), stopSpeed(n) / n.t),
      hint: 'בתאוטה קבועה אפשר לכפול את המהירות הממוצעת בזמן.', how: 'מהירות ממוצעת כפול זמן.', math: (n) => `Δx = ${f(stopSpeed(n) / 2)} · ${n.t}`,
      mistakes: (n) => [{ value: stopSpeed(n) * n.t, explain: 'האופנוע לא נשאר במהירות ההתחלתית. הוא מאט עד אפס.' }] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'motorcycle',
      label: 'אופנוע בולם עד עצירה',
      duration: n.t,
      meters: (stopSpeed(n) * n.t) / 2,
      position: (t) => distanceWithAcceleration({ speed: stopSpeed(n), acceleration: -stopSpeed(n) / n.t, time: t }),
    }),
})

/* ---------- רמה ב בספר: קשה ומאתגרת אצלנו ---------- */

type Onward = { a: number; t1: number; later: number; t2: number; t3: number }
const covered = (n: Onward, t: number) => distanceWithAcceleration({ acceleration: n.a, time: t })

const onward = extraQuestion<Onward>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-onward',
  difficulty: 'hard',
  numbers: (rng) => ({ a: pick(rng, [1, 2, 4]), t1: int(rng, 4, 6), later: int(rng, 9, 11), t2: pick(rng, [8, 10]), t3: pick(rng, [12, 14, 20]) }),
  intro: (n) =>
    `מכונית יוצאת ממנוחה בקו ישר, ומגיעה ל־${n.a * n.t1} מטר לשנייה תוך ${n.t1} שניות בתאוצה קבועה. אחר כך היא ממשיכה להאיץ באותו קצב.`,
  parts: [
    part<Onward>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה של המכונית?', answer: (n) => n.a,
      hint: 'שינוי המהירות חלקי הזמן.', how: 'שינוי המהירות חלקי הזמן.', math: (n) => `a = ${n.a * n.t1} / ${n.t1}` }),
    part<Onward>({ weight: 3, ...SPEED, sym: 'v₁', uses: ['a'], got: 'המהירות בהמשך:', ask: (n) => `מה המהירות שלה ${n.later} שניות אחרי היציאה?`, answer: (n) => n.a * n.later,
      hint: 'היא יצאה ממנוחה, והתאוצה לא משתנה.', how: 'תאוצה כפול זמן.', math: (n) => `v₁ = ${n.a} · ${n.later}` }),
    part<Onward>({ weight: 4, ...SECOND, sym: 't', uses: ['a'], got: 'הזמן לדרך:', ask: (n) => `תוך כמה זמן מהיציאה היא מגיעה למרחק ${covered(n, n.t2)} מטר מנקודת היציאה?`, answer: (n) => n.t2,
      hint: 'מציבים בנוסחת המקום ומבודדים את הזמן.', how: 'מ־Δx = a·t²/2 מבודדים את t.', math: (n) => `t = √(2 · ${covered(n, n.t2)} / ${n.a})`,
      mistakes: (n) => [{ value: covered(n, n.t2) / (n.a * n.t1), explain: 'המהירות לא קבועה, ולכן אי אפשר לחלק דרך במהירות אחת.' }] }),
    part<Onward>({ weight: 4, ...SPEED, sym: 'v₂', uses: ['a'], got: 'המהירות במרחק הזה:', ask: (n) => `מה תהיה המהירות שלה כשתהיה ${covered(n, n.t3)} מטר מנקודת היציאה?`, answer: (n) => n.a * n.t3,
      hint: 'יש נוסחה שקושרת מהירות ודרך בלי הזמן.', how: 'משתמשים בנוסחה בלי הזמן.', math: (n) => `v₂ = √(2 · ${n.a} · ${covered(n, n.t3)})`,
      mistakes: (n) => [{ value: 2 * n.a * covered(n, n.t3), explain: 'זו המהירות בריבוע. נשאר להוציא שורש.' }] }),
  ],
  scene: (n) =>
    moveScene({ who: 'car', label: 'מכונית מאיצה ממנוחה', duration: n.t3, meters: covered(n, n.t3), position: (t) => covered(n, t) }),
})

type Seconds = { v0: number; a: number }
/** הדרך בשנייה הרביעית ובחמישית */
const during = (n: Seconds, k: number) =>
  distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: k }) - distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: k - 1 })

const bySecond = extraQuestion<Seconds>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-seconds',
  difficulty: 'hard',
  numbers: (rng) => ({ v0: int(rng, 5, 12), a: pick(rng, [2, 4, 6]) }),
  intro: (n) =>
    `רכב נוסע בקו ישר במהירות קבועה, ואז מתחיל להאיץ בתאוצה קבועה. בשנייה הרביעית של ההאצה הוא עובר ${during(n, 4)} מטר, ובשנייה החמישית ${during(n, 5)} מטר.`,
  parts: [
    part<Seconds>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה של הרכב?', answer: (n) => n.a,
      hint: 'בכל שנייה הוא עובר יותר מבשנייה שלפניה, ותמיד באותה תוספת. מה היא?', how: 'ההפרש בין שתי שניות עוקבות הוא התאוצה כפול שנייה בריבוע.', math: (n) => `a = (${during(n, 5)} − ${during(n, 4)}) / 1²` }),
    part<Seconds>({ weight: 4, ...SPEED, sym: 'v₀', uses: ['a'], got: 'המהירות לפני ההאצה:', ask: () => 'מה הייתה המהירות שלו כשהתחיל להאיץ?', answer: (n) => n.v0,
      hint: 'השנייה הרביעית מתחילה בזמן 3 ונגמרת בזמן 4. המהירות הממוצעת בה היא המהירות באמצע שלה.', how: 'המהירות בזמן 3.5 שניות שווה לדרך בשנייה הרביעית. מחסרים את מה שנוסף בהאצה.', math: (n) => `v₀ = ${during(n, 4)} − ${n.a} · 3.5`,
      mistakes: (n) => [
        { value: during(n, 4) - 4 * n.a, explain: 'השנייה הרביעית היא בין 3 ל־4 שניות. המהירות הממוצעת בה היא בזמן 3.5.' },
        { value: during(n, 4), explain: 'זו המהירות הממוצעת בשנייה הרביעית, אחרי שהרכב כבר האיץ.' },
      ] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'car',
      label: 'מכונית נוסעת ומתחילה להאיץ',
      duration: 5,
      meters: distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: 5 }),
      position: (t) => distanceWithAcceleration({ speed: n.v0, acceleration: n.a, time: t }),
    }),
})

type Phases = { v0: number; v: number; t1: number; t2: number; t3: number }
const phasePoints = (n: Phases): [number, number][] => [[0, n.v0], [n.t1, n.v], [n.t1 + n.t2, n.v], [n.t1 + n.t2 + n.t3, 0]]
const phaseTime = (n: Phases) => n.t1 + n.t2 + n.t3
const riseArea = (n: Phases) => areaUnder([[0, n.v0], [n.t1, n.v]])
const phaseAverage = (n: Phases) => averageSpeed([{ distance: areaUnder(phasePoints(n)), time: phaseTime(n) }])

const phases = extraQuestion<Phases>({
  subtopicId: 'velocity-6',
  id: 'velocity-6-three',
  difficulty: 'hard',
  numbers: (rng) => {
    for (;;) {
      const t1 = int(rng, 2, 4)
      const v0 = int(rng, 2, 4)
      const n = { v0, v: v0 + t1 * int(rng, 1, 3), t1, t2: int(rng, 4, 6), t3: pick(rng, [2, 4, 6]) }
      if (nice(phaseAverage(n))) return n
    }
  },
  intro: (n) =>
    `הגרף מתאר מהירות של מכונית. בזמן 0 מהירותה ${n.v0} מטר לשנייה, אחרי ${n.t1} שניות היא ${n.v} מטר לשנייה, כך היא נשארת עד ${n.t1 + n.t2} שניות, ואז יורדת בקצב קבוע עד עצירה בזמן ${phaseTime(n)} שניות.`,
  parts: [
    part<Phases>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה בקטע הראשון:', ask: () => 'מה התאוצה בקטע הראשון?', answer: (n) => (n.v - n.v0) / n.t1,
      hint: 'התאוצה היא שיפוע הגרף.', how: 'שינוי המהירות חלקי הזמן.', math: (n) => `a = (${n.v} − ${n.v0}) / ${n.t1}`,
      mistakes: (n) => [{ value: n.v / n.t1, explain: 'המכונית לא התחילה מאפס. מחלקים את שינוי המהירות.' }] }),
    part<Phases>({ weight: 3, ...METER, sym: 'x', got: 'המקום אחרי שתי שניות בקטע הקבוע:', ask: (n) => `המקום בזמן 0 הוא אפס. איפה המכונית בזמן ${n.t1 + 2} שניות?`, answer: (n) => riseArea(n) + n.v * 2,
      hint: 'השטח מתחת לגרף: טרפז ואז מלבן.', how: 'שטח הטרפז ועוד שטח המלבן.', math: (n) => `x = (${n.v0} + ${n.v}) · ${n.t1} / 2 + ${n.v} · 2`,
      mistakes: (n) => [{ value: n.v * (n.t1 + 2), explain: 'בקטע הראשון המהירות עוד לא הייתה המהירות המלאה.' }] }),
    part<Phases>({ weight: 4, ...SPEED, sym: 'v̄', got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת בכל התנועה?', answer: phaseAverage,
      hint: 'כל השטח מתחת לגרף חלקי כל הזמן.', how: 'טרפז, מלבן ומשולש, וחלקי כל הזמן.', math: (n) => `v̄ = (${f(riseArea(n))} + ${n.v * n.t2} + ${f((n.v * n.t3) / 2)}) / ${phaseTime(n)}`,
      mistakes: (n) => [{ value: n.v, explain: 'זו המהירות הגבוהה. בתחילת התנועה ובסופה המכונית נסעה לאט יותר.' }] }),
  ],
  scene: (n) => graphScene({ label: 'מכונית, והגרף של המהירות שלה', value: 'v [m/s]', area: true, points: phasePoints(n), rider: 'car' }),
})

type Chase = { kmh: number; a: number }
const busSpeed = (n: Chase) => toMetersPerSecond(n.kmh)
const catchTime = (n: Chase) => (2 * busSpeed(n)) / n.a

const chase = extraQuestion<Chase>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-chase',
  difficulty: 'hard',
  numbers: (rng) => {
    const [kmh, a] = pick(rng, [[36, 2], [36, 4], [54, 1], [54, 2], [72, 2], [72, 4]] as const)
    return { kmh, a }
  },
  intro: (n) =>
    `אוטובוס נוסע במהירות קבועה של ${n.kmh} קמ״ש. ברגע שהוא חולף על פני מכונית עומדת, המכונית יוצאת אחריו ממנוחה בתאוצה קבועה של ${n.a} מטר לשנייה בריבוע.`,
  parts: [
    part<Chase>({ weight: 3, ...SPEED, sym: 'v', got: 'מהירות האוטובוס:', ask: () => 'מה מהירות האוטובוס במטר לשנייה?', answer: busSpeed,
      hint: 'מחלקים ב־3.6.', how: 'מחלקים ב־3.6.', math: (n) => `v = ${n.kmh} / 3.6` }),
    part<Chase>({ weight: 4, ...SECOND, sym: 't', uses: ['v'], got: 'זמן ההשגה:', ask: () => 'אחרי כמה זמן המכונית תשיג את האוטובוס?', answer: catchTime,
      hint: 'ברגע ההשגה שניהם באותו מקום. כותבים את המקום של כל אחד ומשווים.', how: 'משווים v·t ל־a·t²/2, ומחלקים ב־t.', math: (n) => `t = 2 · ${busSpeed(n)} / ${n.a}`,
      mistakes: (n) => [{ value: busSpeed(n) / n.a, explain: 'זה הרגע שבו המהירויות שוות. אז האוטובוס עדיין מקדימה.' }] }),
    part<Chase>({ weight: 4, ...METER, sym: 'x', uses: ['t'], got: 'מקום ההשגה:', ask: () => 'באיזה מרחק מנקודת היציאה היא תשיג אותו?', answer: (n) => busSpeed(n) * catchTime(n),
      hint: 'אפשר לחשב לפי כל אחד משניהם. מה פשוט יותר?', how: 'לפי האוטובוס: מהירות כפול זמן.', math: (n) => `x = ${busSpeed(n)} · ${f(catchTime(n))}` }),
    part<Chase>({ weight: 4, ...SPEED, sym: 'u', uses: ['t'], got: 'מהירות המכונית:', ask: () => 'מה תהיה מהירות המכונית ברגע שתשיג את האוטובוס?', answer: (n) => n.a * catchTime(n),
      hint: 'המכונית יצאה ממנוחה.', how: 'תאוצה כפול זמן.', math: (n) => `u = ${n.a} · ${f(catchTime(n))}`,
      mistakes: (n) => [{ value: busSpeed(n), explain: 'כדי להשיג, המכונית צריכה בסוף לנסוע מהר יותר מהאוטובוס.' }] }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'מכונית יוצאת ממנוחה אחרי אוטובוס שחולף על פניה',
      bus: true,
      duration: catchTime(n),
      meters: busSpeed(n) * catchTime(n),
      first: (t) => distanceWithAcceleration({ acceleration: n.a, time: t }),
      second: (t) => busSpeed(n) * t,
    }),
})

type Back = { v1: number; t1: number; v2: number; t2: number }
const out = (n: Back) => n.v1 * n.t1
const home = (n: Back) => n.v2 * n.t2
const pace = (n: Back) => averageSpeed([{ distance: out(n), time: n.t1 }, { distance: home(n), time: n.t2 }])
const net = (n: Back) => (out(n) - home(n)) / (n.t1 + n.t2)

const turnBack = extraQuestion<Back>({
  subtopicId: 'velocity-2',
  id: 'velocity-2-back',
  difficulty: 'hard',
  numbers: (rng) => {
    for (;;) {
      const n = { v1: int(rng, 2, 5), t1: int(rng, 20, 60, 10), v2: int(rng, 1, 3), t2: int(rng, 10, 60, 10) }
      if (n.v1 !== n.v2 && n.t1 !== n.t2 && out(n) > home(n) && nice(pace(n)) && nice(net(n))) return n
    }
  },
  intro: (n) =>
    `רצה נעה בקו ישר ${n.t1} שניות במהירות ${n.v1} מטר לשנייה, מסתובבת, ונעה בחזרה ${n.t2} שניות במהירות ${n.v2} מטר לשנייה.`,
  parts: [
    part<Back>({ weight: 3, ...METER, sym: 'L', got: 'כל הדרך:', ask: () => 'מה כל הדרך שעברה?', answer: (n) => out(n) + home(n),
      hint: 'מחשבים כל קטע לחוד.', how: 'דרך הלוך ועוד דרך חזור.', math: (n) => `L = ${out(n)} + ${home(n)}` }),
    part<Back>({ weight: 3, ...SPEED, sym: 'u', uses: ['L'], got: 'כל הדרך חלקי הזמן:', ask: () => 'מהי המהירות הממוצעת לאורך כל הדרך (הדרך הכוללת חלקי הזמן הכולל)?', answer: pace,
      hint: 'לא ממוצע של שתי המהירויות.', how: 'כל הדרך חלקי כל הזמן.', math: (n) => `u = ${out(n) + home(n)} / ${n.t1 + n.t2}`,
      mistakes: (n) => [{ value: (n.v1 + n.v2) / 2, explain: 'הזמנים לא שווים, ולכן ממוצע של המהירויות לא מתאים.' }] }),
    part<Back>({ weight: 4, ...SPEED, sym: 'v̄', got: 'גודל המהירות הממוצעת:', ask: () => 'מהו גודל המהירות הממוצעת (ההעתק חלקי הזמן הכולל)?', answer: net,
      hint: 'בהעתק, החזרה מקזזת את ההליכה קדימה.', how: 'ההעתק חלקי כל הזמן.', math: (n) => `v̄ = (${out(n)} − ${home(n)}) / ${n.t1 + n.t2}`,
      mistakes: (n) => [{ value: pace(n), explain: 'כאן חילקת את הדרך. במהירות ממוצעת מחלקים את ההעתק.' }] }),
  ],
  scene: (n) =>
    moveScene({
      who: 'person',
      label: 'אדם רץ קדימה, מסתובב וחוזר חלק מהדרך',
      duration: n.t1 + n.t2,
      meters: out(n),
      position: (t) => (t <= n.t1 ? n.v1 * t : out(n) - n.v2 * (t - n.t1)),
    }),
})

type Race = { d: number; a1: number; top1: number; a2: number; top2: number }
const first = (n: Race) => ({ acceleration: n.a1, top: n.top1 })
const second = (n: Race) => ({ acceleration: n.a2, top: n.top2 })
const time1 = (n: Race) => timeWithTopSpeed({ ...first(n), distance: n.d })
const time2 = (n: Race) => timeWithTopSpeed({ ...second(n), distance: n.d })
const behind = (n: Race) => n.d - positionWithTopSpeed({ ...second(n), time: time1(n) })

const race = extraQuestion<Race>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-race',
  difficulty: 'challenge',
  numbers: (rng) => {
    for (;;) {
      const n = { d: pick(rng, [800, 1000, 1200]), a1: pick(rng, [4, 5]), top1: 40, a2: pick(rng, [2, 2.5]), top2: 50 }
      if (behind(n) > 0 && nice(time1(n)) && nice(time2(n)) && nice(behind(n))) return n
    }
  },
  intro: (n) =>
    `שתי מכוניות מתחרות למרחק ${n.d} מטר, ויוצאות יחד ממנוחה. מכונית א מאיצה בתאוצה של ${n.a1} מטר לשנייה בריבוע עד ${n.top1} מטר לשנייה, ומכונית ב בתאוצה של ${n.a2} עד ${n.top2} מטר לשנייה. כל אחת ממשיכה אחר כך במהירות המרבית שלה.`,
  parts: [
    part<Race>({ weight: 3, ...SECOND, sym: 't₁', got: 'הזמן של מכונית א:', ask: () => 'תוך כמה זמן מכונית א מגיעה לקו הסיום?', answer: time1,
      hint: 'שני קטעים: האצה, ואז מהירות קבועה. מה הדרך בכל אחד?', how: 'זמן ההאצה, ועוד הדרך שנשארה חלקי המהירות המרבית.', math: (n) => `t₁ = ${f(n.top1 / n.a1)} + (${n.d} − ${f(brakingDistance(n.top1, n.a1))}) / ${n.top1}`,
      mistakes: (n) => [{ value: Math.sqrt((2 * n.d) / n.a1), explain: 'המכונית לא מאיצה כל הדרך. אחרי המהירות המרבית המהירות קבועה.' }] }),
    part<Race>({ weight: 3, ...SECOND, sym: 't₂', got: 'הזמן של מכונית ב:', ask: () => 'תוך כמה זמן מכונית ב מגיעה לקו הסיום?', answer: time2,
      hint: 'אותו חישוב, עם הנתונים של ב.', how: 'זמן ההאצה, ועוד הדרך שנשארה חלקי המהירות המרבית.', math: (n) => `t₂ = ${f(n.top2 / n.a2)} + (${n.d} − ${f(brakingDistance(n.top2, n.a2))}) / ${n.top2}` }),
    part<Race>({ weight: 4, ...METER, sym: 'd', uses: ['t₁'], got: 'המרחק של ב מהסיום:', ask: () => 'כשהמנצחת חוצה את קו הסיום, כמה מטרים נשארו למכונית השנייה?', answer: behind,
      hint: 'מוצאים איפה ב נמצאת בזמן של המנצחת. בדקו אם היא עוד מאיצה.', how: 'המקום של ב בזמן t₁, והשאר עד הסיום.', math: (n) => `d = ${n.d} − ${f(positionWithTopSpeed({ ...second(n), time: time1(n) }))}`,
      mistakes: (n) => [{ value: n.top2 * (time2(n) - time1(n)), explain: 'בזמן שבו א מסיימת, ב עוד לא בהכרח במהירות המרבית. מוצאים איפה היא נמצאת ברגע הזה.' }] }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'שתי מכוניות מתחרות מאותו קו',
      decor: (c, { x, ground, skins }) => drawThing(c, 'finish', x(n.d), ground, skins),
      twoCars: true,
      duration: time1(n),
      meters: n.d,
      first: (t) => positionWithTopSpeed({ ...first(n), time: t }),
      second: (t) => positionWithTopSpeed({ ...second(n), time: t }),
    }),
})

export const extraVelocity = [walker, stop, onward, bySecond, phases, chase, turnBack, race]
