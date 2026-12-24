import { inTurn } from '../../src/engine/sequence'
import { drawThing } from '../../src/engine/things'
import { forcesScene, moveScene, pulleyScene, stackScene } from '../../src/engine/scenes'
import { clean, G } from '../../src/physics/dynamics'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { part } from '../section'
import { pathScene, touchingScene } from './book-scenes'
import { extraQuestion } from './question'

/*
 * שאלות בסגנון פרקי החיכוך, המישור המשופע וכמה הגופים בספר הקורס, בניסוח ובמספרים משלנו.
 * רמה א בספר היא אצלנו בינונית, רמה ב קשה, ורמה ג היא אתגרי הבונוס.
 * במישור משופע הזווית תמיד 37 מעלות: sin = 0.6, cos = 0.8.
 */

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const FORCE = { unit: 'ניוטון', sign: 'N' }
const PURE = { unit: '', sign: '' }
const ANGLE = 'sin 37° = 0.6, cos 37° = 0.8'

/** מדרון בזווית 37 מעלות: נקודה במרחק s לאורכו, מלמטה למעלה */
const onSlope = (s: number): [number, number] => [s * 0.8, s * 0.6]
const slopeLines = (length: number): [number, number][][] => [[onSlope(0), onSlope(length), [length * 0.8, 0], [0, 0]]]

/* ---------- תרגול בלבד ---------- */

/** גלגלת שהחוט עובר עליה */
function wheelAt(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.strokeStyle = '#0d2438'
  c.lineWidth = 2
  c.beginPath()
  c.arc(x, y + r * 0.12, Math.min(14, r), 0, Math.PI * 2)
  c.stroke()
}

type Start = { m: number; s: number; k: number; F1: number; F2: number }
const pushed = (n: Start, push: string) =>
  forcesScene({ label: 'ארגז נדחף על רצפה מחוספסת', helper: 'push', bodies: [{ text: `${n.m} kg`, forces: [{ to: 'right', size: 1, text: push }, { to: 'left', size: 0.7, text: 'f', color: '#b4232a' }] }] })

const start = extraQuestion<Start>({
  subtopicId: 'newton-10',
  id: 'newton-10-push-harder',
  difficulty: 'medium',
  numbers: (rng) => {
    const [m, s, k, F1, F2] = pick(rng, [[10, 0.5, 0.4, 30, 60], [20, 0.4, 0.3, 50, 100], [5, 0.6, 0.4, 20, 40], [8, 0.5, 0.25, 30, 60]] as const)
    return { m, s, k, F1, F2 }
  },
  intro: (n) =>
    `ארגז של ${n.m} ק״ג נמצא במנוחה על רצפה. מקדם החיכוך הסטטי ${f(n.s)} והקינטי ${f(n.k)}. דוחפים אותו בכוח אופקי. (g = ${G})`,
  parts: [
    part<Start>({ scene: (n) => pushed(n, 'F'), weight: 2, ...FORCE, sym: 'Fₘᵢₙ', got: 'כוח ההזזה:', ask: () => 'מה הכוח שמעליו הארגז מתחיל לזוז?', answer: (n) => clean(n.s * n.m * G),
      hint: 'החיכוך הסטטי המרבי.', how: 'המקדם הסטטי כפול הנורמל.', math: (n) => `Fₘᵢₙ = ${f(n.s)} · ${n.m} · ${G}` }),
    part<Start>({ scene: (n) => pushed(n, `F = ${n.F1} N`), weight: 2, ...FORCE, sym: 'fₛ', got: 'החיכוך במנוחה:', ask: (n) => `מה כוח החיכוך כשדוחפים ב־${n.F1} ניוטון?`, answer: (n) => n.F1,
      hint: 'האם הארגז זז בכלל?', how: 'הכוח קטן מכוח ההזזה, ולכן החיכוך שווה לו.', math: (n) => `fₛ = F = ${n.F1}`,
      mistakes: (n) => [{ value: clean(n.s * n.m * G), explain: 'זה החיכוך המרבי. כאן הוא לא נדרש.' }] }),
    part<Start>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: (n) => `מהי תאוצת הארגז כשדוחפים אותו בכוח אופקי של ${n.F2} ניוטון?`, answer: (n) => clean(n.F2 / n.m - n.k * G),
      hint: 'עכשיו הארגז זז.', how: 'כוח פחות חיכוך קינטי, חלקי מסה.', math: (n) => `a = (${n.F2} − ${f(n.k)} · ${n.m} · ${G}) / ${n.m}`,
      mistakes: (n) => [{ value: clean(n.F2 / n.m - n.s * G), explain: 'בתנועה פועל המקדם הקינטי.' }] }),
  ],
  scene: (n) => pushed(n, `F = ${n.F2} N`),
})

type Stop = { v: number; k: number }
const stop = extraQuestion<Stop>({
  subtopicId: 'newton-8',
  id: 'newton-8-slide-to-stop',
  difficulty: 'medium',
  numbers: (rng) => {
    const [v, k] = pick(rng, [[10, 0.25], [12, 0.4], [20, 0.5], [15, 0.3], [8, 0.2]] as const)
    return { v, k }
  },
  intro: (n) => `ארגז נזרק על רצפה במהירות ${n.v} מטר לשנייה ומחליק עד עצירה. מקדם החיכוך הקינטי ${f(n.k)}. (g = ${G})`,
  parts: [
    part<Stop>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוטה:', ask: () => 'מה גודל התאוטה?', answer: (n) => clean(n.k * G),
      hint: 'המסה מצטמצמת.', how: 'המקדם כפול g.', math: (n) => `a = ${f(n.k)} · ${G}` }),
    part<Stop>({ weight: 2, ...SECOND, sym: 't', uses: ['a'], got: 'הזמן:', ask: () => 'כמה זמן הוא מחליק?', answer: (n) => clean(n.v / (n.k * G)),
      hint: 'המהירות קטנה בקצב קבוע.', how: 'מהירות חלקי תאוטה.', math: (n) => `t = ${n.v} / ${f(clean(n.k * G))}` }),
    part<Stop>({ weight: 3, ...METER, sym: 'x', uses: ['a'], got: 'המרחק:', ask: () => 'איזה מרחק הוא עובר?', answer: (n) => clean(n.v ** 2 / (2 * n.k * G)),
      hint: 'מהירות סופית אפס.', how: 'המהירות בריבוע חלקי פעמיים התאוטה.', math: (n) => `x = ${n.v}² / (2 · ${f(clean(n.k * G))})`,
      mistakes: (n) => [{ value: clean(n.v ** 2 / (n.k * G)), explain: 'חסר 2 במכנה.' }] }),
  ],
  scene: (n) => {
    const a = n.k * G
    const T = n.v / a
    const friction = { to: 'left' as const, size: 1, text: 'f', color: '#b4232a' }
    return moveScene({ who: 'crate', forces: () => [friction], label: 'ארגז מחליק ונעצר', duration: T, meters: (n.v * T) / 2, position: (t) => n.v * t - (a * t * t) / 2 })
  },
})

