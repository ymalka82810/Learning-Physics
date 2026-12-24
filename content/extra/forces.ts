import { withGround } from '../../src/engine/ground'
import { inTurn } from '../../src/engine/sequence'
import { arrow, drawLandscape, label, type Scene } from '../../src/engine/scene'
import { drawThing } from '../../src/engine/things'
import { forcesScene, moveScene } from '../../src/engine/scenes'
import { clean, G } from '../../src/physics/dynamics'
import { fallSpeed } from '../../src/physics/flight'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { part } from '../section'
import { pathScene } from './book-scenes'
import { extraQuestion } from './question'

/*
 * שאלות בסגנון הפרק ״כוחות וחוקי תנועה״ של ספר הקורס, בניסוח ובמספרים משלנו.
 * רמה א בספר היא אצלנו בינונית, רמה ב קשה, ורמה ג היא אתגרי הבונוס.
 */

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const FORCE = { unit: 'ניוטון', sign: 'N' }
const MASS = { unit: 'ק״ג', sign: 'kg' }

/* ---------- תרגול בלבד ---------- */

type Push = { m: number; F: number; T: number }
const push = extraQuestion<Push>({
  subtopicId: 'newton-4',
  id: 'newton-4-push-and-run',
  difficulty: 'medium',
  numbers: (rng) => {
    const [m, F] = pick(rng, [[4, 20], [5, 30], [3, 12], [8, 32]] as const)
    return { m, F, T: pick(rng, [4, 6, 8]) }
  },
  intro: (n) => `כוח אופקי של ${n.F} ניוטון דוחף ארגז של ${n.m} ק״ג, שנמצא במנוחה על רצפה חלקה, במשך ${seconds(n.T)}.`,
  parts: [
    part<Push>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה תאוצת הארגז?', answer: (n) => clean(n.F / n.m),
      hint: 'החוק השני.', how: 'כוח חלקי מסה.', math: (n) => `a = ${n.F} / ${n.m}` }),
    part<Push>({ weight: 2, ...SPEED, sym: 'v', uses: ['a'], got: 'המהירות:', ask: () => 'לאיזו מהירות הוא מגיע?', answer: (n) => clean((n.F / n.m) * n.T),
      hint: 'יוצאים ממנוחה.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${f(clean(n.F / n.m))} · ${n.T}` }),
    part<Push>({ weight: 3, ...METER, sym: 'x', uses: ['a'], got: 'הדרך:', ask: () => 'איזו דרך הוא עובר בזמן הזה?', answer: (n) => clean((n.F * n.T * n.T) / (2 * n.m)),
      hint: 'המהירות משתנה, ולכן לא כופלים אותה בזמן.', how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `x = (${f(clean(n.F / n.m))} · ${n.T}²) / 2`,
      mistakes: (n) => [{ value: clean((n.F / n.m) * n.T * n.T), explain: 'שכחת לחלק ב־2.' }] }),
  ],
  scene: (n) => forcesScene({ label: 'ארגז נדחף על רצפה חלקה', move: { kind: 'along', a: n.F / n.m }, helper: 'push', bodies: [{ text: `${n.m} kg`, forces: [{ to: 'right', size: n.F, text: `${n.F} N` }] }] }),
})

type Release = { m: number; F: number; k: number; T: number }
const releaseSpeed = (n: Release) => clean(((n.F - n.k) / n.m) * n.T)
const release = extraQuestion<Release>({
  subtopicId: 'newton-4',
  id: 'newton-4-release',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m, F, k, T] = pick(rng, [[5, 40, 10, 6], [4, 30, 10, 4], [8, 60, 20, 5], [6, 48, 12, 5], [10, 90, 30, 3]] as const)
    return { m, F, k, T }
  },
  intro: (n) =>
    `כוח אופקי של ${n.F} ניוטון מושך ארגז של ${n.m} ק״ג ממנוחה במשך ${seconds(n.T)}, ואז מפסיק לפעול. כוח חיכוך של ${n.k} ניוטון מתנגד לתנועה כל הזמן.`,
  parts: [
    part<Release>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה בזמן המשיכה:', ask: () => 'מה התאוצה בזמן שהכוח מושך?', answer: (n) => clean((n.F - n.k) / n.m),
      hint: 'שקול הכוחות, לא רק הכוח המושך.', how: 'כוח פחות חיכוך, חלקי מסה.', math: (n) => `a = (${n.F} − ${n.k}) / ${n.m}`,
      mistakes: (n) => [{ value: clean(n.F / n.m), explain: 'שכחת את החיכוך.' }] }),
    part<Release>({ weight: 3, ...SPEED, sym: 'v', uses: ['a'], got: 'המהירות המרבית:', ask: () => 'מה המהירות הגדולה ביותר של הארגז?', answer: releaseSpeed,
      hint: 'מתי היא הכי גדולה? ברגע שהכוח מפסיק.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${f(clean((n.F - n.k) / n.m))} · ${n.T}` }),
    part<Release>({ weight: 4, ...SECOND, sym: 't', uses: ['v'], got: 'זמן העצירה:', ask: () => 'כמה זמן אחרי שהכוח מפסיק הארגז נעצר?', answer: (n) => clean((releaseSpeed(n) * n.m) / n.k),
      hint: 'עכשיו פועל רק החיכוך.', how: 'תאוטה היא חיכוך חלקי מסה, והזמן הוא מהירות חלקי תאוטה.', math: (n) => `t = ${f(releaseSpeed(n))} / (${n.k} / ${n.m})`,
      mistakes: (n) => [{ value: n.T, explain: 'התאוטה שונה מהתאוצה, ולכן גם הזמן.' }] }),
  ],
  scene: (n) => {
    const a = (n.F - n.k) / n.m
    const v = a * n.T
    const d = n.k / n.m
    const stop = v / d
    const pull = { to: 'right' as const, size: n.F, text: `${n.F} N` }
    const drag = { to: 'left' as const, size: n.k, text: `${n.k} N`, color: '#0a5cbd' }
    return moveScene({ who: 'crate', forces: (t) => (t <= n.T ? [pull, drag] : [drag]), label: 'ארגז מאיץ, ואחרי שהכוח מפסיק מאט ונעצר', duration: n.T + stop, meters: (a * n.T * n.T) / 2 + (v * stop) / 2,
      position: (t) => (t <= n.T ? (a * t * t) / 2 : (a * n.T * n.T) / 2 + v * (t - n.T) - (d * (t - n.T) ** 2) / 2) })
  },
})

