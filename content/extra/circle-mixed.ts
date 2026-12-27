import { around, circleScene, coneScene } from '../../src/engine/circle'
import { flightScene, moveScene } from '../../src/engine/scenes'
import { inTurn } from '../../src/engine/sequence'
import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { qty } from '../quantity'
import { part } from '../section'
import { one, PI, two } from '../circle/symbols'
import { extraQuestion } from './question'

/*
 * שלבים שמשלבים תנועה מעגלית עם נושאים קודמים: זריקה אופקית, בלימה וחיכוך, תנועה בתאוצה, מפגש ומעלית.
 */

const METER = { unit: 'מטר', sign: 'm' }
const SECOND = { unit: 'שניות', sign: 's' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const FORCE = { unit: 'ניוטון', sign: 'N' }
const KG = { unit: 'קילוגרם', sign: 'kg' }

/** זמן הנפילה מגובה h */
export const fallTime = (h: number) => Math.sqrt((2 * h) / G)
const fallScene = (label: string, h: number, v: number) => flightScene({ label, duration: fallTime(h), from: h, across: v, look: 'ball' })
const impact = (v: number, h: number) => Math.hypot(v, G * fallTime(h))

/* ---------- חוט שנקרע, ומשם זריקה אופקית ---------- */

export type Cut = { R: number; rev: number; h: number }
export const cutSpeed = (n: Cut) => 2 * PI * n.R * n.rev
const cutSpin = (n: Cut) => circleScene({ label: 'כדור קשור בחוט מסתובב על שולחן חלק', R: n.R, s: around(cutSpeed(n)), link: 'rope', duration: Math.min(8, 3 / n.rev) })
const cutFall = (n: Cut) => fallScene('החוט נקרע, והכדור עף מהשולחן', n.h, cutSpeed(n))

const cut = extraQuestion<Cut>({
  subtopicId: 'circle-2',
  id: 'circle-2-cut',
  title: 'החוט נקרע',
  event: 'בדוכן היריד מסובבים כדור על שולחן, והחוט נקרע בדיוק כשהכדור בקצה. איפה לחפש אותו?',
  win: 'הלכתם ישר אל הנקודה שבה הכדור נחת.',
  fail: 'חיפשתם את הכדור מתחת לשולחן, והוא כבר רחוק משם.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [R, rev, h] = pick(rng, [[0.5, 2, 0.8], [1, 1, 1.25], [0.5, 1, 1.8], [1, 2, 0.45]] as const)
    return { R, rev, h }
  },
  intro: (n) =>
    `כדור קשור בחוט שאורכו ${qty(n.R, 'm')} ומסתובב על שולחן אופקי חלק שגובהו ${qty(n.h, 'm')}, בקצב של ${qty(n.rev, 'סיבובים')} בשנייה. כשהכדור בקצה השולחן החוט נקרע. \u2066(g = ${G})\u2069`,
  parts: [
    part<Cut>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות ברגע הקריעה:', ask: () => 'מהי מהירות הכדור ברגע שהחוט נקרע?', answer: (n) => one(cutSpeed(n)),
      hint: 'בשנייה אחת עוברים כמה היקפים.', how: 'היקף המעגל כפול מספר הסיבובים בשנייה.', math: (n) => `v = 2 · π · ${n.R} · ${n.rev}`, scene: cutSpin }),
    part<Cut>({ weight: 3, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן ייקח לכדור להגיע לרצפה?', answer: (n) => one(fallTime(n.h)),
      hint: 'בציר האנכי זו נפילה חופשית.', how: 'בציר האנכי הכדור מתחיל בלי מהירות.', math: (n) => `t = √((2 · ${n.h}) / ${G})`, scene: cutFall }),
    part<Cut>({ weight: 4, ...METER, sym: 'd', uses: ['v', 't'], got: 'המרחק האופקי:', ask: () => 'באיזה מרחק אופקי מקצה השולחן ינחת הכדור?', answer: (n) => one(cutSpeed(n) * fallTime(n.h)),
      hint: 'בציר האופקי המהירות לא משתנה.', how: 'מהירות כפול זמן.', math: (n) => `d = ${f(two(cutSpeed(n)))} · ${f(two(fallTime(n.h)))}`, scene: cutFall }),
    part<Cut>({ weight: 4, ...SPEED, sym: 'u', uses: ['v', 't'], got: 'מהירות הפגיעה:', ask: () => 'מהו גודל מהירות הכדור ברגע הפגיעה ברצפה?', answer: (n) => one(impact(cutSpeed(n), n.h)),
      hint: 'שני רכיבים מאונכים זה לזה.', how: 'פיתגורס על הרכיב האופקי והאנכי.', math: (n) => `u = √(${f(two(cutSpeed(n)))}² + (${G} · ${f(two(fallTime(n.h)))})²)`, scene: cutFall }),
  ],
  scene: (n) => inTurn([cutSpin(n), cutFall(n)]),
})