type Tilted = { m: number; F: number; k: number }
const tiltedNormal = (n: Tilted) => clean(n.m * G - 0.6 * n.F)
const angled = extraQuestion<Tilted>({
  subtopicId: 'newton-8',
  id: 'newton-8-angled-pull',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m, F, k] = pick(rng, [[10, 50, 0.2], [5, 25, 0.4], [5, 30, 0.25], [10, 100, 0.5]] as const)
    return { m, F, k }
  },
  intro: (n) =>
    `מושכים ארגז של ${n.m} ק״ג על רצפה אופקית בכוח של ${n.F} ניוטון, בזווית 37 מעלות מעל האופק. מקדם החיכוך ${f(n.k)}. (g = ${G}, ${ANGLE})`,
  parts: [
    part<Tilted>({ weight: 3, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל?', answer: tiltedNormal,
      hint: 'הכוח מרים מעט את הארגז.', how: 'המשקל פחות הרכיב האנכי של הכוח.', math: (n) => `N = ${n.m} · ${G} − ${n.F} · 0.6`,
      mistakes: (n) => [{ value: clean(n.m * G), explain: 'שכחת את הרכיב האנכי של הכוח.' }] }),
    part<Tilted>({ weight: 3, ...FORCE, sym: 'f', uses: ['N'], got: 'החיכוך:', ask: () => 'מה כוח החיכוך?', answer: (n) => clean(n.k * tiltedNormal(n)),
      hint: 'החיכוך תלוי בנורמל.', how: 'מקדם כפול נורמל.', math: (n) => `f = ${f(n.k)} · ${f(tiltedNormal(n))}` }),
    part<Tilted>({ weight: 4, ...ACCEL, sym: 'a', uses: ['f'], got: 'התאוצה:', ask: () => 'מה תאוצת הארגז?', answer: (n) => clean((0.8 * n.F - n.k * tiltedNormal(n)) / n.m),
      hint: 'בכיוון האופקי רק רכיב של הכוח.', how: 'הרכיב האופקי פחות החיכוך, חלקי המסה.', math: (n) => `a = (${n.F} · 0.8 − ${f(clean(n.k * tiltedNormal(n)))}) / ${n.m}` }),
  ],
  scene: (n) => forcesScene({ label: 'ארגז נמשך בכוח אלכסוני', move: { kind: 'along', a: 2 }, bodies: [{ text: `${n.m} kg`, forces: [{ to: 'right', size: 1.5, text: `F = ${n.F} N, 37°`, tip: 37, color: '#6b2fa0' }, { to: 'right', size: 1.2, text: 'F·cos37°' }, { to: 'up', size: 0.8, text: 'F·sin37°' }, { to: 'left', size: 0.6, text: 'f', color: '#b4232a' }] }] }),
})

type Up = { v: number }
const UP_MU = 0.45
const upAccel = () => clean(G * (0.6 + 0.8 * UP_MU))
const downAccel = () => clean(G * (0.6 - 0.8 * UP_MU))
const upDistance = (n: Up) => clean(n.v ** 2 / (2 * upAccel()))
const upAndBack = extraQuestion<Up>({
  subtopicId: 'newton-9',
  id: 'newton-9-up-and-back',
  difficulty: 'hard',
  numbers: (rng) => ({ v: pick(rng, [4.8, 9.6, 14.4]) }),
  intro: (n) =>
    `גוף נזרק במעלה מדרון ארוך בזווית 37 מעלות, במהירות ${f(n.v)} מטר לשנייה. מקדם החיכוך ${UP_MU}. (g = ${G}, ${ANGLE})`,
  parts: [
    part<Up>({ weight: 3, ...METER, sym: 'x', got: 'המרחק בעלייה:', ask: () => 'איזה מרחק הוא עולה לאורך המדרון?', answer: upDistance,
      hint: 'בעלייה גם החיכוך וגם המשקל מאטים אותו.', how: 'התאוטה היא g כפול (sin ועוד μ כפול cos).', math: (n) => `x = ${f(n.v)}² / (2 · ${f(upAccel())})` }),
    part<Up>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה בירידה:', ask: () => 'מה תאוצתו בדרך למטה?', answer: downAccel,
      hint: 'החיכוך מתהפך.', how: 'g כפול (sin פחות μ כפול cos).', math: () => `a = ${G} · (0.6 − ${UP_MU} · 0.8)`,
      mistakes: () => [{ value: upAccel(), explain: 'בירידה החיכוך פועל במעלה המדרון.' }] }),
    part<Up>({ weight: 4, ...SPEED, sym: 'u', uses: ['x', 'a'], got: 'מהירות החזרה:', ask: () => 'באיזו מהירות הוא חוזר לנקודת הזריקה?', answer: (n) => clean(Math.sqrt(2 * downAccel() * upDistance(n))),
      hint: 'אותו מרחק, תאוצה אחרת.', how: 'שורש של פעמיים התאוצה כפול המרחק.', math: (n) => `u = √(2 · ${f(downAccel())} · ${f(upDistance(n))})`,
      mistakes: (n) => [{ value: n.v, explain: 'החיכוך לקח חלק מהמהירות.' }] }),
  ],
  scene: (n) => {
    const d = n.v ** 2 / (2 * upAccel())
    const T1 = n.v / upAccel()
    const T2 = Math.sqrt((2 * d) / downAccel())
    const L = d * 1.3
    return pathScene({ label: 'גוף עולה במדרון, נעצר ומחליק חזרה', looks: ['box'], slope: true, duration: T1 + T2, width: L * 0.8, height: L * 0.6, reveal: 0.25, lines: slopeLines(L),
      bodies: [(t) => onSlope(t <= T1 ? n.v * t - (upAccel() * t * t) / 2 : Math.max(0, d - (downAccel() * (t - T1) ** 2) / 2))] })
  },
})