type Back = { m: number; F: number; v: number }
const backStop = (n: Back) => clean((n.v * n.m) / n.F)
const reverse = extraQuestion<Back>({
  subtopicId: 'newton-4',
  id: 'newton-4-turn-back',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m, F, v] = pick(rng, [[2, 10, 20], [4, 12, 15], [5, 40, 16], [3, 18, 24], [4, 20, 10]] as const)
    return { m, F, v }
  },
  intro: (n) => `גוף של ${n.m} ק״ג נע שמאלה על משטח חלק במהירות ${n.v} מטר לשנייה. ברגע מסוים מתחיל לפעול עליו כוח קבוע של ${n.F} ניוטון ימינה.`,
  parts: [
    part<Back>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה גודל התאוצה שלו?', answer: (n) => clean(n.F / n.m),
      hint: 'החוק השני.', how: 'כוח חלקי מסה. כיוון התאוצה ימינה, נגד המהירות.', math: (n) => `a = ${n.F} / ${n.m}` }),
    part<Back>({ weight: 3, ...SECOND, sym: 't', uses: ['a'], got: 'זמן העצירה:', ask: () => 'אחרי כמה זמן הוא נעצר לרגע?', answer: backStop,
      hint: 'המהירות קטנה בכל שנייה.', how: 'מהירות חלקי תאוטה.', math: (n) => `t = ${n.v} / ${f(clean(n.F / n.m))}` }),
    part<Back>({ weight: 4, ...SECOND, sym: 'T', uses: ['t'], got: 'זמן החזרה:', ask: () => 'כמה זמן אחרי שהכוח התחיל לפעול הוא חוזר לנקודה שבה היה?', answer: (n) => clean(2 * backStop(n)),
      hint: 'הדרך הלוך והדרך חזור באותה תאוצה.', how: 'פעמיים זמן העצירה.', math: (n) => `T = 2 · ${f(backStop(n))}`,
      mistakes: (n) => [{ value: backStop(n), explain: 'זה הרגע שבו הוא רק נעצר.' }] }),
  ],
  scene: (n) => {
    const a = n.F / n.m
    const stop = n.v / a
    const far = (n.v * stop) / 2
    return moveScene({ who: 'box', forces: () => [{ to: 'right', size: n.F, text: `${n.F} N` }], label: 'גוף נבלם, נעצר וחוזר', duration: 2 * stop, meters: far * 1.1, position: (t) => far - n.v * t + (a * t * t) / 2 })
  },
})

type Planet = { m: number; x: number }
const weighed = (n: Planet, weight: string, where?: 'moon' | 'planet') => {
  const scene = forcesScene({ label: 'ארגז עומד על רצפה', bodies: [{ text: `${n.m} kg`, forces: [{ to: 'down', size: 1, text: weight }, { to: 'up', size: 1, text: 'N', color: '#0a5cbd' }] }] })
  return where ? withGround(scene, where) : scene
}
const planet = extraQuestion<Planet>({
  subtopicId: 'newton-5',
  id: 'newton-5-planets',
  difficulty: 'medium',
  numbers: (rng) => ({ m: pick(rng, [5, 10, 20, 40]), x: pick(rng, [4, 9, 25]) }),
  intro: (n) => `מסתו של ארגז ${n.m} ק״ג. (g = ${G})`,
  parts: [
    part<Planet>({ scene: (n) => weighed(n, 'mg'), weight: 2, ...FORCE, sym: 'W', got: 'המשקל בארץ:', ask: () => 'מה משקלו על כדור הארץ?', answer: (n) => clean(n.m * G),
      hint: 'משקל הוא כוח.', how: 'מסה כפול תאוצת הכובד.', math: (n) => `W = ${n.m} · ${G}` }),
    part<Planet>({ scene: (n) => weighed(n, 'mg', 'moon'), weight: 2, ...FORCE, sym: 'Wₘ', got: 'המשקל בירח:', ask: () => 'מה משקלו על הירח, שם תאוצת הכובד 1.6 מטר לשנייה בריבוע?', answer: (n) => clean(n.m * 1.6),
      hint: 'המסה לא משתנה.', how: 'אותה מסה, תאוצה אחרת.', math: (n) => `Wₘ = ${n.m} · 1.6` }),
    part<Planet>({ scene: (n) => weighed(n, `W = ${f(n.m * n.x)} N`, 'planet'), weight: 3, ...ACCEL, sym: 'gₓ', got: 'תאוצת הכובד בכוכב:', ask: (n) => `על כוכב אחר הארגז שוקל ${f(n.m * n.x)} ניוטון. מה תאוצת הכובד שם?`, answer: (n) => n.x,
      hint: 'שוב המסה זהה.', how: 'משקל חלקי מסה.', math: (n) => `gₓ = ${f(n.m * n.x)} / ${n.m}` }),
  ],
  scene: (n) => inTurn([weighed(n, 'mg'), weighed(n, 'mg', 'moon'), weighed(n, `W = ${f(n.m * n.x)} N`, 'planet')]),
})

type Bullet = { g: number; cm: number; a: number; b: number }
const bulletSlow = (n: Bullet) => clean((n.a ** 2 - n.b ** 2) / (2 * (n.cm / 100)))
const bullet = extraQuestion<Bullet>({
  subtopicId: 'newton-4',
  id: 'newton-4-through-wall',
  difficulty: 'medium',
  numbers: (rng) => {
    const [g, cm, a, b] = pick(rng, [[10, 10, 200, 100], [20, 20, 300, 100], [10, 15, 400, 200], [8, 10, 300, 100]] as const)
    return { g, cm, a, b }
  },
  intro: (n) => `קליע שמסתו ${n.g} גרם חודר קיר בעובי ${n.cm} ס״מ. הוא נכנס במהירות ${n.a} מטר לשנייה ויוצא במהירות ${n.b} מטר לשנייה. מניחים שהכוח קבוע.`,
  parts: [
    part<Bullet>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוטה:', ask: () => 'מה גודל התאוטה בתוך הקיר?', answer: bulletSlow,
      hint: 'הזמן לא נתון.', how: 'הפרש ריבועי המהירויות חלקי פעמיים הדרך, במטרים.', math: (n) => `a = (${n.a}² − ${n.b}²) / (2 · ${f(n.cm / 100)})` }),
    part<Bullet>({ weight: 3, ...FORCE, sym: 'F', uses: ['a'], got: 'הכוח:', ask: () => 'איזה כוח מפעיל עליו הקיר?', answer: (n) => clean((n.g / 1000) * bulletSlow(n)),
      hint: 'גרמים הופכים לקילוגרמים.', how: 'מסה בקילוגרמים כפול תאוטה.', math: (n) => `F = ${n.g / 1000} · ${f(bulletSlow(n))}`,
      mistakes: (n) => [{ value: clean(n.g * bulletSlow(n)), explain: 'המסה בגרמים. צריך לחלק ב־1000.' }] }),
  ],
  scene: (n) =>
    pathScene({ label: 'קליע חודר קיר ויוצא לאט יותר', looks: ['bullet'],
      decor: (c, { px, py }) => {
        c.fillStyle = '#b4735a'
        c.fillRect(px(1.3), py(2), px(1.7) - px(1.3), py(0) - py(2))
      }, duration: 3, width: 3, height: 2, lines: [[[1.3, 0], [1.3, 2]], [[1.7, 0], [1.7, 2]]],
      bodies: [(t) => [t < 1 ? t * 1.3 : t < 1.6 ? 1.3 + ((t - 1) / 0.6) * 0.4 : 1.7 + ((t - 1.6) * (1.3 * n.b)) / n.a, 1]] }),
})