/* ---------- יוצאים מהכיכר ובולמים ---------- */

export type Exit = { R: number; T: number; mu: number }
export const exitSpeed = (n: Exit) => (2 * PI * n.R) / n.T
export const brakeAccel = (n: Exit) => n.mu * G
const exitSpin = (n: Exit) => circleScene({ label: 'מכונית מסתובבת בכיכר במהירות קבועה', R: n.R, s: around(exitSpeed(n)), who: 'car', duration: Math.min(8, n.T) })
const exitBrake = (n: Exit) => {
  const [v, a] = [exitSpeed(n), brakeAccel(n)]
  const T = v / a
  return moveScene({ label: 'המכונית יוצאת מהכיכר ובולמת', who: 'car', duration: T, meters: (v * T) / 2, position: (t) => v * t - (a * t * t) / 2, marks: false, reveal: 0.3 })
}

const exit = extraQuestion<Exit>({
  subtopicId: 'circle-3',
  id: 'circle-3-exit-brake',
  title: 'יוצאים מהכיכר',
  event: 'אתם יוצאים מהכיכר שליד היריד, ופתאום ילד עם בלון ענק חוצה את הכביש.',
  win: 'עצרתם בזמן, והבלון המשיך לדרכו.',
  fail: 'חשבתם שהבלימה קצרה יותר. הבלון לא שרד.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [R, T, mu] = pick(rng, [[20, 10, 0.5], [30, 15, 0.4], [25, 10, 0.6], [40, 20, 0.5]] as const)
    return { R, T, mu }
  },
  intro: (n) =>
    `מכונית מסתובבת בכיכר שרדיוסה ${qty(n.R, 'm')}, ומשלימה סיבוב ב־${qty(n.T, 's')}. היא יוצאת לכביש ישר באותה מהירות, ובולמת עד לעצירה. מקדם החיכוך הקינטי בין הגלגלים הנעולים לכביש ${f(n.mu)}. \u2066(g = ${G})\u2069`,
  parts: [
    part<Exit>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות ביציאה:', ask: () => 'באיזו מהירות יוצאת המכונית מהכיכר?', answer: (n) => one(exitSpeed(n)),
      hint: 'היקף חלקי זמן המחזור.', how: 'ההיקף חלקי זמן המחזור.', math: (n) => `v = (2 · π · ${n.R}) / ${n.T}`, scene: exitSpin }),
    part<Exit>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוטה:', ask: () => 'מהו גודל התאוטה בזמן הבלימה?', answer: (n) => one(brakeAccel(n)),
      hint: 'רק החיכוך פועל לאורך הכביש.', how: 'm · a = μ · m · g, והמסה מצטמצמת.', math: (n) => `a = ${n.mu} · ${G}`, scene: exitBrake }),
    part<Exit>({ weight: 4, ...METER, sym: 'd', uses: ['v', 'a'], got: 'מרחק הבלימה:', ask: () => 'איזו דרך תעבור המכונית עד לעצירה?', answer: (n) => one(exitSpeed(n) ** 2 / (2 * brakeAccel(n))),
      hint: 'נוסחה בלי זמן: המהירות בסוף היא 0.', how: 'v² = 2 · a · d', math: (n) => `d = ${f(two(exitSpeed(n)))}² / (2 · ${f(brakeAccel(n))})`, scene: exitBrake }),
  ],
  scene: (n) => inTurn([exitSpin(n), exitBrake(n)]),
})

/* ---------- מאיצים בישר ואז נכנסים לסיבוב ---------- */