type Wall = { m: number; mu: number; F2: number }
const pressed = (n: Wall, push: string) =>
  forcesScene({ label: 'ספר לחוץ אל קיר', hanging: true, string: false,
    decor: (c, { cx, h }) => {
      c.fillStyle = '#c9b8a0'
      c.fillRect(cx + 8, 0, 60, h)
      c.strokeStyle = '#8a7a63'
      c.lineWidth = 1
      for (let y = 14; y < h; y += 14) c.strokeRect(cx + 8, y, 60, 14)
    },
    bodies: [{ look: 'book', text: `${n.m} kg`, forces: [{ to: 'right', size: 1, text: push }, { to: 'left', size: 1, text: 'N', color: '#0a5cbd' }, { to: 'up', size: 0.9, text: 'f', color: '#b4232a' }, { to: 'down', size: 0.9, text: 'mg' }] }] })

const wall = extraQuestion<Wall>({
  subtopicId: 'newton-10',
  id: 'newton-10-wall',
  difficulty: 'medium',
  numbers: (rng) => {
    const [m, mu, F2] = pick(rng, [[2, 0.5, 20], [1, 0.4, 10], [3, 0.6, 30], [4, 0.5, 40]] as const)
    return { m, mu, F2 }
  },
  intro: (n) => `לוחצים ספר של ${n.m} ק״ג אל קיר בכוח אופקי. מקדם החיכוך בין הספר לקיר ${f(n.mu)}, גם סטטי וגם קינטי. (g = ${G})`,
  parts: [
    part<Wall>({ scene: (n) => pressed(n, 'F'), weight: 2, ...FORCE, sym: 'fₛ', got: 'החיכוך:', ask: () => 'הספר נשאר במקום. מה כוח החיכוך?', answer: (n) => clean(n.m * G),
      hint: 'בכיוון האנכי אין תנועה.', how: 'החיכוך מאזן את המשקל.', math: (n) => `fₛ = ${n.m} · ${G}` }),
    part<Wall>({ scene: (n) => pressed(n, 'F'), weight: 2, ...FORCE, sym: 'Fₘᵢₙ', uses: ['fₛ'], got: 'הכוח המינימלי:', ask: () => 'מה הכוח הקטן ביותר שמחזיק אותו?', answer: (n) => clean((n.m * G) / n.mu),
      hint: 'כאן הנורמל שווה לכוח הלחיצה.', how: 'המשקל חלקי המקדם.', math: (n) => `Fₘᵢₙ = (${n.m} · ${G}) / ${f(n.mu)}`,
      mistakes: (n) => [{ value: clean(n.m * G * n.mu), explain: 'צריך לחלק במקדם, לא לכפול.' }] }),
    part<Wall>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: (n) => `לוחצים רק ב־${n.F2} ניוטון. באיזו תאוצה הספר מחליק?`, answer: (n) => clean(G - (n.mu * n.F2) / n.m),
      hint: 'עכשיו החיכוך קטן מהמשקל.', how: 'המשקל פחות החיכוך, חלקי המסה.', math: (n) => `a = ${G} − (${f(n.mu)} · ${n.F2}) / ${n.m}`,
      mistakes: () => [{ value: G, explain: 'יש עדיין חיכוך.' }] }),
  ],
  scene: (n) => pressed(n, `F = ${n.F2} N`),
})

type Pair = { a: number; b: number; F: number }
const pushedPair = (n: Pair, fromFront?: boolean) =>
  touchingScene({ label: fromFront ? 'אותם ארגזים, נדחפים מהצד של ארגז ב' : 'שני ארגזים צמודים נדחפים', back: `${n.a} kg`, front: `${n.b} kg`, force: `${n.F} N`, fromFront })
const pairAccel = (n: Pair) => clean(n.F / (n.a + n.b))
const contact = extraQuestion<Pair>({
  subtopicId: 'newton-13',
  id: 'newton-13-touching',
  difficulty: 'hard',
  numbers: (rng) => {
    const [a, b, F] = pick(rng, [[3, 2, 20], [4, 1, 30], [6, 4, 50], [5, 3, 24]] as const)
    return { a, b, F }
  },
  intro: (n) =>
    `שני ארגזים צמודים על רצפה חלקה: ארגז א של ${n.a} ק״ג וארגז ב של ${n.b} ק״ג. כוח אופקי של ${n.F} ניוטון דוחף את ארגז א, וארגז א דוחף את ארגז ב.`,
  parts: [
    part<Pair>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה המשותפת?', answer: pairAccel,
      hint: 'שני הארגזים כגוף אחד.', scene: (n) => pushedPair(n), how: 'כוח חלקי סכום המסות.', math: (n) => `a = ${n.F} / (${n.a} + ${n.b})` }),
    part<Pair>({ weight: 3, ...FORCE, sym: 'N₁', uses: ['a'], got: 'כוח המגע:', ask: () => 'איזה כוח מפעיל ארגז א על ארגז ב?', answer: (n) => clean(n.b * pairAccel(n)),
      hint: 'על ארגז ב פועל בכיוון האופקי רק כוח המגע.', scene: (n) => pushedPair(n), how: 'המסה של ב כפול התאוצה.', math: (n) => `N₁ = ${n.b} · ${f(pairAccel(n))}`,
      mistakes: (n) => [{ value: n.F, explain: 'חלק מהכוח משמש להאצת ארגז א.' }] }),
    part<Pair>({ weight: 4, ...FORCE, sym: 'N₂', uses: ['a'], got: 'כוח המגע מהצד השני:', ask: (n) => `עכשיו אותו כוח של ${n.F} ניוטון דוחף את ארגז ב, מהצד השני. מה כוח המגע?`, answer: (n) => clean(n.a * pairAccel(n)),
      hint: 'התאוצה לא משתנה. מי נדחף עכשיו רק מכוח המגע?', how: 'המסה של א כפול התאוצה.', math: (n) => `N₂ = ${n.a} · ${f(pairAccel(n))}`,
      scene: (n) => pushedPair(n, true),
      mistakes: (n) => [{ value: clean(n.b * pairAccel(n)), explain: 'זה המקרה הקודם.' }] }),
  ],
  // השאלה כולה מתארת את שתי הדחיפות, ולכן רואים את שתיהן
  scene: (n) => inTurn([pushedPair(n), pushedPair(n, true)]),
})