type Lift = { m: number; a: number; t1: number; t2: number; t3: number }
const liftSpeed = (n: Lift) => clean(n.a * n.t1)
const liftBrake = (n: Lift) => clean(liftSpeed(n) / n.t3)
const lift = extraQuestion<Lift>({
  subtopicId: 'newton-5',
  id: 'newton-5-lift-trip',
  difficulty: 'hard',
  numbers: (rng) => {
    const [a, t1, t2, t3] = pick(rng, [[1, 4, 5, 2], [2, 3, 4, 3], [1.5, 4, 3, 3]] as const)
    return { m: pick(rng, [50, 80, 100]), a, t1, t2, t3 }
  },
  intro: (n) =>
    `שק של ${n.m} ק״ג מונח במעלית. המעלית יוצאת ממנוחה כלפי מעלה בתאוצה ${n.a} מטר לשנייה בריבוע במשך ${seconds(n.t1)}, ממשיכה במהירות קבועה ${seconds(n.t2)}, ובולמת עד עצירה תוך ${seconds(n.t3)}. (g = ${G})`,
  parts: [
    part<Lift>({ weight: 3, ...FORCE, sym: 'N₁', got: 'הנורמל בהאצה:', ask: () => 'מה כוח הנורמל על השק בשלב ההאצה?', answer: (n) => clean(n.m * (G + n.a)),
      hint: 'שקול הכוחות כלפי מעלה.', how: 'מסה כפול (g ועוד התאוצה).', math: (n) => `N₁ = ${n.m} · (${G} + ${n.a})`,
      mistakes: (n) => [{ value: clean(n.m * G), explain: 'זה הנורמל כשאין תאוצה.' }] }),
    part<Lift>({ weight: 3, ...FORCE, sym: 'N₂', got: 'הנורמל בבלימה:', ask: () => 'מה כוח הנורמל בשלב הבלימה?', answer: (n) => clean(n.m * (G - liftBrake(n))),
      hint: 'קודם מוצאים את התאוטה.', how: 'בבלימה בעלייה התאוצה כלפי מטה.', math: (n) => `N₂ = ${n.m} · (${G} − (${f(liftSpeed(n))} / ${n.t3}))`,
      mistakes: (n) => [{ value: clean(n.m * (G + liftBrake(n))), explain: 'בבלימה בזמן עלייה התאוצה כלפי מטה.' }] }),
    part<Lift>({ weight: 4, ...METER, sym: 'H', got: 'הגובה:', ask: () => 'כמה מטרים עלתה המעלית?', answer: (n) => clean(liftSpeed(n) * (n.t1 / 2 + n.t2 + n.t3 / 2)),
      hint: 'השטח מתחת לגרף המהירות.', how: 'טרפז: בהאצה ובבלימה המהירות הממוצעת היא חצי.', math: (n) => `H = ${f(liftSpeed(n))} · (${n.t1} / 2 + ${n.t2} + ${n.t3} / 2)`,
      mistakes: (n) => [{ value: clean(liftSpeed(n) * (n.t1 + n.t2 + n.t3)), explain: 'בהאצה ובבלימה המהירות לא קבועה.' }] }),
  ],
  scene: (n) => forcesScene({ label: 'שק במעלית שעולה', move: { kind: 'up', a: n.a }, bodies: [{ look: 'sack', text: `${n.m} kg`, forces: [{ to: 'down', size: 1, text: 'mg' }, { to: 'up', size: 1.2, text: 'N', color: '#0a5cbd' }] }] }),
})

export const forcePractice = [push, release, reverse, planet, bullet, lift]

/* ---------- שלבים במפה ---------- */

type Two = { m: number; F1: number; t1: number; F2: number; t2: number }
const firstSpeed = (n: Two) => clean((n.F1 / n.m) * n.t1)
const secondSpeed = (n: Two) => clean(firstSpeed(n) + (n.F2 / n.m) * n.t2)
const twoPulls = extraQuestion<Two>({
  subtopicId: 'newton-4',
  id: 'newton-4-two-pulls',
  title: 'מושכים ואז מתגברים',
  event: 'מזחלת אספקה תקועה על הקרח. קודם מושך אחד, ואז מצטרפים עוד.',
  win: 'המזחלת הגיעה למקום שסימנתם.',
  fail: 'המזחלת עברה את תחנת הפריקה.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m, F1, t1, F2, t2] = pick(rng, [[10, 20, 4, 50, 2], [20, 60, 5, 20, 4], [5, 20, 3, 30, 2], [10, 30, 2, 40, 3], [8, 16, 5, 40, 2]] as const)
    return { m, F1, t1, F2, t2 }
  },
  intro: (n) => `על מזחלת שמסתה ${n.m} ק״ג, הנמצאת במנוחה על קרח חלק, פועל כוח של ${n.F1} ניוטון במשך ${seconds(n.t1)}. מיד לאחר מכן פועל עליה, באותו כיוון, כוח של ${n.F2} ניוטון במשך ${seconds(n.t2)}.`,
  parts: [
    part<Two>({ weight: 3, ...SPEED, sym: 'v₁', got: 'המהירות אחרי הכוח הראשון:', ask: () => 'מהי מהירות המזחלת ברגע שהכוח הראשון מפסיק לפעול?', answer: firstSpeed,
      hint: 'תאוצה מהחוק השני, ואז מהירות.', how: 'תאוצה כפול זמן.', math: (n) => `v₁ = (${n.F1} / ${n.m}) · ${n.t1}` }),
    part<Two>({ weight: 3, ...SPEED, sym: 'v₂', uses: ['v₁'], got: 'המהירות הסופית:', ask: () => 'מהי מהירות המזחלת ברגע שהכוח השני מפסיק לפעול?', answer: secondSpeed,
      hint: 'השלב השני לא מתחיל ממנוחה.', how: 'מוסיפים למהירות את התוספת בשלב השני.', math: (n) => `v₂ = ${f(firstSpeed(n))} + (${n.F2} / ${n.m}) · ${n.t2}`,
      mistakes: (n) => [{ value: clean((n.F2 / n.m) * n.t2), explain: 'שכחת את המהירות שכבר הייתה.' }] }),
    part<Two>({ weight: 4, ...METER, sym: 'x', uses: ['v₁', 'v₂'], got: 'כל הדרך:', ask: () => 'איזו דרך עברה המזחלת בשני השלבים יחד?', answer: (n) => clean((firstSpeed(n) * n.t1) / 2 + ((firstSpeed(n) + secondSpeed(n)) * n.t2) / 2),
      hint: 'בכל שלב התאוצה קבועה, ואפשר לעבוד עם מהירות ממוצעת.', how: 'סכום הדרכים, כל אחת מהירות ממוצעת כפול זמן.', math: (n) => `x = (${f(firstSpeed(n))} · ${n.t1}) / 2 + ((${f(firstSpeed(n))} + ${f(secondSpeed(n))}) · ${n.t2}) / 2` }),
  ],
  scene: (n) => {
    const a = n.F1 / n.m
    const b = n.F2 / n.m
    const v = a * n.t1
    const x1 = (a * n.t1 * n.t1) / 2
    return moveScene({ who: 'sled', forces: (t) => [{ to: 'right', size: t <= n.t1 ? n.F1 : n.F2, text: `${t <= n.t1 ? n.F1 : n.F2} N` }], label: 'מזחלת מאיצה, ואז מאיצה בקצב אחר', duration: n.t1 + n.t2, meters: x1 + v * n.t2 + (b * n.t2 * n.t2) / 2,
      position: (t) => (t <= n.t1 ? (a * t * t) / 2 : x1 + v * (t - n.t1) + (b * (t - n.t1) ** 2) / 2) })
  },
})