export type Enter = { a: number; d: number; mu: number }
export const enterSpeed = (n: Enter) => Math.sqrt(2 * n.a * n.d)
export const enterRadius = (n: Enter) => enterSpeed(n) ** 2 / (n.mu * G)
const enterRun = (n: Enter) => {
  const T = enterSpeed(n) / n.a
  return moveScene({ label: 'אופנוע מאיץ בקטע ישר לפני סיבוב', who: 'motorcycle', duration: T, meters: n.d, position: (t) => (n.a * t * t) / 2, marks: false, reveal: 0.5 })
}
const enterBend = (n: Enter) =>
  circleScene({ label: 'האופנוע נכנס לסיבוב', R: Math.round(enterRadius(n)), radius: 'R', s: around(enterSpeed(n)), who: 'motorcycle', duration: Math.min(8, (2 * PI * enterRadius(n)) / enterSpeed(n)) })

const enter = extraQuestion<Enter>({
  subtopicId: 'circle-3',
  id: 'circle-3-enter-bend',
  title: 'לפני הסיבוב',
  event: 'בתחרות האופנועים מאיצים בקטע ישר ונכנסים ישר לסיבוב. צריך לתכנן את הסיבוב מראש.',
  win: 'הסיבוב תוכנן נכון, והרוכב עבר אותו בבטחה.',
  fail: 'הסיבוב חד מדי, והרוכב נחת בערימת הקש.',
  difficulty: 'challenge',
  numbers: (rng) => {
    const [a, d, mu] = pick(rng, [[2, 100, 0.5], [4, 50, 0.4], [3, 37.5, 0.5], [2, 25, 0.25]] as const)
    return { a, d, mu }
  },
  intro: (n) =>
    `אופנוע מתחיל לנוע ממנוחה בתאוצה של ${qty(n.a, 'm/s²')} לאורך ${qty(n.d, 'm')} של כביש ישר, ונכנס לסיבוב אופקי במהירות שאליה הגיע. מקדם החיכוך הסטטי בסיבוב ${f(n.mu)}. \u2066(g = ${G})\u2069`,
  parts: [
    part<Enter>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות בכניסה:', ask: () => 'באיזו מהירות נכנס האופנוע לסיבוב?', answer: (n) => one(enterSpeed(n)),
      hint: 'נוסחה בלי זמן.', how: 'v² = 2 · a · d', math: (n) => `v = √(2 · ${n.a} · ${n.d})`, scene: enterRun }),
    part<Enter>({ weight: 4, ...METER, sym: 'R', uses: ['v'], got: 'הרדיוס הקטן ביותר:', ask: () => 'מהו הרדיוס הקטן ביותר של סיבוב שאפשר לעבור במהירות הזאת בלי להחליק?', answer: (n) => one(enterRadius(n)),
      hint: 'החיכוך המרבי שווה למסה כפול התאוצה הצנטריפטלית.', how: 'μₛ · g = v² / R', math: (n) => `R = ${f(two(enterSpeed(n)))}² / (${n.mu} · ${G})`, scene: enterBend }),
    part<Enter>({ weight: 4, ...METER, sym: '|Δr|', id: 'disp', uses: ['R'], got: 'ההעתק ברבע הסיבוב:', ask: () => 'בסיבוב ברדיוס הזה האופנוע עובר רבע מעגל. מהו גודל ההעתק שלו ברבע הזה?', answer: (n) => one(Math.SQRT2 * enterRadius(n)),
      hint: 'ההעתק הוא הקו הישר מתחילת הרבע לסופו.', how: 'שני רדיוסים מאונכים ומיתר ביניהם.', math: (n) => `|Δr| = √2 · ${f(two(enterRadius(n)))}`, scene: enterBend }),
  ],
  scene: (n) => inTurn([enterRun(n), enterBend(n)]),
})

/* ---------- נפילה מראש גלגל ענק ---------- */

export type Drop = { R: number; v: number; m: number }
export const dropHeight = (n: Drop) => 2 * n.R
export const dropSeat = (n: Drop) => n.m * (G - (n.v * n.v) / n.R)
const dropWheel = (n: Drop) => circleScene({ label: 'תא בגלגל ענק מסתובב', R: n.R, s: around(n.v), vertical: true, from: Math.PI / 2, who: 'cart', duration: Math.min(8, (2 * PI * n.R) / n.v) })
const dropFall = (n: Drop) => fallScene('צעצוע נשמט מהתא בנקודה העליונה', dropHeight(n), n.v)