export const frictionPractice = [start, stop, angled, upAndBack, wall, contact]

/* ---------- שלבים במפה ---------- */

type Ramp = { h: number; mu: number }
const rampAccel = (n: Ramp) => clean(G * (0.6 - 0.8 * n.mu))
const rampLength = (n: Ramp) => clean(n.h / 0.6)
const ramp = extraQuestion<Ramp>({
  subtopicId: 'newton-9',
  id: 'newton-9-ramp',
  title: 'הארגז על הרמפה',
  event: 'צריך להוריד ארגז ציוד מהמשאית על רמפה. כמה מהר הוא יגיע למטה?',
  win: 'הארגז הגיע למטה, והציוד שלם.',
  fail: 'הארגז התנגש בקצה הרמפה.',
  difficulty: 'medium',
  numbers: (rng) => {
    const [h, mu] = pick(rng, [[3, 0.3], [5.4, 0.5], [1.2, 0.25], [4.8, 0.25]] as const)
    return { h, mu }
  },
  intro: (n) =>
    `ארגז מתחיל להחליק ממנוחה מראש רמפה שגובהה ${f(n.h)} מטר וזוויתה 37 מעלות. מקדם החיכוך ${f(n.mu)}. (g = ${G}, ${ANGLE})`,
  parts: [
    part<Ramp>({ weight: 2, ...METER, sym: 'L', got: 'אורך הרמפה:', ask: () => 'מה אורך הרמפה?', answer: rampLength,
      hint: 'הגובה הוא הצלע שמול הזווית.', how: 'גובה חלקי sin.', math: (n) => `L = ${f(n.h)} / 0.6` }),
    part<Ramp>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה תאוצת הארגז?', answer: rampAccel,
      hint: 'המשקל מושך למטה והחיכוך מתנגד.', how: 'g כפול (sin פחות μ כפול cos).', math: (n) => `a = ${G} · (0.6 − ${f(n.mu)} · 0.8)`,
      mistakes: () => [{ value: clean(G * 0.6), explain: 'שכחת את החיכוך.' }] }),
    part<Ramp>({ weight: 3, ...SPEED, sym: 'v', uses: ['L', 'a'], got: 'המהירות בתחתית:', ask: () => 'באיזו מהירות הוא מגיע לתחתית?', answer: (n) => clean(Math.sqrt(2 * rampAccel(n) * rampLength(n))),
      hint: 'ממנוחה, לאורך כל הרמפה.', how: 'שורש של פעמיים התאוצה כפול האורך.', math: (n) => `v = √(2 · ${f(rampAccel(n))} · ${f(rampLength(n))})` }),
  ],
  scene: (n) => {
    const L = n.h / 0.6
    const a = G * (0.6 - 0.8 * n.mu)
    return pathScene({ label: 'ארגז מחליק במורד רמפה', looks: ['crate'], slope: true, duration: Math.sqrt((2 * L) / a), width: L * 0.8, height: n.h, lines: slopeLines(L),
      bodies: [(t) => onSlope(Math.max(0, L - (a * t * t) / 2))] })
  },
})

type Stack = { top: number; bottom: number; mu: number }
const stackMax = (n: Stack) => clean(n.mu * G)
const together = extraQuestion<Stack>({
  subtopicId: 'newton-11',
  id: 'newton-11-not-to-slide',
  title: 'המזוודה על העגלה',
  event: 'מזוודה מונחת על עגלה. כמה חזק מותר לדחוף בלי שתחליק?',
  win: 'העגלה הגיעה, והמזוודה עליה.',
  fail: 'המזוודה נשארה מאחור בשלג.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [top, bottom, mu] = pick(rng, [[2, 4, 0.3], [3, 6, 0.4], [5, 10, 0.2], [2, 8, 0.4]] as const)
    return { top, bottom, mu }
  },
  intro: (n) =>
    `מזוודה של ${n.top} ק״ג מונחת על עגלה של ${n.bottom} ק״ג, שנמצאת על רצפה חלקה. מקדם החיכוך הסטטי בין המזוודה לעגלה ${f(n.mu)}. (g = ${G})`,
  parts: [
    part<Stack>({ weight: 3, ...ACCEL, sym: 'aₘₐₓ', got: 'התאוצה המרבית:', ask: () => 'מה התאוצה הגדולה ביותר שבה המזוודה לא מחליקה?', answer: stackMax,
      hint: 'רק החיכוך מאיץ את המזוודה.', scene: (n) => onCart(n), how: 'המקדם כפול g.', math: (n) => `aₘₐₓ = ${f(n.mu)} · ${G}` }),
    part<Stack>({ weight: 3, ...FORCE, sym: 'F₁', uses: ['aₘₐₓ'], got: 'הכוח על העגלה:', ask: () => 'מה הכוח הגדול ביותר שאפשר להפעיל על העגלה?', answer: (n) => clean((n.top + n.bottom) * stackMax(n)),
      hint: 'שני הגופים מאיצים יחד.', scene: (n) => onCart(n), how: 'סכום המסות כפול התאוצה המרבית.', math: (n) => `F₁ = (${n.top} + ${n.bottom}) · ${f(stackMax(n))}`,
      mistakes: (n) => [{ value: clean(n.bottom * stackMax(n)), explain: 'הכוח מאיץ גם את המזוודה.' }] }),
    part<Stack>({ weight: 4, ...FORCE, sym: 'F₂', got: 'הכוח על המזוודה:', ask: () => 'עכשיו דוחפים בכוח אופקי את המזוודה, ולא את העגלה. מהו הכוח הגדול ביותר שבו המזוודה עדיין לא מחליקה על העגלה?', answer: (n) => clean((n.mu * n.top * G * (n.top + n.bottom)) / n.bottom),
      hint: 'עכשיו החיכוך הוא שמאיץ את העגלה.', scene: (n) => onCart(n, true), how: 'תאוצת העגלה היא חיכוך חלקי מסת העגלה, והכוח הוא סכום המסות כפול התאוצה הזאת.', math: (n) => `F₂ = (${n.top} + ${n.bottom}) · ((${f(n.mu)} · ${n.top} · ${G}) / ${n.bottom})`,
      mistakes: (n) => [{ value: clean((n.top + n.bottom) * stackMax(n)), explain: 'זה המקרה שבו דוחפים את העגלה.' }] }),
  ],
  scene: (n) => inTurn([onCart(n), onCart(n, true)]),
})