type Scales = { m: number; up: number; down: number }
const scales = extraQuestion<Scales>({
  subtopicId: 'newton-5',
  id: 'newton-5-scales',
  title: 'המאזניים במעלית',
  event: 'במעלית של מגדל הקשר יש מאזניים. לפי שתי קריאות צריך לגלות כמה שוקל הטכנאי.',
  win: 'חישבתם נכון, והמעלית לא עברה את המשקל המותר.',
  fail: 'הטעות במשקל השביתה את המעלית.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [up, down] = pick(rng, [[2, 1], [1, 1], [3, 2], [2, 2]] as const)
    return { m: pick(rng, [50, 60, 70, 80]), up, down }
  },
  intro: (n) =>
    `אדם עומד על מאזניים במעלית. כשהיא מאיצה כלפי מעלה ב־${n.up} מטר לשנייה בריבוע, המאזניים מראים ${f(n.m * (n.up + n.down))} ניוטון יותר מאשר כשהיא מאיצה כלפי מטה ב־${n.down} מטר לשנייה בריבוע. (g = ${G})`,
  parts: [
    part<Scales>({ weight: 3, ...MASS, sym: 'm', got: 'המסה:', ask: () => 'מה מסתו?', answer: (n) => n.m,
      hint: 'כתבו את הנורמל בכל מצב וחסרו.', how: 'ההפרש הוא המסה כפול סכום שתי התאוצות.', math: (n) => `m = ${f(n.m * (n.up + n.down))} / (${n.up} + ${n.down})` }),
    part<Scales>({ weight: 4, ...FORCE, sym: 'N', uses: ['m'], got: 'הקריאה בעלייה:', ask: () => 'מה מראים המאזניים בזמן ההאצה כלפי מעלה?', answer: (n) => clean(n.m * (G + n.up)),
      hint: 'שקול הכוחות כלפי מעלה.', how: 'מסה כפול (g ועוד התאוצה).', math: (n) => `N = ${n.m} · (${G} + ${n.up})`,
      mistakes: (n) => [{ value: clean(n.m * (G - n.up)), explain: 'כשמאיצים למעלה הנורמל גדול מהמשקל.' }] }),
  ],
  scene: (n) => forcesScene({ label: 'אדם על מאזניים במעלית', move: { kind: 'up', a: n.up },
    front: (c, { cx, ground }) => {
      c.fillStyle = '#8fa1ad'
      c.fillRect(cx - 20, ground - 2, 40, 7)
      c.fillStyle = '#f7fafb'
      c.fillRect(cx - 7, ground, 14, 4)
    }, bodies: [{ text: '', look: 'person', forces: [{ to: 'down', size: 1, text: 'mg' }, { to: 'up', size: 1.2, text: 'N', color: '#0a5cbd' }] }] }),
})

type Cable = { M: number; L: number; a: number }
const cablePull = (n: Cable) => clean(n.L * (G + n.a))
const PERSON = 70
const cable = extraQuestion<Cable>({
  subtopicId: 'newton-5',
  id: 'newton-5-cable',
  title: 'כמה נכנסים למעלית?',
  event: 'צוות החילוץ צריך לעלות במעלית ישנה. כמה אנשים מותר להכניס?',
  win: 'כולם עלו בבטחה, בשתי נסיעות.',
  fail: 'הכבל חרק, ויצאתם מהר החוצה.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [M, L, a] = pick(rng, [[800, 1550, 1], [1000, 1900, 2], [600, 1200, 1], [900, 1500, 2], [500, 1100, 1]] as const)
    return { M, L, a }
  },
  intro: (n) =>
    `כבל של מעלית מחזיק לכל היותר ${f(cablePull(n))} ניוטון. מסת התא ${n.M} ק״ג, והוא מאיץ כלפי מעלה לכל היותר ב־${n.a} מטר לשנייה בריבוע. מסתו הממוצעת של נוסע ${PERSON} ק״ג. (g = ${G})`,
  parts: [
    part<Cable>({ weight: 3, ...MASS, sym: 'M₁', got: 'המסה הכוללת המותרת:', ask: () => 'מה המסה הכוללת הגדולה ביותר שהכבל יכול להאיץ כך?', answer: (n) => n.L,
      hint: 'בהאצה למעלה הכבל נושא יותר מהמשקל.', how: 'מתיחות חלקי (g ועוד התאוצה).', math: (n) => `M₁ = ${f(cablePull(n))} / (${G} + ${n.a})`,
      mistakes: (n) => [{ value: clean(cablePull(n) / G), explain: 'שכחת את התאוצה.' }] }),
    part<Cable>({ weight: 3, ...MASS, sym: 'M₂', uses: ['M₁'], got: 'המסה שנשארת לנוסעים:', ask: () => 'כמה ק״ג נשארים לנוסעים?', answer: (n) => n.L - n.M,
      hint: 'גם התא שוקל.', how: 'מורידים את מסת התא.', math: (n) => `M₂ = ${n.L} − ${n.M}` }),
    part<Cable>({ weight: 4, unit: 'נוסעים', sign: '', sym: 'k', uses: ['M₂'], got: 'מספר הנוסעים:', ask: () => 'כמה נוסעים לכל היותר מותר להכניס?', answer: (n) => Math.floor((n.L - n.M) / PERSON),
      hint: 'אין חצי נוסע.', how: 'מחלקים במסה של נוסע ומעגלים כלפי מטה.', math: (n) => `(${n.L - n.M}) / ${PERSON} → k`,
      mistakes: (n) => [{ value: Math.floor((n.L - n.M) / PERSON) + 1, explain: 'עיגלת כלפי מעלה, והכבל לא יחזיק.' }] }),
  ],
  scene: (n) => forcesScene({ label: 'תא מעלית עם נוסעים עולה בתאוצה', move: { kind: 'up', a: n.a },
    decor: (c, { cx, ground, skins }) => [-62, -42, 42, 62].forEach((dx) => drawThing(c, 'person', cx + dx, ground, skins)), bodies: [{ text: '', forces: [{ to: 'down', size: 1, text: 'Mg' }, { to: 'up', size: 1.2, text: `T ≤ ${f(cablePull(n))} N`, color: '#0a5cbd' }] }] }),
})