const drop = extraQuestion<Drop>({
  subtopicId: 'circle-5',
  id: 'circle-5-drop',
  title: 'הדובי נפל מהגלגל',
  event: 'ילדה בגלגל הענק מפילה את הדובי שלה בדיוק בנקודה העליונה. ההורים למטה מחפשים אותו.',
  win: 'תפסתם את הדובי במקום הנכון.',
  fail: 'הדובי נחת על מוכר הצמר גפן המתוק.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [R, v, m] = pick(rng, [[10, 5, 30], [22.5, 10, 40], [2.5, 4, 20], [40, 10, 50]] as const)
    return { R, v, m }
  },
  intro: (n) =>
    `גלגל ענק שרדיוסו ${qty(n.R, 'm')} מסתובב כך שמהירות התאים ${qty(n.v, 'm/s')}. הנקודה התחתונה כמעט בגובה הקרקע. ילדה שמסתה ${qty(n.m, 'kg')} יושבת בתא, ובנקודה העליונה נשמט מידה דובי. התנגדות האוויר זניחה. \u2066(g = ${G})\u2069`,
  parts: [
    part<Drop>({ weight: 3, ...FORCE, sym: 'N', got: 'הכוח מהמושב:', ask: () => 'איזה כוח מפעיל המושב על הילדה בנקודה העליונה?', answer: (n) => one(dropSeat(n)),
      hint: 'בראש מרכז המעגל מתחתיה.', how: 'm · g − N = m · v² / R', math: (n) => `N = ${n.m} · (${G} − ${n.v}² / ${n.R})`, scene: dropWheel }),
    part<Drop>({ weight: 3, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן ייקח לדובי להגיע לקרקע?', answer: (n) => one(fallTime(dropHeight(n))),
      hint: 'הגובה הוא קוטר, והמהירות ברגע הנפילה אופקית.', how: 'נפילה מגובה 2R.', math: (n) => `t = √((2 · ${dropHeight(n)}) / ${G})`, scene: dropFall }),
    part<Drop>({ weight: 4, ...METER, sym: 'd', uses: ['t'], got: 'המרחק האופקי:', ask: () => 'באיזה מרחק אופקי מהנקודה שמתחת לראש הגלגל ינחת הדובי?', answer: (n) => one(n.v * fallTime(dropHeight(n))),
      hint: 'הדובי יוצא במהירות של התא.', how: 'מהירות כפול זמן.', math: (n) => `d = ${n.v} · ${f(two(fallTime(dropHeight(n))))}`, scene: dropFall }),
    part<Drop>({ weight: 4, ...SPEED, sym: 'u', uses: ['t'], got: 'מהירות הפגיעה:', ask: () => 'מהו גודל מהירות הדובי ברגע הפגיעה?', answer: (n) => one(impact(n.v, dropHeight(n))),
      hint: 'שני רכיבים מאונכים.', how: 'פיתגורס.', math: (n) => `u = √(${n.v}² + (${G} · ${f(two(fallTime(dropHeight(n))))})²)`, scene: dropFall }),
  ],
  scene: (n) => inTurn([dropWheel(n), dropFall(n)]),
})

/* ---------- תחתית הלולאה, כמו במעלית ---------- */

export type Scale = { R: number; v: number; m: number }
export const loopAccel = (n: Scale) => (n.v * n.v) / n.R
export const loopSeat = (n: Scale) => n.m * (G + loopAccel(n))
const bottom = (n: Scale) => circleScene({ label: 'קרון עובר בתחתית לולאה', R: n.R, s: around(n.v), vertical: true, who: 'wagon', duration: Math.min(8, (2 * PI * n.R) / n.v) })