const onCart = (n: Stack, pushTop?: boolean) =>
  stackScene({ label: pushTop ? 'דוחפים את המזוודה שעל העגלה' : 'מזוודה על עגלה', load: 'suitcase', carrier: 'cart', top: `${n.top} kg`, bottom: `${n.bottom} kg`, pull: 'F', pushTop })

type Atwood = { a: number; b: number; t: number }
const atwoodAccel = (n: Atwood) => clean(((n.b - n.a) * G) / (n.a + n.b))
const atwood = extraQuestion<Atwood>({
  subtopicId: 'newton-7',
  id: 'newton-7-atwood',
  title: 'המנוף הידני',
  event: 'בנו מנוף פשוט: חבל, גלגלת ושני משקלים. מה יקרה כשעוזבים?',
  win: 'המטען עלה לאט ובבטחה.',
  fail: 'המשקל צנח ונשבר.',
  difficulty: 'medium',
  numbers: (rng) => {
    const [a, b, t] = pick(rng, [[2, 3, 2], [3, 5, 2], [1, 4, 1], [4, 6, 3]] as const)
    return { a, b, t }
  },
  intro: (n) => `שתי משקולות, ${n.a} ק״ג ו־${n.b} ק״ג, קשורות בחוט שעובר על גלגלת. משחררים אותן ממנוחה. הגלגלת והחוט קלים וחלקים. (g = ${G})`,
  parts: [
    part<Atwood>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה תאוצת המשקולות?', answer: atwoodAccel,
      hint: 'הכוח המניע הוא ההפרש בין המשקלים.', how: 'הפרש המשקלים חלקי סכום המסות.', math: (n) => `a = ((${n.b} − ${n.a}) · ${G}) / (${n.a} + ${n.b})` }),
    part<Atwood>({ weight: 2, ...FORCE, sym: 'T', uses: ['a'], got: 'המתיחות:', ask: () => 'מה המתיחות בחוט?', answer: (n) => clean(n.a * (G + atwoodAccel(n))),
      hint: 'כתבו את החוק השני על המשקולת הקלה.', how: 'המסה הקלה כפול (g ועוד התאוצה).', math: (n) => `T = ${n.a} · (${G} + ${f(atwoodAccel(n))})` }),
    part<Atwood>({ weight: 3, ...METER, sym: 'x', uses: ['a'], got: 'המרחק:', ask: (n) => `איזה מרחק עוברת כל משקולת במשך ${seconds(n.t)}?`, answer: (n) => clean((atwoodAccel(n) * n.t * n.t) / 2),
      hint: 'ממנוחה.', how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `x = (${f(atwoodAccel(n))} · ${n.t}²) / 2` }),
  ],
  scene: (n) => {
    const a = atwoodAccel(n)
    const half = (a * n.t * n.t) / 2
    const h = half * 2.5
    return pathScene({ label: 'שתי משקולות על גלגלת', looks: ['weight', 'weight'],
      decor: (c, { px, py }) => wheelAt(c, px(5), py(h * 1.1), (px(7) - px(3)) / 2), duration: n.t, width: 10, height: h * 1.2, lines: [[[3, h * 0.5], [3, h * 1.1], [7, h * 1.1], [7, h * 0.5]]],
      bodies: [(t) => [3, h * 0.5 + (a * t * t) / 2], (t) => [7, h * 0.5 - (a * t * t) / 2]] })
  },
})

type Measure = { M: number; m: number; h: number; t: number }
const measuredAccel = (n: Measure) => clean((2 * n.h) / n.t ** 2)
const measured = extraQuestion<Measure>({
  subtopicId: 'newton-8',
  id: 'newton-8-measure-friction',
  title: 'מודדים חיכוך',
  event: 'כדי לבחור מזחלת צריך לדעת כמה השולחן במעבדה מחוספס. מודדים עם משקולת וסטופר.',
  win: 'המדידה יצאה מדויקת.',
  fail: 'המקדם שגוי, והמזחלת נתקעה.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [M, m, h, t] = pick(rng, [[4, 2, 1, 1], [6, 4, 2, 2], [3, 2, 0.5, 1], [5, 3, 4, 2]] as const)
    return { M, m, h, t }
  },
  intro: (n) =>
    `גוף של ${n.M} ק״ג מונח על שולחן וקשור דרך גלגלת למשקולת תלויה של ${n.m} ק״ג. משחררים ממנוחה, והמשקולת יורדת ${f(n.h)} מטר בתוך ${seconds(n.t)}. (g = ${G})`,
  parts: [
    part<Measure>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה תאוצת המערכת?', answer: measuredAccel,
      hint: 'מהדרך ומהזמן, ממנוחה.', how: 'פעמיים הדרך חלקי הזמן בריבוע.', math: (n) => `a = (2 · ${f(n.h)}) / ${n.t}²` }),
    part<Measure>({ weight: 3, ...PURE, sym: 'μ', uses: ['a'], got: 'מקדם החיכוך:', ask: () => 'מה מקדם החיכוך בין הגוף לשולחן?', answer: (n) => clean((n.m * G - (n.M + n.m) * measuredAccel(n)) / (n.M * G)),
      hint: 'החוק השני על כל המערכת.', how: 'משקל המשקולת פחות החיכוך שווה לסכום המסות כפול התאוצה.', math: (n) => `μ = (${n.m} · ${G} − (${n.M} + ${n.m}) · ${f(measuredAccel(n))}) / (${n.M} · ${G})` }),
    part<Measure>({ weight: 4, ...FORCE, sym: 'T', uses: ['a'], got: 'המתיחות:', ask: () => 'מה המתיחות בחוט?', answer: (n) => clean(n.m * (G - measuredAccel(n))),
      hint: 'על המשקולת פועלים רק המשקל והחוט.', how: 'המסה התלויה כפול (g פחות התאוצה).', math: (n) => `T = ${n.m} · (${G} − ${f(measuredAccel(n))})`,
      mistakes: (n) => [{ value: clean(n.m * G), explain: 'המשקולת מאיצה, ולכן המתיחות קטנה מהמשקל.' }] }),
  ],
  scene: (n) => pulleyScene({ label: 'גוף על שולחן נמשך על ידי משקולת', load: 'weight', table: `${n.M} kg`, hanging: `${n.m} kg`, duration: n.t, acceleration: measuredAccel(n) }),
})