type Clay = { h: number; dt: number; m: number }
const clay = extraQuestion<Clay>({
  subtopicId: 'newton-4',
  id: 'newton-4-clay',
  title: 'הארגז שנפל מהמשאית',
  event: 'ארגז מרופד נפל מגג המשאית. האם הבקבוקים שבתוכו שרדו את המכה?',
  win: 'הכוח היה קטן מספיק, והבקבוקים שלמים.',
  fail: 'פתחתם את הארגז בחוסר זהירות ונחתכתם.',
  difficulty: 'medium',
  numbers: (rng) => ({ h: pick(rng, [5, 20]), dt: pick(rng, [0.1, 0.2]), m: pick(rng, [2, 4, 5]) }),
  intro: (n) => `ארגז של ${n.m} ק״ג נופל ממנוחה מגובה ${n.h} מטר, ונעצר על הקרקע תוך ${f(n.dt)} שניות. התנגדות האוויר זניחה. (g = ${G})`,
  parts: [
    part<Clay>({ weight: 2, ...SPEED, sym: 'v', got: 'מהירות הפגיעה:', ask: () => 'באיזו מהירות הוא פוגע בקרקע?', answer: (n) => clean(fallSpeed(n.h)),
      hint: 'הזמן באוויר לא נתון.', how: 'שורש של פעמיים התאוצה כפול הגובה.', math: (n) => `v = √(2 · ${G} · ${n.h})` }),
    part<Clay>({ weight: 2, ...ACCEL, sym: 'a', uses: ['v'], got: 'התאוטה:', ask: () => 'מה גודל התאוטה בזמן העצירה?', answer: (n) => clean(fallSpeed(n.h) / n.dt),
      hint: 'מהמהירות לאפס בזמן קצר.', how: 'שינוי המהירות חלקי הזמן.', math: (n) => `a = ${f(clean(fallSpeed(n.h)))} / ${f(n.dt)}` }),
    part<Clay>({ weight: 3, ...FORCE, sym: 'N', uses: ['a'], got: 'כוח הקרקע:', ask: () => 'איזה כוח מפעילה עליו הקרקע בזמן העצירה?', answer: (n) => clean(n.m * (G + fallSpeed(n.h) / n.dt)),
      hint: 'הקרקע גם מחזיקה את המשקל.', how: 'N פחות המשקל שווה למסה כפול התאוטה.', math: (n) => `N = ${n.m} · (${G} + ${f(clean(fallSpeed(n.h) / n.dt))})`,
      mistakes: (n) => [{ value: clean((n.m * fallSpeed(n.h)) / n.dt), explain: 'זה הכוח השקול. הקרקע צריכה גם לשאת את המשקל.' }] }),
  ],
  scene: (n) =>
    pathScene({ label: 'ארגז נופל ונעצר על הקרקע', looks: ['crate'], duration: fallSpeed(n.h) / G + 0.5, width: 10, height: n.h, lines: [[[0, 0], [10, 0]]],
      bodies: [(t) => [5, Math.max(0, n.h - (G * t * t) / 2)]] }),
})

type Toss = { m: number; F: number; dt: number }
const tossA = (n: Toss) => clean(n.F / n.m - G)
const tossV = (n: Toss) => clean(tossA(n) * n.dt)
const toss = extraQuestion<Toss>({
  subtopicId: 'newton-4',
  id: 'newton-4-toss',
  title: 'זורקים את החבל',
  event: 'צריך לזרוק משקולת עם חבל מעל ענף. האם הזריקה תגיע?',
  win: 'החבל עבר מעל הענף.',
  fail: 'המשקולת נפלה לפני הענף.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m, F, dt] = pick(rng, [[0.25, 5, 0.4], [0.2, 8, 0.2], [0.5, 15, 0.3], [0.4, 12, 0.4], [0.5, 10, 0.4]] as const)
    return { m, F, dt }
  },
  intro: (n) => `יד דוחפת ישר למעלה משקולת של ${f(n.m)} ק״ג, ממנוחה, בכוח קבוע של ${n.F} ניוטון במשך ${f(n.dt)} שניות, ואז עוזבת. התנגדות האוויר זניחה. (g = ${G})`,
  parts: [
    part<Toss>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה ביד:', ask: () => 'מה תאוצת המשקולת כשהיא בתוך היד?', answer: tossA,
      hint: 'שני כוחות פועלים עליה.', how: 'כוח היד פחות המשקל, חלקי המסה.', math: (n) => `a = ${n.F} / ${f(n.m)} − ${G}`,
      mistakes: (n) => [{ value: clean(n.F / n.m), explain: 'שכחת את המשקל.' }] }),
    part<Toss>({ weight: 3, ...SPEED, sym: 'v', uses: ['a'], got: 'מהירות היציאה:', ask: () => 'באיזו מהירות היא עוזבת את היד?', answer: tossV,
      hint: 'תאוצה קבועה ממנוחה.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${f(tossA(n))} · ${f(n.dt)}` }),
    part<Toss>({ weight: 4, ...METER, sym: 'h', uses: ['v'], got: 'הגובה:', ask: () => 'לאיזה גובה מעל נקודת העזיבה היא מגיעה?', answer: (n) => clean(tossV(n) ** 2 / (2 * G)),
      hint: 'אחרי העזיבה פועל רק המשקל.', how: 'המהירות בריבוע חלקי פעמיים התאוצה.', math: (n) => `h = ${f(tossV(n))}² / (2 · ${G})`,
      mistakes: (n) => [{ value: clean(tossV(n) ** 2 / (2 * tossA(n))), explain: 'אחרי העזיבה התאוצה היא g.' }] }),
  ],
  scene: (n) => {
    const a = n.F / n.m - G
    const v = a * n.dt
    const rise = v / G
    const start = (a * n.dt * n.dt) / 2
    return pathScene({ label: 'משקולת נדחפת למעלה ועוזבת את היד', looks: ['weight'],
      // היד עולה עם המשקולת, ונעצרת במקום העזיבה
      decor: (c, { t, px, py }) => {
        const y = py(t <= n.dt ? (a * t * t) / 2 : start) + 9
        c.fillStyle = '#a8713a'
        c.beginPath()
        c.roundRect(px(5) - 14, y, 28, 8, 4)
        c.fill()
        c.fillRect(px(5) - 36, y + 1, 24, 6)
        // כל עוד היד דוחפת פועלים כוח היד והמשקל, ואחר כך רק המשקל
        const centre = y - 18
        if (t <= n.dt) {
          arrow(c, px(5) + 22, centre, px(5) + 22, centre - 40, '#c4321a')
          label(c, `${n.F} N`, px(5) + 30, centre - 22, '#c4321a', 'left')
        }
        arrow(c, px(5) - 22, centre, px(5) - 22, centre + 24, '#0a5cbd')
        label(c, 'mg', px(5) - 30, centre + 18, '#0a5cbd', 'right')
      }, duration: n.dt + rise, width: 10, height: start + (v * v) / (2 * G),
      bodies: [(t) => [5, t <= n.dt ? (a * t * t) / 2 : start + v * (t - n.dt) - (G * (t - n.dt) ** 2) / 2]] })
  },
})