const scale = extraQuestion<Scale>({
  subtopicId: 'circle-5',
  id: 'circle-5-scale',
  title: 'המשקל ברכבת ההרים',
  event: 'חבר טוען שבתחתית הלולאה הוא ״שוקל״ הרבה יותר. מתערבים איתו, ומחשבים.',
  win: 'ניצחתם בהתערבות, והחבר קונה גלידה.',
  fail: 'הפסדתם בהתערבות. הגלידה עליכם.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [R, v, m] = pick(rng, [[10, 10, 60], [20, 20, 50], [8, 12, 70], [15, 15, 80]] as const)
    return { R, v, m }
  },
  intro: (n) => `אדם שמסתו ${qty(n.m, 'kg')} יושב בקרון שעובר בתחתית לולאה שרדיוסה ${qty(n.R, 'm')}, במהירות ${qty(n.v, 'm/s')}. \u2066(g = ${G})\u2069`,
  parts: [
    part<Scale>({ weight: 3, ...ACCEL, sym: 'aᵣ', got: 'התאוצה:', ask: () => 'מהי תאוצת הקרון בתחתית?', answer: (n) => one(loopAccel(n)),
      hint: 'היא פונה אל המרכז, כלפי מעלה.', how: 'תאוצה צנטריפטלית.', math: (n) => `aᵣ = ${n.v}² / ${n.R}` }),
    part<Scale>({ weight: 3, ...FORCE, sym: 'N', uses: ['aᵣ'], got: 'הכוח מהמושב:', ask: () => 'איזה כוח מפעיל המושב על האדם?', answer: (n) => one(loopSeat(n)),
      hint: 'כמו במעלית שמאיצה כלפי מעלה.', how: 'N − m · g = m · aᵣ', math: (n) => `N = ${n.m} · (${G} + ${f(two(loopAccel(n)))})` }),
    part<Scale>({ weight: 4, ...KG, sym: 'M', uses: ['N'], got: 'מה שהמאזניים מראים:', ask: () => 'אילו היו מאזני אדם על המושב, איזו מסה הם היו מראים?', answer: (n) => one(loopSeat(n) / G),
      hint: 'מאזניים מודדים את הכוח, ומחלקים אותו ב־g.', how: 'הכוח חלקי g.', math: (n) => `M = ${f(two(loopSeat(n)))} / ${G}` }),
  ],
  scene: bottom,
})

/* ---------- שני רצים במסלול עגול ---------- */

export type Meet = { R: number; v1: number; v2: number }
export const meetTime = (n: Meet) => (2 * PI * n.R) / (n.v1 + n.v2)
const meetAngle = (n: Meet) => (2 * PI * n.v1) / (n.v1 + n.v2)
export const meetChord = (n: Meet) => 2 * n.R * Math.abs(Math.sin(meetAngle(n) / 2))
const meetScene = (n: Meet) =>
  circleScene({ label: 'שני רצים יוצאים מאותה נקודה לכיוונים מנוגדים', R: n.R, s: around(n.v1), second: around(-n.v2), who: 'person', duration: meetTime(n) * 1.1 })

const meet = extraQuestion<Meet>({
  subtopicId: 'circle-1',
  id: 'circle-1-meet',
  title: 'שני רצים, מסלול אחד',
  event: 'שני חברים יוצאים מאותה נקודה על המסלול, אחד לכל כיוון. איפה הם ייפגשו?',
  win: 'חיכיתם להם עם מים בדיוק בנקודת המפגש.',
  fail: 'חיכיתם בצד הלא נכון של המסלול.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [R, v1, v2] = pick(rng, [[30, 4, 4], [50, 6, 4], [40, 5, 3], [60, 3, 6]] as const)
    return { R, v1, v2 }
  },
  intro: (n) => `שני רצים יוצאים באותו רגע מאותה נקודה על מסלול עגול שרדיוסו ${qty(n.R, 'm')}, לכיוונים מנוגדים. מהירות הראשון ${qty(n.v1, 'm/s')}, ומהירות השני ${qty(n.v2, 'm/s')}.`,
  parts: [
    part<Meet>({ weight: 3, ...SECOND, sym: 't', got: 'זמן המפגש:', ask: () => 'כעבור כמה זמן ייפגשו?', answer: (n) => one(meetTime(n)),
      hint: 'ביחד הם עוברים היקף שלם.', how: 'ההיקף חלקי סכום המהירויות.', math: (n) => `t = (2 · π · ${n.R}) / (${n.v1} + ${n.v2})` }),
    part<Meet>({ weight: 3, ...METER, sym: 'Δs₁', uses: ['t'], got: 'הדרך של הראשון:', ask: () => 'איזו דרך עבר הרץ הראשון עד המפגש?', answer: (n) => one(n.v1 * meetTime(n)),
      hint: 'מהירות כפול זמן.', how: 'מהירות כפול זמן.', math: (n) => `Δs₁ = ${n.v1} · ${f(two(meetTime(n)))}` }),
    part<Meet>({ weight: 4, ...METER, sym: '|Δr|', id: 'disp', uses: ['Δs₁'], got: 'ההעתק:', ask: () => 'מהו גודל ההעתק של הרץ הראשון מהזינוק ועד המפגש?', answer: (n) => one(meetChord(n)),
      hint: 'מצאו את הזווית שעבר, ואז את המיתר.', how: 'המיתר: 2R כפול סינוס חצי הזווית.', math: (n) => `|Δr| = 2 · ${n.R} · |sin(${f(two(meetAngle(n) / 2))})|` }),
  ],
  scene: meetScene,
})