type Kick = { m: number; mu: number; F: number; t: number }
const kickAccel = (n: Kick) => clean(n.F / n.m - n.mu * G)
const kickSpeed = (n: Kick) => clean(kickAccel(n) * n.t)
const pushOff = extraQuestion<Kick>({
  subtopicId: 'newton-8',
  id: 'newton-8-push-and-let-go',
  title: 'דוחפים ועוזבים',
  event: 'צריך להחליק ארגז על פני הגשר עד הצד השני, בלי ללוות אותו.',
  win: 'הארגז נעצר בדיוק בצד השני.',
  fail: 'הארגז נתקע באמצע הגשר.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m, mu, F, t] = pick(rng, [[5, 0.2, 30, 3], [4, 0.25, 30, 2], [10, 0.5, 80, 5], [8, 0.25, 36, 5]] as const)
    return { m, mu, F, t }
  },
  intro: (n) =>
    `דוחפים ארגז של ${n.m} ק״ג ממנוחה בכוח אופקי של ${n.F} ניוטון במשך ${seconds(n.t)}, ואז עוזבים. מקדם החיכוך ${f(n.mu)}. (g = ${G})`,
  parts: [
    part<Kick>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות בעזיבה:', ask: () => 'מה מהירות הארגז ברגע העזיבה?', answer: kickSpeed,
      hint: 'קודם התאוצה, עם החיכוך.', how: 'תאוצה כפול זמן.', math: (n) => `v = (${n.F} / ${n.m} − ${f(n.mu)} · ${G}) · ${n.t}` }),
    part<Kick>({ weight: 3, ...METER, sym: 'x₁', uses: ['v'], got: 'הדרך בזמן הדחיפה:', ask: () => 'איזו דרך עבר בזמן הדחיפה?', answer: (n) => clean((kickSpeed(n) * n.t) / 2),
      hint: 'תאוצה קבועה ממנוחה.', how: 'מהירות ממוצעת כפול זמן.', math: (n) => `x₁ = (${f(kickSpeed(n))} · ${n.t}) / 2` }),
    part<Kick>({ weight: 4, ...METER, sym: 'x', uses: ['v', 'x₁'], got: 'כל הדרך:', ask: () => 'איזו דרך עבר הארגז מתחילת התנועה ועד שנעצר?', answer: (n) => clean((kickSpeed(n) * n.t) / 2 + kickSpeed(n) ** 2 / (2 * n.mu * G)),
      hint: 'אחרי העזיבה רק החיכוך פועל.', how: 'מוסיפים את מרחק העצירה.', math: (n) => `x = ${f(clean((kickSpeed(n) * n.t) / 2))} + ${f(kickSpeed(n))}² / (2 · ${f(n.mu)} · ${G})` }),
  ],
  scene: (n) => {
    const a = kickAccel(n)
    const v = a * n.t
    const d = n.mu * G
    const T = v / d
    const friction = { to: 'left' as const, size: 1, text: 'f', color: '#b4232a' }
    const push = { to: 'right' as const, size: n.F / (n.mu * n.m * G), text: `${n.F} N` }
    return moveScene({ who: 'crate', forces: (t) => (t <= n.t ? [push, friction] : [friction]), label: 'ארגז נדחף, ואז מחליק ונעצר', duration: n.t + T, meters: (v * n.t) / 2 + (v * T) / 2,
      position: (t) => (t <= n.t ? (a * t * t) / 2 : (v * n.t) / 2 + v * (t - n.t) - (d * (t - n.t) ** 2) / 2) })
  },
})

type Hold = { m: number; t: number }
const hold = extraQuestion<Hold>({
  subtopicId: 'newton-12',
  id: 'newton-12-hold-and-release',
  title: 'מחזיקים את החבית',
  event: 'חבית מים על מדרון קרח. מישהו מחזיק אותה בכוח אופקי, והידיים מתעייפות.',
  win: 'עצרתם את החבית בזמן.',
  fail: 'החבית התגלגלה אל הנחל.',
  difficulty: 'hard',
  numbers: (rng) => ({ m: pick(rng, [4, 8, 12, 16]), t: pick(rng, [1, 2]) }),
  intro: (n) =>
    `כוח אופקי מחזיק במנוחה גוף של ${n.m} ק״ג על מדרון חלק בזווית 37 מעלות. (g = ${G}, ${ANGLE})`,
  parts: [
    part<Hold>({ weight: 3, ...FORCE, sym: 'F', got: 'הכוח המחזיק:', ask: () => 'מה גודל הכוח האופקי?', answer: (n) => clean((n.m * G * 0.6) / 0.8),
      hint: 'לאורך המדרון הכוחות מתאזנים.', how: 'הרכיב של F לאורך המדרון שווה לרכיב של המשקל.', math: (n) => `F = (${n.m} · ${G} · 0.6) / 0.8`,
      mistakes: (n) => [{ value: clean(n.m * G * 0.6), explain: 'F אופקי, ורק חלק ממנו פועל לאורך המדרון.' }] }),
    part<Hold>({ weight: 3, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל?', answer: (n) => clean((n.m * G) / 0.8),
      hint: 'בכיוון האנכי הנורמל לבדו מחזיק את המשקל.', how: 'המשקל חלקי cos.', math: (n) => `N = (${n.m} · ${G}) / 0.8`,
      mistakes: (n) => [{ value: clean(n.m * G * 0.8), explain: 'הכוח האופקי לוחץ את הגוף אל המדרון ומגדיל את הנורמל.' }] }),
    part<Hold>({ weight: 4, ...METER, sym: 'x', got: 'המרחק:', ask: (n) => `מפסיקים להפעיל את הכוח. איזה מרחק יחליק הגוף במשך ${seconds(n.t)} מאותו רגע?`, answer: (n) => clean((G * 0.6 * n.t * n.t) / 2),
      hint: 'בלי הכוח, התאוצה היא רק מהמשקל.', how: 'התאוצה g כפול sin.', math: (n) => `x = (${G} · 0.6 · ${n.t}²) / 2` }),
  ],
  scene: (n) =>
    pathScene({ label: 'גוף מוחזק על מדרון', looks: ['barrel'], slope: true, duration: 1, width: 8, height: 6, reveal: 1, lines: slopeLines(10),
      bodies: [() => onSlope(5 + 0 * n.m)] }),
})