type Ropes = { m: number; angle: number; sin: number; cos: number; max: number }
const slanted = (n: Ropes) => clean((n.m * G) / n.sin)
const ropes = extraQuestion<Ropes>({
  subtopicId: 'newton-1',
  id: 'newton-1-ropes',
  title: 'תולים את הפנס',
  event: 'תולים פנס כבד בשני חבלים, אחד לתקרה ואחד לקיר.',
  win: 'הפנס תלוי ומאיר.',
  fail: 'חבל נקרע, והפנס התנפץ.',
  difficulty: 'hard',
  numbers: (rng) => ({ ...pick(rng, [{ angle: 37, sin: 0.6, cos: 0.8 }, { angle: 53, sin: 0.8, cos: 0.6 }]), m: pick(rng, [6, 12, 24]), max: pick(rng, [300, 600]) }),
  intro: (n) =>
    `פנס של ${n.m} ק״ג תלוי במנוחה בשני חבלים: חבל אלכסוני לתקרה, בזווית ${n.angle} מעלות לתקרה, וחבל אופקי לקיר. (g = ${G}, sin ${n.angle}° = ${n.sin}, cos ${n.angle}° = ${n.cos})`,
  parts: [
    part<Ropes>({ weight: 3, ...FORCE, sym: 'T₁', got: 'המתיחות בחבל האלכסוני:', ask: () => 'מה המתיחות בחבל האלכסוני?', answer: slanted,
      hint: 'בכיוון האנכי רק הוא מחזיק את המשקל.', how: 'הרכיב האנכי שלו שווה למשקל.', math: (n) => `T₁ = (${n.m} · ${G}) / ${n.sin}`,
      mistakes: (n) => [{ value: clean(n.m * G), explain: 'רק חלק מהמתיחות פועל כלפי מעלה.' }] }),
    part<Ropes>({ weight: 3, ...FORCE, sym: 'T₂', uses: ['T₁'], got: 'המתיחות בחבל האופקי:', ask: () => 'מה המתיחות בחבל האופקי?', answer: (n) => clean(slanted(n) * n.cos),
      hint: 'בכיוון האופקי הכוחות מתאזנים.', how: 'הרכיב האופקי של החבל האלכסוני.', math: (n) => `T₂ = ${f(slanted(n))} · ${n.cos}` }),
    part<Ropes>({ weight: 4, ...MASS, sym: 'mₘₐₓ', got: 'המסה המרבית:', ask: (n) => `החבל האלכסוני נקרע מעל ${n.max} ניוטון. מה המסה הגדולה ביותר שאפשר לתלות?`, answer: (n) => clean((n.max * n.sin) / G),
      hint: 'הפעם המתיחות נתונה והמסה לא.', how: 'הרכיב האנכי של המתיחות המרבית חלקי g.', math: (n) => `mₘₐₓ = (${n.max} · ${n.sin}) / ${G}`,
      mistakes: (n) => [{ value: clean(n.max / G), explain: 'שכחת שרק הרכיב האנכי נושא את הפנס.' }] }),
  ],
  scene: (n) =>
    pathScene({ label: 'פנס תלוי בחבל אלכסוני ובחבל אופקי', looks: ['lantern'], duration: 1, width: 10, height: 10, reveal: 1,
      lines: [[[0, 0], [0, 10], [10, 10]], [[0, 5], [5, 5]]],
      bodies: [() => [5, 5]], decor: (c, { px, py }) => {
        // החבל האלכסוני בזווית שלו בפיקסלים, כי הציור לא באותו קנה מידה לרוחב ולגובה
        const [x, y] = [px(5), py(5)]
        const end = x + ((y - py(10)) * n.cos) / n.sin
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(end, py(10))
        c.stroke()
        label(c, `Tₘₐₓ = ${n.max} N`, px(10) + 18, py(6), '#c4321a', 'right')
        label(c, `${Math.round((Math.atan2(n.sin, n.cos) * 180) / Math.PI)}°`, end - 14, py(10) + 16, '#0d2438', 'right')
      } }),
})

export const forceVariants = [twoPulls, scales, cable, clay, toss, ropes]

/* ---------- אתגרי בונוס, רמה ג בספר ---------- */