/* ---------- מטוטלת קונית שנקרעת ---------- */

export type Cone = { L: number; m: number; h: number }
export const coneTension = (n: Cone) => (n.m * G) / 0.8
export const coneSpeed = (n: Cone) => Math.sqrt(G * n.L * 0.6 * 0.75)
const coneSpin = (n: Cone) => coneScene({ label: 'כיסא בקרוסלת שרשראות', angle: 37, length: `L = ${n.L} m` })
const coneFall = (n: Cone) => fallScene('נעל נשמטת מהכיסא', n.h, coneSpeed(n))

const cone = extraQuestion<Cone>({
  subtopicId: 'circle-3',
  id: 'circle-3-shoe',
  title: 'הנעל שעפה',
  event: 'בקרוסלת השרשראות נשמטת למישהו נעל באמצע הסיבוב.',
  win: 'מצאתם את הנעל לפני שהכלב מצא אותה.',
  fail: 'הכלב מצא את הנעל ראשון.',
  difficulty: 'challenge',
  numbers: (rng) => {
    const [L, m, h] = pick(rng, [[2, 4, 1.25], [8, 40, 3.2], [2, 8, 1.8], [8, 20, 5]] as const)
    return { L, m, h }
  },
  intro: (n) =>
    `בקרוסלת שרשראות כיסא עם ילד (מסה כוללת ${qty(n.m, 'kg')}) תלוי על שרשרת שאורכה ${qty(n.L, 'm')}, והיא יוצרת זווית של \u206637°\u2069 עם האנך. נקודת התלייה ממוקמת כך שהכיסא נע בגובה ${qty(n.h, 'm')} מעל הקרקע, ורדיוס הסיבוב ${qty(two(n.L * 0.6), 'm')}. (sin37° = 0.6, cos37° = 0.8, g = ${G})`,
  parts: [
    part<Cone>({ weight: 3, ...FORCE, sym: 'T', got: 'המתיחות:', ask: () => 'מהי המתיחות בשרשרת?', answer: (n) => one(coneTension(n)),
      hint: 'בציר האנכי אין תאוצה.', how: 'T · cos37° = m · g', math: (n) => `T = (${n.m} · ${G}) / 0.8`, scene: coneSpin }),
    part<Cone>({ weight: 4, ...SPEED, sym: 'v', uses: ['T'], got: 'המהירות:', ask: () => 'מהי מהירות הכיסא?', answer: (n) => one(coneSpeed(n)),
      hint: 'הרכיב האופקי של המתיחות פונה אל המרכז.', how: `tan37° = v² / (g · R)`, math: (n) => `v = √(${G} · ${f(two(n.L * 0.6))} · 0.75)`, scene: coneSpin }),
    part<Cone>({ weight: 4, ...METER, sym: 'd', uses: ['v'], got: 'המרחק:', ask: () => 'נעל נשמטת מהילד. איזה מרחק אופקי תעבור עד שתפגע בקרקע?', answer: (n) => one(coneSpeed(n) * fallTime(n.h)),
      hint: 'מאותו רגע זו זריקה אופקית.', how: 'זמן הנפילה כפול המהירות.', math: (n) => `d = ${f(two(coneSpeed(n)))} · √((2 · ${n.h}) / ${G})`, scene: coneFall }),
  ],
  scene: (n) => inTurn([coneSpin(n), coneFall(n)]),
})

export const circleMixed = [cut, exit, enter, drop, scale, meet, cone]