export const frictionVariants = [ramp, together, atwood, measured, pushOff, hold]

/* ---------- אתגרי בונוס, רמה ג בספר ---------- */

type Drop = { M: number; d: number; t: number; T: number }
const dropAccel = (n: Drop) => clean((n.d * G) / (2 * n.M + n.d))
const dropSpeed = (n: Drop) => clean(dropAccel(n) * n.t)
const detach = extraQuestion<Drop>({
  subtopicId: 'newton-7',
  id: 'newton-7-detach',
  title: 'המשקולת שנשרה',
  event: 'על המנוף נשרה פתאום חלק מהמשקל. האם המטען ייעצר?',
  win: 'ידעתם מה יקרה, ובלמתם בזמן.',
  fail: 'המטען המשיך לנוע ופגע בגלגלת.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [M, d, t, T] = pick(rng, [[2, 1, 2, 3], [4, 2, 3, 2], [3, 2, 2, 4], [1.5, 2, 1, 3]] as const)
    return { M, d, t, T }
  },
  intro: (n) =>
    `משני צידי גלגלת תלויות משקולות זהות של ${f(n.M)} ק״ג, ועל אחת מהן מונחת תוספת של ${n.d} ק״ג. משחררים ממנוחה, ואחרי ${seconds(n.t)} התוספת נושרת. (g = ${G})`,
  parts: [
    part<Drop>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה עם התוספת:', ask: () => 'מה התאוצה כשהתוספת מונחת?', answer: dropAccel,
      hint: 'ההפרש בין הצדדים הוא רק התוספת.', how: 'משקל התוספת חלקי כל המסה.', math: (n) => `a = (${n.d} · ${G}) / (2 · ${f(n.M)} + ${n.d})` }),
    part<Drop>({ weight: 4, ...SPEED, sym: 'v', uses: ['a'], got: 'המהירות ברגע הנשירה:', ask: () => 'מה המהירות ברגע שהתוספת נושרת?', answer: dropSpeed,
      hint: 'ממנוחה.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${f(dropAccel(n))} · ${n.t}` }),
    part<Drop>({ weight: 4, ...METER, sym: 'x', uses: ['v'], got: 'הדרך אחרי הנשירה:', ask: (n) => `איזו דרך עוברת כל משקולת במשך ${seconds(n.T)} שאחרי הנשירה?`, answer: (n) => clean(dropSpeed(n) * n.T),
      hint: 'עכשיו שני הצדדים שווים. מה שקול הכוחות?', how: 'אין תאוצה, והמהירות נשארת.', math: (n) => `x = ${f(dropSpeed(n))} · ${n.T}`,
      mistakes: (n) => [{ value: clean(dropSpeed(n) * n.T + (dropAccel(n) * n.T ** 2) / 2), explain: 'אחרי הנשירה אין יותר תאוצה.' }] }),
  ],
  scene: (n) => {
    const a = dropAccel(n)
    const h = (a * n.t * n.t) / 2 + a * n.t * n.T
    return pathScene({ label: 'שתי משקולות על גלגלת, ותוספת שנושרת', looks: ['weight', 'weight'],
      // התוספת מונחת על המשקולת השמאלית עד שהיא נושרת
      decor: (c, { t, px, py, skins }) => {
        wheelAt(c, px(5), py(h * 2.3), (px(7) - px(3)) / 2)
        const held = Math.min(t, n.t)
        const y = py(h * 1.1 + (a * held * held) / 2) - 14
        const fallen = Math.max(0, t - n.t)
        drawThing(c, 'coin', px(3) - (fallen > 0 ? 24 : 0), Math.min(py(0), y + fallen * fallen * 60), skins, 1.6)
      }, duration: n.t + n.T, width: 10, height: h * 2.4, reveal: 0.2, lines: [[[3, h * 1.1], [3, h * 2.3], [7, h * 2.3], [7, h * 1.1]]],
      bodies: [(t) => [3, h * 1.1 + (t <= n.t ? (a * t * t) / 2 : (a * n.t * n.t) / 2 + a * n.t * (t - n.t))], (t) => [7, h * 1.1 - (t <= n.t ? (a * t * t) / 2 : (a * n.t * n.t) / 2 + a * n.t * (t - n.t))]] })
  },
})