type Brake = { M: number; a: number; d: number }
const hitTime = (n: Brake) => clean(Math.sqrt((2 * n.d) / n.a))
const belt = extraQuestion<Brake>({
  subtopicId: 'newton-3',
  id: 'newton-3-belt',
  title: 'למה חוגרים',
  event: 'לפני הירידה מההר הנהג רוצה להבין: מה קורה למי שלא חגור כשבולמים?',
  win: 'כולם חגרו לפני שיצאתם.',
  fail: 'בבלימה הראשונה מישהו קיבל מכה.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [a, d] = pick(rng, [[2, 0.25], [8, 0.16], [8, 0.36], [2, 0.49], [4, 0.5]] as const)
    return { M: pick(rng, [700, 1000, 1200]), a, d }
  },
  intro: (n) =>
    `מכונית של ${f(n.M)} ק״ג נוסעת, והבלמים מפעילים עליה כוח של ${f(n.M * n.a)} ניוטון. נוסע לא חגור יושב ${f(n.d)} מטר לפני הלוח, ואין עליו כוח אופקי.`,
  parts: [
    part<Brake>({ weight: 3, ...ACCEL, sym: 'a', got: 'תאוטת המכונית:', ask: () => 'מה תאוטת המכונית?', answer: (n) => n.a,
      hint: 'החוק השני על המכונית.', how: 'כוח חלקי מסה.', math: (n) => `a = ${f(n.M * n.a)} / ${f(n.M)}` }),
    part<Brake>({ weight: 4, ...SECOND, sym: 't', uses: ['a'], got: 'הזמן עד הפגיעה:', ask: () => 'אחרי כמה זמן מתחילת הבלימה הנוסע פוגע בלוח?', answer: hitTime,
      hint: 'הנוסע ממשיך במהירות קבועה, והמכונית מאטה. הפער ביניהם גדל כמו בתאוצה מהמנוחה.', how: 'שורש של פעמיים המרחק חלקי התאוטה.', math: (n) => `t = √((2 · ${f(n.d)}) / ${n.a})` }),
    part<Brake>({ weight: 4, ...SPEED, sym: 'u', uses: ['t'], got: 'מהירות הפגיעה ביחס למכונית:', ask: () => 'מהי מהירות הנוסע ביחס למכונית (כפי שמודדים אותה מתוך המכונית) ברגע שהוא פוגע בלוח?', answer: (n) => clean(n.a * hitTime(n)),
      hint: 'ההפרש בין המהירויות גדל בקצב של התאוטה.', how: 'תאוטה כפול זמן.', math: (n) => `u = ${n.a} · ${f(hitTime(n))}` }),
  ],
  scene: (n) => beltScene(hitTime(n), `${f(n.M * n.a)} N`),
})

/** מבט לתוך המכונית: היא בולמת, והנוסע ממשיך קדימה ביחס אליה עד הלוח. */
function beltScene(duration: number, braking: string): Scene {
  return {
    duration,
    revealUntil: duration * 0.5,
    label: 'מכונית בולמת, ונוסע לא חגור ממשיך קדימה אל הלוח',
    draw(c, { w, h, t }) {
      const ground = h - 36
      drawLandscape(c, w, h, ground)
      // הדרך זזה אחורה, ולאט יותר ככל שהמכונית מאטה
      c.fillStyle = '#8a6a45'
      const moved = 90 * (t - (t * t) / (2.5 * duration))
      for (let i = 0; i < 9; i++) c.fillRect((((i * 48 - moved) % 432) + 432) % 432 - 40, ground + 10, 18, 3)
      const x = w / 2
      // שלדת מכונית פתוחה: גג, שמשה, לוח מחוונים ומושב
      c.fillStyle = '#c4321a'
      c.beginPath()
      c.roundRect(x - 100, ground - 42, 200, 30, [8, 16, 6, 6])
      c.fill()
      // חלונות שקופים, כדי שיראו מכונית וגם את מי שבתוכה
      c.fillStyle = 'rgba(70, 125, 170, 0.45)'
      c.beginPath()
      c.moveTo(x - 72, ground - 40)
      c.lineTo(x - 56, ground - 104)
      c.lineTo(x + 30, ground - 104)
      c.lineTo(x + 66, ground - 40)
      c.fill()
      c.strokeStyle = '#c4321a'
      c.lineWidth = 7
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(x - 72, ground - 40)
      c.lineTo(x - 56, ground - 106)
      c.lineTo(x + 30, ground - 106)
      c.lineTo(x + 66, ground - 42)
      c.stroke()
      c.fillStyle = '#3d4a55'
      c.fillRect(x + 34, ground - 62, 22, 20)
      c.fillRect(x - 54, ground - 76, 12, 36)
      c.fillStyle = '#0d2438'
      for (const wx of [x - 62, x + 62]) {
        c.beginPath()
        c.arc(wx, ground - 12, 14, 0, Math.PI * 2)
        c.fill()
      }
      // כוח הבלימה פועל על המכונית, אחורה
      arrow(c, x - 100, ground - 27, x - 152, ground - 27, '#c4321a')
      label(c, braking, x - 126, ground - 40, '#c4321a')
      const gone = 40 * (Math.min(t, duration) / duration) ** 2
      const px = x - 30 + gone
      c.strokeStyle = '#0a5cbd'
      c.lineWidth = 11
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(px, ground - 46)
      c.lineTo(px + 3, ground - 72)
      c.stroke()
      c.strokeStyle = '#0d2438'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(px, ground - 45)
      c.lineTo(px + 18, ground - 45)
      c.stroke()
      c.lineCap = 'butt'
      c.fillStyle = '#a8713a'
      c.beginPath()
      c.arc(px + 4, ground - 85, 9, 0, Math.PI * 2)
      c.fill()
    },
  }
}

type Bounce = { h: number; dt: number; m: number }
const hitSpeed = (n: Bounce) => clean(fallSpeed(n.h))
const contact = (n: Bounce) => clean((2 * hitSpeed(n)) / n.dt)
const bounce = extraQuestion<Bounce>({
  subtopicId: 'newton-4',
  id: 'newton-4-bounce',
  title: 'הכדור הקופץ',
  event: 'כדור של הילדים קופץ מרצפת האולם. כמה חזק הרצפה דוחפת אותו?',
  win: 'הסברתם לילדים, והם התרשמו.',
  fail: 'הילדים בדקו בעצמם, ושברו חלון.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => ({ h: pick(rng, [5, 20]), dt: pick(rng, [0.05, 0.1, 0.2]), m: pick(rng, [0.2, 0.5, 1]) }),
  intro: (n) => `כדור של ${f(n.m)} ק״ג ניתק ממנוחה מגובה ${n.h} מטר, נוגע ברצפה ${f(n.dt)} שניות, וקופץ למעלה באותה מהירות שבה פגע. התנגדות האוויר זניחה. (g = ${G})`,
  parts: [
    part<Bounce>({ weight: 3, ...SPEED, sym: 'v', got: 'מהירות הפגיעה:', ask: () => 'באיזו מהירות הוא פוגע ברצפה?', answer: hitSpeed,
      hint: 'נפילה ממנוחה.', how: 'שורש של פעמיים התאוצה כפול הגובה.', math: (n) => `v = √(2 · ${G} · ${n.h})` }),
    part<Bounce>({ weight: 4, ...ACCEL, sym: 'a', uses: ['v'], got: 'התאוצה במגע:', ask: () => 'מה גודל התאוצה הממוצעת בזמן המגע?', answer: contact,
      hint: 'המהירות מתהפכת: מ־v למטה ל־v למעלה.', how: 'שינוי המהירות הוא פעמיים v.', math: (n) => `a = (2 · ${f(hitSpeed(n))}) / ${f(n.dt)}`,
      mistakes: (n) => [{ value: clean(hitSpeed(n) / n.dt), explain: 'המהירות לא רק נעצרה, היא התהפכה.' }] }),
    part<Bounce>({ weight: 4, ...FORCE, sym: 'N', uses: ['a'], got: 'כוח הרצפה:', ask: () => 'איזה כוח ממוצע מפעילה עליו הרצפה?', answer: (n) => clean(n.m * (G + contact(n))),
      hint: 'על הכדור פועלים הרצפה והמשקל.', how: 'N פחות mg שווה ל־ma.', math: (n) => `N = ${f(n.m)} · (${G} + ${f(contact(n))})`,
      mistakes: (n) => [{ value: clean(n.m * contact(n)), explain: 'זה הכוח השקול, בלי המשקל.' }] }),
  ],
  scene: (n) => {
    const T = fallSpeed(n.h) / G
    return pathScene({ label: 'כדור נופל וקופץ חזרה', looks: ['ball'], duration: 2 * T, width: 10, height: n.h, reveal: 0.4, lines: [[[0, 0], [10, 0]]],
      bodies: [(t) => [5, Math.abs(n.h - (G * Math.min(t, 2 * T - t) ** 2) / 2)]] })
  },
})