type Cart = { mu: number; m: number; M: number }
const cartAccel = (n: Cart) => clean(G / n.mu)
const cart = extraQuestion<Cart>({
  subtopicId: 'newton-11',
  id: 'newton-11-stuck-on-cart',
  title: 'הארגז שלא נופל',
  event: 'ארגז צמוד לחזית העגלה ואין שום דבר מתחתיו. באיזו תאוצה הוא יישאר באוויר?',
  win: 'העגלה האיצה, והארגז נשאר במקומו.',
  fail: 'הארגז נפל מתחת לגלגלים.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [mu, m, M] = pick(rng, [[0.5, 2, 8], [0.8, 4, 16], [0.4, 1, 9], [0.5, 3, 17]] as const)
    return { mu, m, M }
  },
  intro: (n) =>
    `ארגז של ${n.m} ק״ג צמוד לדופן הקדמית של עגלה של ${n.M} ק״ג, בלי לגעת ברצפה. מקדם החיכוך הסטטי בינו לדופן ${f(n.mu)}. לרצפה ולגלגלים אין חיכוך. (g = ${G})`,
  parts: [
    part<Cart>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה המינימלית:', ask: () => 'מה התאוצה הקטנה ביותר שבה הארגז לא מחליק?', answer: cartAccel,
      hint: 'הדופן מפעילה נורמל אופקי, והחיכוך צריך לשאת את המשקל.', how: 'מקדם כפול מסה כפול תאוצה שווה למשקל.', math: (n) => `a = ${G} / ${f(n.mu)}`,
      mistakes: (n) => [{ value: clean(G * n.mu), explain: 'זה הפוך: ככל שהמקדם קטן צריך תאוצה גדולה יותר.' }] }),
    part<Cart>({ weight: 4, ...FORCE, sym: 'N', uses: ['a'], got: 'הנורמל:', ask: () => 'איזה כוח לוחץ אז בין הארגז לדופן?', answer: (n) => clean(n.m * cartAccel(n)),
      hint: 'רק הנורמל מאיץ את הארגז.', how: 'מסה כפול תאוצה.', math: (n) => `N = ${n.m} · ${f(cartAccel(n))}` }),
    part<Cart>({ weight: 4, ...FORCE, sym: 'F', uses: ['a'], got: 'הכוח על העגלה:', ask: () => 'מהו הכוח האופקי הקטן ביותר שצריך להפעיל על העגלה כדי שהארגז לא יחליק כלפי מטה?', answer: (n) => clean((n.M + n.m) * cartAccel(n)),
      hint: 'העגלה והארגז מאיצים יחד.', how: 'סכום המסות כפול התאוצה.', math: (n) => `F = (${n.M} + ${n.m}) · ${f(cartAccel(n))}`,
      mistakes: (n) => [{ value: clean(n.M * cartAccel(n)), explain: 'הכוח מאיץ גם את הארגז.' }] }),
  ],
  scene: (n) => touchingScene({ label: 'ארגז צמוד לעגלה מאיצה', back: `${n.M} kg`, front: `${n.m} kg`, force: 'F', raised: true }),
})

type Slide = { m1: number; mu1: number; m2: number; mu2: number }
const slideAccel = (mu: number) => clean(G * (0.6 - 0.8 * mu))
const slideTogether = (n: Slide) => clean((n.m1 * slideAccel(n.mu1) + n.m2 * slideAccel(n.mu2)) / (n.m1 + n.m2))
const chase = extraQuestion<Slide>({
  subtopicId: 'newton-12',
  id: 'newton-12-pushing-down',
  title: 'שני ארגזים במדרון',
  event: 'שני ארגזים מחליקים צמודים במדרון. העליון חלק יותר ודוחף את התחתון.',
  win: 'ידעתם כמה חזק הם נלחצים, והאריזה החזיקה.',
  fail: 'הארגז התחתון נמעך.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [m1, mu1, m2, mu2] = pick(rng, [[2, 0.2, 2, 0.45], [3, 0.25, 2, 0.5], [1, 0.25, 3, 0.5], [2, 0.25, 3, 0.5]] as const)
    return { m1, mu1, m2, mu2 }
  },
  intro: (n) =>
    `שני ארגזים צמודים מחליקים במורד מדרון בזווית 37 מעלות. העליון: ${n.m1} ק״ג, מקדם חיכוך ${f(n.mu1)}. התחתון: ${n.m2} ק״ג, מקדם חיכוך ${f(n.mu2)}. (g = ${G}, ${ANGLE})`,
  parts: [
    part<Slide>({ weight: 3, ...ACCEL, sym: 'a₁', got: 'תאוצת העליון לבדו:', ask: () => 'באיזו תאוצה היה העליון מחליק לבדו?', answer: (n) => slideAccel(n.mu1),
      hint: 'מדרון עם חיכוך.', how: 'g כפול (sin פחות μ כפול cos).', math: (n) => `a₁ = ${G} · (0.6 − ${f(n.mu1)} · 0.8)` }),
    part<Slide>({ weight: 4, ...ACCEL, sym: 'a', uses: ['a₁'], got: 'התאוצה המשותפת:', ask: () => 'מה התאוצה כשהם צמודים?', answer: slideTogether,
      hint: 'כוח המגע פנימי, ומצטמצם.', how: 'סכום הכוחות על שניהם חלקי סכום המסות.', math: (n) => `a = (${n.m1} · ${f(slideAccel(n.mu1))} + ${n.m2} · ${f(slideAccel(n.mu2))}) / (${n.m1} + ${n.m2})`,
      lead: (n) => [{ text: 'התאוצה של התחתון לבדו, באותה דרך.', math: `a₂ = ${G} · (0.6 − ${f(n.mu2)} · 0.8) = ${f(slideAccel(n.mu2))} m/s²` }] }),
    part<Slide>({ weight: 4, ...FORCE, sym: 'N', uses: ['a'], got: 'כוח המגע:', ask: () => 'איזה כוח מפעיל הארגז העליון על התחתון?', answer: (n) => clean(n.m2 * (slideTogether(n) - slideAccel(n.mu2))),
      hint: 'התחתון מאיץ מהר יותר ממה שהיה מאיץ לבדו.', how: 'המסה התחתונה כפול תוספת התאוצה.', math: (n) => `N = ${n.m2} · (${f(slideTogether(n))} − ${f(slideAccel(n.mu2))})` }),
  ],
  scene: (n) => {
    const a = slideTogether(n)
    const T = 1.5
    const d = (a * T * T) / 2
    const L = d * 1.5 + 2
    return pathScene({ label: 'שני ארגזים צמודים מחליקים במדרון', looks: ['crate', 'crate'], slope: true, duration: T, width: L * 0.8, height: L * 0.6, lines: slopeLines(L), reveal: 0.4,
      bodies: [(t) => onSlope(L - (a * t * t) / 2), (t) => onSlope(L - 0.8 - (a * t * t) / 2)] })
  },
})

export const frictionBonus = [detach, cart, chase]