type Hook = { m: number }
const TAN = 0.75
const hook = extraQuestion<Hook>({
  subtopicId: 'newton-1',
  id: 'newton-1-hanging-in-truck',
  title: 'הקמע במשאית',
  event: 'קמע תלוי מהמראה של המשאית, ונוטה אחורה כשמאיצים. אפשר למדוד לפיו את התאוצה.',
  win: 'יש לכם מד תאוצה מאולתר.',
  fail: 'הנהג לא השתכנע מהמדידה.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => ({ m: pick(rng, [0.4, 0.8, 1.2, 1.6, 2]) }),
  intro: (n) =>
    `משקולת של ${f(n.m)} ק״ג תלויה בחוט מתקרת משאית. כשהמשאית מאיצה בקצב קבוע, החוט נוטה אחורה בזווית 37 מעלות מהאנך ונשאר כך. (g = ${G}, sin 37° = 0.6, cos 37° = 0.8)`,
  parts: [
    part<Hook>({ weight: 3, ...ACCEL, sym: 'a', got: 'תאוצת המשאית:', ask: () => 'מה תאוצת המשאית?', answer: () => clean(G * TAN),
      hint: 'הרכיב האנכי של המתיחות מאזן את המשקל, והאופקי מאיץ.', how: 'מחלקים את שתי המשוואות: a שווה ל־g כפול sin חלקי cos.', math: () => `a = (${G} · 0.6) / 0.8`,
      mistakes: () => [{ value: clean(G * 0.6), explain: 'חסר לחלק ב־cos.' }] }),
    part<Hook>({ weight: 4, ...FORCE, sym: 'T', got: 'המתיחות:', ask: () => 'מה המתיחות בחוט?', answer: (n) => clean((n.m * G) / 0.8),
      hint: 'בכיוון האנכי אין תאוצה.', how: 'המשקל חלקי cos.', math: (n) => `T = (${f(n.m)} · ${G}) / 0.8`,
      mistakes: (n) => [{ value: clean(n.m * G), explain: 'החוט נטוי, ולכן המתיחות גדולה מהמשקל.' }] }),
  ],
  scene: (n) => hookScene(n.m),
})

export const forceBonus = [belt, bounce, hook]

/** משקולת תלויה בתוך ארגז של משאית מאיצה: החוט נוטה 37 מעלות מהאנך, אחורה */
function hookScene(mass: number): Scene {
  return {
    duration: 3,
    revealUntil: 3,
    label: 'משקולת תלויה במשאית מאיצה, והחוט נוטה אחורה',
    draw(c, { w, h, t, skins }) {
      const ground = h - 24
      drawLandscape(c, w, h, ground)
      c.fillStyle = '#8a6a45'
      for (let i = 0; i < 9; i++) c.fillRect((((i * 48 - 14 * t * t) % 432) + 432) % 432 - 40, ground + 9, 18, 3)
      const cx = w / 2
      // ארגז המשאית פתוח לצד, כדי לראות את החוט והמשקולת שבתוכו
      c.fillStyle = '#f1f5f7'
      c.strokeStyle = '#0d2438'
      c.lineWidth = 3
      c.fillRect(cx - 90, 3, 160, ground - 25)
      c.strokeRect(cx - 90, 3, 160, ground - 25)
      c.fillStyle = '#0a5cbd'
      c.beginPath()
      c.roundRect(cx + 72, ground - 86, 46, 66, [6, 20, 4, 0])
      c.fill()
      c.fillStyle = '#eaf7fb'
      c.fillRect(cx + 90, ground - 76, 22, 22)
      c.fillStyle = '#0d2438'
      for (const x of [cx - 62, cx - 32, cx + 94]) {
        c.beginPath()
        c.arc(x, ground - 11, 11, 0, Math.PI * 2)
        c.fill()
      }
      // החוט מתיישר לזווית שלו כשהמשאית מתחילה להאיץ
      const tilt = ((37 * Math.PI) / 180) * Math.min(1, t)
      const length = ground * 0.42
      const [x, y] = [cx - length * Math.sin(tilt), 3 + length * Math.cos(tilt)]
      c.setLineDash([4, 4])
      c.lineWidth = 1.5
      c.beginPath()
      c.moveTo(cx, 3)
      c.lineTo(cx, 3 + length)
      c.stroke()
      c.setLineDash([])
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(cx, 3)
      c.lineTo(x, y)
      c.stroke()
      label(c, '37°', cx + 16, 34)
      drawThing(c, 'weight', x, y + 16, skins, 1.2)
      arrow(c, x + 8 * Math.sin(tilt), y - 8 * Math.cos(tilt), x + 46 * Math.sin(tilt), y - 46 * Math.cos(tilt), '#0a5cbd')
      label(c, 'T', x + 46 * Math.sin(tilt) + 12, y - 46 * Math.cos(tilt) + 6, '#0a5cbd')
      arrow(c, x, y + 16, x, y + 54, '#c4321a')
      label(c, 'mg', x - 14, y + 50, '#c4321a')
      label(c, `${f(mass)} kg`, x - 20, y + 10, '#0d2438', 'right')
    },
  }
}
