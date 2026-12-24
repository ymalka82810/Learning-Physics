import { drawThing } from '../../src/engine/things'
import { flightScene } from '../../src/engine/scenes'
import { clean, G } from '../../src/physics/dynamics'
import { fallDistance, fallSpeed, fallTime } from '../../src/physics/flight'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { pick } from '../../src/questions/random'
import { part } from '../section'
import { pathScene, airdropScene } from './book-scenes'
import { extraQuestion } from './question'

/*
 * שאלות בסגנון הפרקים ״נפילה חופשית וזריקה אנכית״ ו״תנועה במישור״ (זריקה אופקית) של ספר הקורס,
 * בניסוח ובמספרים משלנו. רמה א בספר היא אצלנו בינונית, רמה ב קשה, ורמה ג היא אתגרי הבונוס.
 */

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
const AIR = () => `התנגדות האוויר זניחה. (g = ${G})`
/** המהירות בפגיעה, אחרי שמהירות אנכית v0 עברה ירידה של drop */
const landing = (v0: number, drop: number) => clean(Math.sqrt(v0 ** 2 + 2 * G * drop))

/* ---------- תרגול בלבד ---------- */

type Tower = { h: number; t: number }
const tower = extraQuestion<Tower>({
  subtopicId: 'fall-1',
  id: 'fall-1-tower',
  difficulty: 'medium',
  numbers: (rng) => ({ h: pick(rng, [125, 180, 245]), t: pick(rng, [2, 3, 4]) }),
  intro: (n) => `אבן ניתקת ממנוחה מראש מגדל בגובה ${n.h} מטר. ${AIR()}`,
  parts: [
    part<Tower>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות:', ask: (n) => `מה המהירות שלה אחרי ${seconds(n.t)}?`, answer: (n) => clean(G * n.t),
      hint: 'בכל שנייה נוספת אותה מהירות.', how: 'תאוצת הכובד כפול הזמן.', math: (n) => `v = ${G} · ${n.t}` }),
    part<Tower>({ weight: 2, ...METER, sym: 'y', got: 'הדרך שנפלה:', ask: () => 'כמה מטרים היא נפלה עד אז?', answer: (n) => fallDistance(n.t),
      hint: 'מתחילים ממנוחה.', how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `y = (${G} · ${n.t}²) / 2`,
      mistakes: (n) => [{ value: clean(G * n.t * n.t), explain: 'שכחת לחלק ב־2.' }] }),
    part<Tower>({ weight: 3, ...METER, sym: 'h', uses: ['y'], got: 'הגובה מהקרקע:', ask: () => 'באיזה גובה מעל תחתית המגדל היא נמצאת?', answer: (n) => clean(n.h - fallDistance(n.t)),
      hint: 'הדרך נמדדת מלמעלה, והגובה מלמטה.', how: 'גובה המגדל פחות מה שנפלה.', math: (n) => `h = ${n.h} − ${f(fallDistance(n.t))}`,
      mistakes: (n) => [{ value: fallDistance(n.t), explain: 'זה המרחק מראש המגדל. שאלו על הגובה מלמטה.' }] }),
  ],
  scene: (n) => flightScene({ label: 'אבן נופלת מראש מגדל', look: 'stone', start: 'tower', from: n.h, duration: fallTime(n.h), height: `${n.h} m` }),
})

type Throw = { v0: number; v: number }
const up = extraQuestion<Throw>({
  subtopicId: 'fall-2',
  id: 'fall-2-round-trip',
  difficulty: 'medium',
  numbers: (rng) => ({ v0: pick(rng, [20, 30, 40]), v: pick(rng, [5, 10, 15]) }),
  intro: (n) => `כדור נזרק ישר למעלה במהירות ${n.v0} מטר לשנייה. ${AIR()}`,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן עד השיא:', ask: () => 'אחרי כמה זמן הוא מגיע לשיא?', answer: (n) => clean(n.v0 / G),
      hint: 'בשיא המהירות היא אפס.', how: 'מהירות הזריקה חלקי התאוצה.', math: (n) => `t = ${n.v0} / ${G}` }),
    part<Throw>({ weight: 2, ...METER, sym: 'h', got: 'גובה השיא:', ask: () => 'מה גובה השיא מעל נקודת הזריקה?', answer: (n) => clean(n.v0 ** 2 / (2 * G)),
      hint: 'אפשר בלי הזמן.', how: 'המהירות בריבוע חלקי פעמיים התאוצה.', math: (n) => `h = ${n.v0}² / (2 · ${G})`,
      mistakes: (n) => [{ value: clean(n.v0 ** 2 / G), explain: 'שכחת את ה־2 שבמכנה.' }] }),
    part<Throw>({ weight: 3, ...SECOND, sym: 't₂', id: 'down', got: 'הזמן בירידה:', ask: (n) => `כמה זמן אחרי הזריקה מהירותו ${n.v} מטר לשנייה כלפי מטה?`, answer: (n) => clean((n.v0 + n.v) / G),
      hint: 'כלפי מטה המהירות שלילית.', how: 'כל שינוי המהירות, מ־v₀ כלפי מעלה עד v כלפי מטה, חלקי התאוצה.', math: (n) => `t₂ = (${n.v0} + ${n.v}) / ${G}`,
      mistakes: (n) => [{ value: clean((n.v0 - n.v) / G), explain: 'זה הרגע שבו המהירות הזאת כלפי מעלה.' }] }),
  ],
  scene: (n) => flightScene({ label: 'כדור נזרק למעלה וחוזר', look: 'ball', up: n.v0, duration: (2 * n.v0) / G }),
})

type Last = { T: number }
const lastSecondDrop = (n: Last) => clean(fallDistance(n.T) - fallDistance(n.T - 1))
const lastSecond = extraQuestion<Last>({
  subtopicId: 'fall-1',
  id: 'fall-1-last-second',
  difficulty: 'hard',
  numbers: (rng) => ({ T: pick(rng, [3, 4, 5, 6]) }),
  intro: (n) => `גוף נופל ממנוחה, ובשנייה האחרונה לפני הפגיעה בקרקע הוא עובר ${f(lastSecondDrop(n))} מטר. ${AIR()}`,
  parts: [
    part<Last>({ weight: 3, ...SECOND, sym: 'T', got: 'זמן הנפילה:', ask: () => 'כמה זמן נמשכה כל הנפילה?', answer: (n) => n.T,
      hint: 'הדרך בשנייה האחרונה היא ההפרש בין הדרך ב־T שניות לדרך בשנייה אחת פחות.', how: 'ההפרש שווה ל־g · (T − 0.5), ומכאן T.', math: (n) => `T = ${f(lastSecondDrop(n))} / ${G} + 0.5`,
      mistakes: (n) => [{ value: clean(lastSecondDrop(n) / G), explain: 'זה הזמן באמצע השנייה האחרונה, ולא בסופה.' }] }),
    part<Last>({ weight: 4, ...METER, sym: 'H', uses: ['T'], got: 'הגובה:', ask: () => 'מאיזה גובה הוא נפל?', answer: (n) => fallDistance(n.T),
      hint: 'עכשיו זו נפילה רגילה של T שניות.', how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `H = (${G} · ${n.T}²) / 2`,
      mistakes: (n) => [{ value: lastSecondDrop(n), explain: 'זו רק הדרך בשנייה האחרונה.' }] }),
  ],
  scene: (n) => flightScene({ label: 'גוף נופל, ומהר יותר בסוף', from: fallDistance(n.T), duration: n.T, height: 'H = ?' }),
})

type Roof = { v0: number; h: number }
const roofEnd = (n: Roof) => landing(n.v0, n.h)
const roof = extraQuestion<Roof>({
  subtopicId: 'fall-2',
  id: 'fall-2-roof',
  difficulty: 'hard',
  numbers: (rng) => {
    const [v0, h] = pick(rng, [[10, 40], [20, 25], [15, 50], [30, 80], [20, 60], [10, 75]] as const)
    return { v0, h }
  },
  intro: (n) => `מגג בניין בגובה ${n.h} מטר זורקים אבן ישר למעלה במהירות ${n.v0} מטר לשנייה. בדרך חזרה היא חולפת ליד הגג ונופלת עד הרחוב. ${AIR()}`,
  parts: [
    part<Roof>({ weight: 3, ...SECOND, sym: 't', got: 'הזמן עד הגג:', ask: () => 'אחרי כמה זמן היא חוזרת לגובה הגג?', answer: (n) => clean((2 * n.v0) / G),
      hint: 'העלייה והירידה עד נקודת הזריקה נמשכות אותו זמן.', how: 'פעמיים הזמן עד השיא.', math: (n) => `t = (2 · ${n.v0}) / ${G}` }),
    part<Roof>({ weight: 3, ...SPEED, sym: 'u', got: 'המהירות ברחוב:', ask: () => 'באיזו מהירות היא פוגעת ברחוב?', answer: roofEnd,
      hint: 'ליד הגג בדרך למטה מהירותה שווה למהירות הזריקה.', how: 'מהירות בריבוע ועוד פעמיים התאוצה כפול הגובה, ושורש.', math: (n) => `u = √(${n.v0}² + 2 · ${G} · ${n.h})`,
      mistakes: (n) => [{ value: fallSpeed(n.h), explain: 'זו נפילה ממנוחה. ליד הגג כבר יש לאבן מהירות.' }] }),
    part<Roof>({ weight: 4, ...SECOND, sym: 'T', uses: ['u'], got: 'כל הזמן:', ask: () => 'כמה זמן עבר מהזריקה ועד הפגיעה?', answer: (n) => clean((n.v0 + roofEnd(n)) / G),
      hint: 'המהירות משתנה מ־v₀ למעלה עד u למטה.', how: 'כל שינוי המהירות חלקי התאוצה.', math: (n) => `T = (${n.v0} + ${f(roofEnd(n))}) / ${G}`,
      mistakes: (n) => [{ value: clean((roofEnd(n) - n.v0) / G), explain: 'זה הזמן מהגג בדרך למטה. חסרים העלייה והחזרה.' }] }),
  ],
  scene: (n) => flightScene({ label: 'אבן נזרקת למעלה מגג ונופלת לרחוב', look: 'stone', start: 'roof', from: n.h, up: n.v0, duration: (n.v0 + roofEnd(n)) / G, height: `${n.h} m` }),
})

type Ledge = { h: number; v0: number }
const ledgeTime = (n: Ledge) => fallTime(n.h)
const ledgeHit = (n: Ledge) => clean(Math.hypot(n.v0, G * ledgeTime(n)))
const ledge = extraQuestion<Ledge>({
  subtopicId: 'fall-3',
  id: 'fall-3-ledge',
  difficulty: 'medium',
  numbers: (rng) => {
    const [h, v0] = pick(rng, [[45, 40], [45, 16], [80, 30], [80, 9]] as const)
    return { h, v0 }
  },
  intro: (n) => `כדור נזרק אופקית מגג בגובה ${n.h} מטר במהירות ${n.v0} מטר לשנייה. ${AIR()}`,
  parts: [
    part<Ledge>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן באוויר:', ask: () => 'אחרי כמה זמן הוא פוגע בקרקע?', answer: ledgeTime,
      hint: 'בכיוון האנכי זו נפילה ממנוחה.', how: 'שורש של פעמיים הגובה חלקי התאוצה.', math: (n) => `t = √((2 · ${n.h}) / ${G})` }),
    part<Ledge>({ weight: 2, ...METER, sym: 'Δx', uses: ['t'], got: 'המרחק:', ask: () => 'באיזה מרחק אופקי מהבניין הוא פוגע?', answer: (n) => clean(n.v0 * ledgeTime(n)),
      hint: 'בכיוון האופקי המהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `Δx = ${n.v0} · ${f(ledgeTime(n))}` }),
    part<Ledge>({ weight: 3, ...SPEED, sym: 'v', uses: ['t'], got: 'מהירות הפגיעה:', ask: () => 'מה גודל המהירות שלו בפגיעה?', answer: ledgeHit,
      hint: 'שני רכיבים מאונכים.', how: 'פיתגורס של המהירות האופקית והאנכית.', math: (n) => `v = √(${n.v0}² + ${f(clean(G * ledgeTime(n)))}²)`,
      mistakes: (n) => [{ value: clean(n.v0 + G * ledgeTime(n)), explain: 'רכיבים מאונכים לא מחברים ישר. פיתגורס.' }] }),
  ],
  scene: (n) => flightScene({ label: 'כדור נזרק אופקית מגג', look: 'ball', start: 'roof', from: n.h, across: n.v0, duration: fallTime(n.h), height: `${n.h} m` }),
})

type Pass = { t: number; v0: number }
const passSpeed = (n: Pass) => clean(Math.hypot(n.v0, G * n.t))
const pass = extraQuestion<Pass>({
  subtopicId: 'fall-3',
  id: 'fall-3-window',
  difficulty: 'hard',
  numbers: (rng) => {
    const [t, v0] = pick(rng, [[1, 24], [2, 15], [2, 21], [3, 16], [3, 40]] as const)
    return { t, v0 }
  },
  intro: (n) =>
    `אבן נזרקת אופקית, ובדרך היא חולפת ליד חלון שנמצא ${f(fallDistance(n.t))} מטר מתחת לנקודת הזריקה, במרחק אופקי של ${f(n.v0 * n.t)} מטר ממנה. ${AIR()}`,
  parts: [
    part<Pass>({ weight: 3, ...SPEED, sym: 'v₀', got: 'מהירות הזריקה:', ask: () => 'באיזו מהירות היא נזרקה?', answer: (n) => n.v0,
      hint: 'הירידה קובעת את הזמן, והזמן קובע את המהירות.', how: 'זמן הנפילה עד הגובה הזה, ואז מרחק חלקי זמן.', math: (n) => `v₀ = ${f(n.v0 * n.t)} / √((2 · ${f(fallDistance(n.t))}) / ${G})`,
      mistakes: (n) => [{ value: clean((n.v0 * n.t) / fallDistance(n.t)), explain: 'חילקת במרחק האנכי. צריך לחלק בזמן.' }] }),
    part<Pass>({ weight: 4, ...SPEED, sym: 'v', uses: ['v₀'], got: 'המהירות ליד החלון:', ask: () => 'מה גודל מהירותה ליד החלון?', answer: passSpeed,
      hint: 'שני רכיבים מאונכים.', how: 'פיתגורס של המהירות האופקית והאנכית.', math: (n) => `v = √(${n.v0}² + ${f(clean(G * n.t))}²)`,
      mistakes: (n) => [{ value: clean(G * n.t), explain: 'זה רק הרכיב האנכי.' }] }),
  ],
  scene: (n) => {
    const top = fallDistance(n.t) * 1.6
    const total = fallTime(top)
    return flightScene({
      label: 'אבן נזרקת אופקית וחולפת ליד חלון', look: 'stone', from: top, across: n.v0, duration: total,
      // החלון נמצא בדיוק בנקודה שהאבן חולפת בה
      decor: (c, { edge, land, y }) => {
        const [wx, wy] = [edge + ((land - edge) * n.t) / total, y(top - fallDistance(n.t))]
        c.fillStyle = '#e3cfae'
        c.fillRect(wx - 16, wy - 24, 32, 36)
        c.fillStyle = '#8fd0f5'
        c.fillRect(wx - 10, wy - 18, 20, 24)
        c.fillStyle = '#e3cfae'
        c.fillRect(wx - 1, wy - 18, 2, 24)
        c.fillRect(wx - 10, wy - 7, 20, 2)
      },
    })
  },
})

export const fallPractice = [tower, up, lastSecond, roof, ledge, pass]

/* ---------- שלבים במפה ---------- */

type Lake = { h: number; t: number }
const lakeSpeed = (n: Lake) => clean(fallSpeed(n.h))
const lake = extraQuestion<Lake>({
  subtopicId: 'fall-1',
  id: 'fall-1-lake',
  title: 'כמה עמוק האגם?',
  event: 'צריך לחצות אגם קטן. מפילים אליו משקולת כדי לדעת אם הוא עמוק מדי.',
  win: 'עכשיו ידוע איפה אפשר לעבור.',
  fail: 'נכנסתם למקום עמוק מדי וחזרתם רטובים.',
  difficulty: 'medium',
  numbers: (rng) => ({ h: pick(rng, [5, 20, 45]), t: pick(rng, [2, 3, 4]) }),
  intro: (n) =>
    `משקולת ניתקת ממנוחה מגובה ${n.h} מטר מעל אגם. מרגע שנגעה במים היא שוקעת במהירות קבועה, השווה למהירות שבה פגעה בהם, ומגיעה לקרקעית אחרי ${seconds(n.t)}. באוויר מתעלמים מההתנגדות. (g = ${G})`,
  parts: [
    part<Lake>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות במים:', ask: () => 'באיזו מהירות היא פוגעת במים?', answer: lakeSpeed,
      hint: 'הזמן באוויר לא נתון.', how: 'שורש של פעמיים התאוצה כפול הגובה.', math: (n) => `v = √(2 · ${G} · ${n.h})`,
      mistakes: (n) => [{ value: clean(2 * G * n.h), explain: 'שכחת להוציא שורש.' }] }),
    part<Lake>({ weight: 2, ...SECOND, sym: 't₁', id: 'air', uses: ['v'], got: 'הזמן באוויר:', ask: () => 'כמה זמן היא נמצאת באוויר?', answer: (n) => clean(lakeSpeed(n) / G),
      hint: 'מהירות חלקי תאוצה.', how: 'מחלקים את המהירות בתאוצה.', math: (n) => `t₁ = ${f(lakeSpeed(n))} / ${G}` }),
    part<Lake>({ weight: 3, ...METER, sym: 'd', uses: ['v'], got: 'העומק:', ask: () => 'מה עומק האגם?', answer: (n) => clean(lakeSpeed(n) * n.t),
      hint: 'במים אין תאוצה.', how: 'מהירות קבועה כפול זמן.', math: (n) => `d = ${f(lakeSpeed(n))} · ${n.t}`,
      mistakes: (n) => [{ value: clean(lakeSpeed(n) * n.t + fallDistance(n.t)), explain: 'במים המהירות קבועה, בלי תאוצה.' }] }),
  ],
  scene: (n) => {
    const t1 = fallTime(n.h)
    const v = fallSpeed(n.h)
    const depth = v * n.t
    return pathScene({
      label: 'משקולת נופלת לאגם ושוקעת', duration: t1 + n.t, width: 10, height: depth + n.h,
      lines: [[[0, depth], [10, depth]], [[0, 0], [10, 0]]],
      looks: ['weight'],
      decor: (c, { w, px, py }) => {
        c.fillStyle = '#4a9bd4'
        c.fillRect(px(0), py(depth), Math.min(w, px(10)) - px(0), py(0) - py(depth))
      },
      bodies: [(t) => [5, t < t1 ? depth + n.h - fallDistance(t) : depth - v * (t - t1)]],
    })
  },
})

type Down = { v0: number; t: number; v: number }
const down = extraQuestion<Down>({
  subtopicId: 'fall-2',
  id: 'fall-2-down',
  title: 'חבל מהמצוק',
  event: 'זורקים קצה של חבל עם משקולת מהמצוק אל הצוות שלמטה.',
  win: 'הצוות תפס את החבל בזמן.',
  fail: 'המשקולת עברה את הצוות לפני שהספיקו להתכונן.',
  difficulty: 'medium',
  numbers: (rng) => ({ v0: pick(rng, [10, 20]), t: pick(rng, [2, 3]), v: pick(rng, [30, 40]) }),
  intro: (n) => `משקולת נזרקת ישר למטה במהירות ${n.v0} מטר לשנייה. ${AIR()}`,
  parts: [
    part<Down>({ weight: 2, ...SPEED, sym: 'u', got: 'המהירות:', ask: (n) => `מה מהירותה אחרי ${seconds(n.t)}?`, answer: (n) => clean(n.v0 + G * n.t),
      hint: 'כלפי מטה התאוצה רק מוסיפה.', how: 'מהירות התחלתית ועוד תאוצה כפול זמן.', math: (n) => `u = ${n.v0} + ${G} · ${n.t}` }),
    part<Down>({ weight: 2, ...METER, sym: 'y', got: 'הדרך:', ask: () => 'איזו דרך היא עוברת בזמן הזה?', answer: (n) => clean(n.v0 * n.t + fallDistance(n.t)),
      hint: 'יש מהירות התחלתית ויש תאוצה.', how: 'שני המחוברים של נוסחת המקום.', math: (n) => `y = ${n.v0} · ${n.t} + (${G} · ${n.t}²) / 2`,
      mistakes: (n) => [{ value: fallDistance(n.t), explain: 'שכחת את המהירות ההתחלתית.' }] }),
    part<Down>({ weight: 3, ...METER, sym: 'd', got: 'הדרך עד המהירות:', ask: (n) => `כמה מטרים מתחת לנקודת הזריקה מהירותה ${n.v} מטר לשנייה?`, answer: (n) => clean((n.v ** 2 - n.v0 ** 2) / (2 * G)),
      hint: 'כאן הזמן לא נתון.', how: 'הפרש ריבועי המהירויות חלקי פעמיים התאוצה.', math: (n) => `d = (${n.v}² − ${n.v0}²) / (2 · ${G})`,
      mistakes: (n) => [{ value: clean(n.v ** 2 / (2 * G)), explain: 'זה כמו נפילה ממנוחה. כאן כבר הייתה מהירות בהתחלה.' }] }),
  ],
  scene: (n) => flightScene({ label: 'משקולת נזרקת ישר למטה אל הצוות', look: 'weight',
    decor: (c, { edge, ground, skins }) => {
      drawThing(c, 'person', edge + 70, ground, skins)
      drawThing(c, 'person', edge + 92, ground, skins)
    },
    from: n.v0 * n.t + fallDistance(n.t), up: -n.v0, duration: n.t }),
})

type Sack = { u: number; h: number }
const sackEnd = (n: Sack) => landing(n.u, n.h)
const balloon = extraQuestion<Sack>({
  subtopicId: 'fall-2',
  id: 'fall-2-balloon',
  title: 'שק מהכדור הפורח',
  event: 'צוות אספקה בכדור פורח משחרר שק אל הכפר. מי שלמטה צריך לדעת מתי לפנות את השטח.',
  win: 'כולם התרחקו בזמן, והשק נחת בשלום.',
  fail: 'השק נחת כשעוד עמדו שם.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [u, h] = pick(rng, [[10, 40], [20, 25], [10, 75], [20, 60], [15, 50]] as const)
    return { u, h }
  },
  intro: (n) => `כדור פורח עולה במהירות קבועה של ${n.u} מטר לשנייה. בגובה ${n.h} מטר משחררים ממנו שק. ${AIR()}`,
  parts: [
    part<Sack>({ weight: 3, ...METER, sym: 'H', got: 'גובה השיא:', ask: () => 'עד איזה גובה מעל הקרקע השק מגיע?', answer: (n) => clean(n.h + n.u ** 2 / (2 * G)),
      hint: 'ברגע השחרור לשק יש את המהירות של הכדור הפורח.', how: 'גובה השחרור ועוד העלייה הנוספת.', math: (n) => `H = ${n.h} + ${n.u}² / (2 · ${G})`,
      mistakes: (n) => [{ value: n.h, explain: 'השק לא מתחיל ליפול מיד. קודם הוא עוד עולה.' }] }),
    part<Sack>({ weight: 3, ...SPEED, sym: 'v', got: 'מהירות הפגיעה:', ask: () => 'באיזו מהירות הוא פוגע בקרקע?', answer: sackEnd,
      hint: 'אפשר ישר מגובה השחרור.', how: 'מהירות בריבוע ועוד פעמיים התאוצה כפול הגובה, ושורש.', math: (n) => `v = √(${n.u}² + 2 · ${G} · ${n.h})`,
      mistakes: (n) => [{ value: fallSpeed(n.h), explain: 'זו נפילה ממנוחה, והשק לא היה במנוחה.' }] }),
    part<Sack>({ weight: 4, ...SECOND, sym: 't', uses: ['v'], got: 'הזמן:', ask: () => 'כמה זמן עובר מהשחרור ועד הפגיעה?', answer: (n) => clean((n.u + sackEnd(n)) / G),
      hint: 'המהירות משתנה מ־u למעלה עד v למטה.', how: 'כל שינוי המהירות חלקי התאוצה.', math: (n) => `t = (${n.u} + ${f(sackEnd(n))}) / ${G}`,
      mistakes: (n) => [{ value: fallTime(n.h), explain: 'זה הזמן לו השק היה מתחיל ממנוחה.' }] }),
  ],
  scene: (n) => flightScene({ label: 'שק משתחרר מכדור פורח, עולה קצת ונופל', balloon: true, look: 'sack', from: n.h, up: n.u, duration: (n.u + sackEnd(n)) / G, height: `${n.h} m` }),
})

type Meet = { h: number; a: number; b: number }
const meetTime = (n: Meet) => clean(n.h / (n.a + n.b))
const meetHeight = (n: Meet) => clean(n.b * meetTime(n) - fallDistance(meetTime(n)))
const meet = extraQuestion<Meet>({
  subtopicId: 'fall-2',
  id: 'fall-2-meet',
  title: 'שני כדורים באוויר',
  event: 'מתרגלים העברה: אחד זורק מהגג למטה, ואחת זורקת מהחצר למעלה, באותו רגע.',
  win: 'הכדורים נפגשו בדיוק איפה שאמרתם.',
  fail: 'חיכיתם לפגישה בגובה הלא נכון.',
  difficulty: 'hard',
  numbers: (rng) => {
    const [h, a, b] = pick(rng, [[100, 20, 30], [100, 10, 40], [120, 10, 50], [90, 5, 40], [80, 10, 30]] as const)
    return { h, a, b }
  },
  intro: (n) =>
    `מגג בגובה ${n.h} מטר זורקים כדור ישר למטה במהירות ${n.a} מטר לשנייה. באותו רגע זורקים מהקרקע, מתחתיו, כדור שני ישר למעלה במהירות ${n.b} מטר לשנייה. ${AIR()}`,
  parts: [
    part<Meet>({ weight: 3, ...SECOND, sym: 't', got: 'זמן הפגישה:', ask: () => 'אחרי כמה זמן הם נפגשים?', answer: meetTime,
      hint: 'שני הכדורים מאיצים באותה תאוצה, ולכן המרחק ביניהם קטן בקצב קבוע.', how: 'המרחק ההתחלתי חלקי סכום המהירויות.', math: (n) => `t = ${n.h} / (${n.a} + ${n.b})`,
      mistakes: (n) => [{ value: clean(n.h / n.b), explain: 'גם הכדור העליון זז.' }] }),
    part<Meet>({ weight: 3, ...METER, sym: 'y', uses: ['t'], got: 'גובה הפגישה:', ask: () => 'באיזה גובה מעל הקרקע הם נפגשים?', answer: meetHeight,
      hint: 'מספיק לעקוב אחרי הכדור התחתון.', how: 'נוסחת המקום של זריקה למעלה.', math: (n) => `y = ${n.b} · ${f(meetTime(n))} − (${G} · ${f(meetTime(n))}²) / 2`,
      mistakes: (n) => [{ value: clean(n.b * meetTime(n)), explain: 'שכחת את כוח הכובד.' }] }),
    part<Meet>({ weight: 4, ...SPEED, sym: 'v', uses: ['t'], got: 'מהירות הכדור התחתון:', ask: () => 'מה מהירות הכדור התחתון ברגע הפגישה?', answer: (n) => clean(Math.abs(n.b - G * meetTime(n))),
      hint: 'כוח הכובד מוריד ממנה בכל שנייה.', how: 'מהירות התחלתית פחות תאוצה כפול זמן.', math: (n) => `v = ${n.b} − ${G} · ${f(meetTime(n))}` }),
  ],
  scene: (n) =>
    pathScene({
      label: 'כדור מהגג וכדור מהחצר זה לקראת זה', duration: meetTime(n), width: 10, height: n.h, reveal: 0.5,
      lines: [[[0, n.h], [4, n.h]]],
      looks: ['ball', 'ball'],
      decor: (c, { ground, px, py, skins }) => {
        c.fillStyle = '#e3cfae'
        c.fillRect(px(0), py(n.h), px(4) - px(0), ground - py(n.h))
        c.fillStyle = '#8fd0f5'
        for (let y = py(n.h) + 10; y < ground - 16; y += 22) for (let x = px(0) + 10; x < px(4) - 16; x += 24) c.fillRect(x, y, 11, 12)
        drawThing(c, 'person', px(6.6), ground, skins)
      },
      bodies: [(t) => [4.6, n.h - n.a * t - fallDistance(t)], (t) => [5.4, n.b * t - fallDistance(t)]],
    }),
})

type Plane = { h: number; kmh: number; u: number }
const planeSpeed = (n: Plane) => clean(n.kmh / 3.6)
const plane = extraQuestion<Plane>({
  subtopicId: 'fall-3',
  id: 'fall-3-plane',
  title: 'חבילה למשאית נוסעת',
  event: 'מטוס קטן צריך להפיל חבילה למשאית שנוסעת מתחתיו, בלי שתעצור.',
  win: 'החבילה נחתה בדיוק על המשאית.',
  fail: 'החבילה נחתה בשדה.',
  difficulty: 'hard',
  numbers: (rng) => ({ h: pick(rng, [80, 125, 180]), kmh: pick(rng, [180, 216, 288]), u: pick(rng, [10, 20]) }),
  intro: (n) =>
    `מטוס טס אופקית בגובה ${n.h} מטר במהירות ${n.kmh} קמ״ש, ומשחרר חבילה. מתחתיו נוסעת משאית באותו כיוון במהירות ${n.u} מטר לשנייה. ${AIR()}`,
  parts: [
    part<Plane>({ weight: 3, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן החבילה באוויר?', answer: (n) => fallTime(n.h),
      hint: 'המהירות האופקית לא משפיעה על הזמן.', how: 'שורש של פעמיים הגובה חלקי התאוצה.', math: (n) => `t = √((2 · ${n.h}) / ${G})` }),
    part<Plane>({ weight: 3, ...METER, sym: 'x', uses: ['t'], got: 'הדרך האופקית:', ask: () => 'כמה מטרים אופקית החבילה עוברת עד הקרקע?', answer: (n) => clean(planeSpeed(n) * fallTime(n.h)),
      hint: 'קודם הופכים קמ״ש למטר לשנייה.', how: 'מהירות המטוס כפול זמן הנפילה.', math: (n) => `x = ${f(planeSpeed(n))} · ${f(fallTime(n.h))}`,
      mistakes: (n) => [{ value: clean(n.kmh * fallTime(n.h)), explain: 'המהירות בקמ״ש. צריך לחלק ב־3.6.' }] }),
    part<Plane>({ weight: 4, ...METER, sym: 'd', uses: ['t'], got: 'המרחק בשחרור:', ask: () => 'כמה מטרים לפני המשאית (אופקית) צריך לשחרר, כדי שתפגע בה?', answer: (n) => clean((planeSpeed(n) - n.u) * fallTime(n.h)),
      hint: 'בזמן שהחבילה נופלת גם המשאית מתקדמת.', how: 'הפרש המהירויות כפול זמן הנפילה.', math: (n) => `d = (${f(planeSpeed(n))} − ${n.u}) · ${f(fallTime(n.h))}`,
      mistakes: (n) => [{ value: clean(planeSpeed(n) * fallTime(n.h)), explain: 'שכחת שהמשאית מתרחקת בזמן הנפילה.' }] }),
  ],
  scene: (n) => {
    const T = fallTime(n.h)
    const v = planeSpeed(n)
    return airdropScene({
      label: 'מטוס משחרר חבילה מעל משאית נוסעת', duration: T, height: n.h,
      plane: (t) => v * t, drop: (t) => n.h - fallDistance(t), truck: (t) => (v - n.u) * T + n.u * t,
    })
  },
})

type Table = { v0: number; a: number; l: number; h: number }
const edgeSpeed = (n: Table) => clean(Math.sqrt(n.v0 ** 2 - 2 * n.a * n.l))
const table = extraQuestion<Table>({
  subtopicId: 'fall-3',
  id: 'fall-3-table',
  title: 'הקופסה שברחה מהשולחן',
  event: 'קופסת תרופות החליקה על שולחן לא נקי. איפה לחפש אותה?',
  win: 'הקופסה נמצאה בדיוק שם.',
  fail: 'חיפשתם במקום הלא נכון.',
  difficulty: 'medium',
  numbers: (rng) => {
    const [v0, a, l] = pick(rng, [[5, 2, 4], [10, 8, 4], [7, 3, 4], [6, 4, 2.5]] as const)
    return { v0, a, l, h: pick(rng, [0.8, 1.25, 1.8]) }
  },
  intro: (n) =>
    `קופסה מתחילה להחליק במהירות ${n.v0} מטר לשנייה על שולחן שאורכו ${n.l} מטר וגובהו ${n.h} מטר. החיכוך מאט אותה ב־${n.a} מטר לשנייה בריבוע, והיא יורדת מהקצה השני. באוויר מתעלמים מההתנגדות. (g = ${G})`,
  parts: [
    part<Table>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות בקצה:', ask: () => 'באיזו מהירות היא עוזבת את השולחן?', answer: edgeSpeed,
      hint: 'תנועה בתאוטה קבועה, בלי זמן.', how: 'מהירות בריבוע פחות פעמיים התאוטה כפול הדרך, ושורש.', math: (n) => `v = √(${n.v0}² − 2 · ${n.a} · ${n.l})`,
      mistakes: (n) => [{ value: n.v0, explain: 'בדרך על השולחן היא האטה.' }] }),
    part<Table>({ weight: 2, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן היא באוויר?', answer: (n) => fallTime(n.h),
      hint: 'נפילה ממנוחה בכיוון האנכי.', how: 'שורש של פעמיים הגובה חלקי התאוצה.', math: (n) => `t = √((2 · ${n.h}) / ${G})` }),
    part<Table>({ weight: 3, ...METER, sym: 'x', uses: ['v', 't'], got: 'המרחק מהשולחן:', ask: () => 'באיזה מרחק אופקי מקצה השולחן היא נוחתת?', answer: (n) => clean(edgeSpeed(n) * fallTime(n.h)),
      hint: 'המהירות האופקית היא המהירות בקצה.', how: 'מהירות בקצה כפול זמן הנפילה.', math: (n) => `x = ${f(edgeSpeed(n))} · ${f(fallTime(n.h))}`,
      mistakes: (n) => [{ value: clean(n.v0 * fallTime(n.h)), explain: 'השתמשת במהירות ההתחלתית, ולא במהירות בקצה.' }] }),
  ],
  scene: (n) => {
    const v = edgeSpeed(n)
    const t1 = (n.v0 - v) / n.a
    const T = fallTime(n.h)
    return pathScene({
      label: 'קופסה מחליקה על שולחן ונופלת מהקצה', duration: t1 + T, width: n.l + n.v0 * T, height: n.h,
      lines: [[[0, n.h], [n.l, n.h], [n.l, 0]], [[0.3, n.h], [0.3, 0]]],
      looks: ['parcel'],
      bodies: [(t) => (t <= t1 ? [n.v0 * t - (n.a * t * t) / 2, n.h] : [n.l + v * (t - t1), n.h - fallDistance(t - t1)])],
    })
  },
})

export const fallVariants = [lake, down, balloon, meet, table, plane]

/* ---------- אתגרי בונוס, רמה ג בספר ---------- */

type Both = { h: number; d: number }
const bothTime = (n: Both) => fallTime(n.h)
const later = (n: Both) => clean(bothTime(n) - n.d)
const bothSpeed = (n: Both) => clean((n.h - fallDistance(later(n))) / later(n))
const together = extraQuestion<Both>({
  subtopicId: 'fall-2',
  id: 'fall-2-together',
  title: 'להגיע יחד',
  event: 'שתי אבני איתות צריכות לפגוע בקרקע באותו רגע, אבל השנייה יוצאת באיחור.',
  win: 'נשמעה חבטה אחת בלבד.',
  fail: 'שתי חבטות נפרדות, והאיתות לא הובן.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [h, d] = pick(rng, [[80, 2], [45, 1], [180, 2], [180, 1], [125, 3]] as const)
    return { h, d }
  },
  intro: (n) => `אבן ניתקת ממנוחה מגובה ${n.h} מטר. אחרי ${seconds(n.d)} זורקים מאותה נקודה אבן שנייה ישר למטה, ושתיהן פוגעות בקרקע באותו רגע. ${AIR()}`,
  parts: [
    part<Both>({ weight: 3, ...SECOND, sym: 't₁', id: 'first', got: 'זמן האבן הראשונה:', ask: () => 'כמה זמן נופלת האבן הראשונה?', answer: bothTime,
      hint: 'נפילה ממנוחה.', how: 'שורש של פעמיים הגובה חלקי התאוצה.', math: (n) => `t₁ = √((2 · ${n.h}) / ${G})` }),
    part<Both>({ weight: 3, ...SECOND, sym: 't₂', id: 'second', uses: ['first'], got: 'זמן האבן השנייה:', ask: () => 'כמה זמן נמצאת האבן השנייה באוויר?', answer: later,
      hint: 'היא יצאה מאוחר יותר ונחתה יחד.', how: 'זמן הראשונה פחות האיחור.', math: (n) => `t₂ = ${f(bothTime(n))} − ${n.d}` }),
    part<Both>({ weight: 4, ...SPEED, sym: 'v₀', uses: ['second'], got: 'מהירות הזריקה:', ask: () => 'באיזו מהירות זרקו את האבן השנייה?', answer: bothSpeed,
      hint: 'אותו גובה, בפחות זמן.', how: 'מהגובה מורידים את מה שהנפילה לבדה נותנת, ומחלקים בזמן.', math: (n) => `v₀ = (${n.h} − (${G} · ${f(later(n))}²) / 2) / ${f(later(n))}`,
      mistakes: (n) => [{ value: clean(n.h / later(n)), explain: 'שכחת שגם התאוצה עוזרת לה.' }] }),
  ],
  scene: (n) =>
    pathScene({
      label: 'שתי אבנים יוצאות בזו אחר זו ונוחתות יחד', duration: bothTime(n), width: 10, height: n.h,
      looks: ['stone', 'stone'],
      bodies: [(t) => [4, n.h - fallDistance(t)], (t) => (t < n.d ? [6, n.h] : [6, n.h - bothSpeed(n) * (t - n.d) - fallDistance(t - n.d)])],
    }),
})

type Stage = { a: number; h: number }
const detachSpeed = (n: Stage) => clean(Math.sqrt(2 * n.a * n.h))
const partEnd = (n: Stage) => landing(detachSpeed(n), n.h)
const rocket = extraQuestion<Stage>({
  subtopicId: 'fall-2',
  id: 'fall-2-rocket',
  title: 'החלק שנפל מהרקטה',
  event: 'רקטת איתות משילה את המנוע באמצע העלייה. צריך לדעת מתי הוא יגיע לקרקע.',
  win: 'כולם חיכו במרחק בטוח.',
  fail: 'המנוע נחת לפני שציפיתם לו.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => ({ a: 8, h: pick(rng, [25, 100, 225, 400, 625]) }),
  intro: (n) => `רקטה עולה ממנוחה בתאוצה קבועה של ${n.a} מטר לשנייה בריבוע. בגובה ${n.h} מטר ניתק ממנה חלק. ${AIR()}`,
  parts: [
    part<Stage>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות בניתוק:', ask: () => 'מה מהירות החלק ברגע הניתוק?', answer: detachSpeed,
      hint: 'זו מהירות הרקטה באותו רגע.', how: 'שורש של פעמיים התאוצה כפול הגובה.', math: (n) => `v = √(2 · ${n.a} · ${n.h})` }),
    part<Stage>({ weight: 4, ...METER, sym: 'H', uses: ['v'], got: 'גובה השיא של החלק:', ask: () => 'עד איזה גובה החלק מגיע?', answer: (n) => clean(n.h + detachSpeed(n) ** 2 / (2 * G)),
      hint: 'אחרי הניתוק התאוצה שלו היא של כוח הכובד.', how: 'גובה הניתוק ועוד העלייה החופשית.', math: (n) => `H = ${n.h} + ${f(detachSpeed(n))}² / (2 · ${G})`,
      mistakes: (n) => [{ value: n.h, explain: 'החלק ממשיך לעלות אחרי הניתוק.' }] }),
    part<Stage>({ weight: 4, ...SECOND, sym: 'T', uses: ['v'], got: 'כל הזמן:', ask: () => 'כמה זמן עובר מתחילת העלייה ועד שהחלק פוגע בקרקע?', answer: (n) => clean(detachSpeed(n) / n.a + (detachSpeed(n) + partEnd(n)) / G),
      hint: 'שני שלבים: עם המנוע ובלעדיו. בכל אחד תאוצה אחרת.', how: 'זמן ההאצה, ועוד זמן התעופה עד הקרקע.', math: (n) => `T = ${f(detachSpeed(n))} / ${n.a} + (${f(detachSpeed(n))} + ${f(partEnd(n))}) / ${G}`,
      lead: (n) => [{ text: 'גודל המהירות שבה החלק פוגע בקרקע.', math: `v_g = √(${f(detachSpeed(n))}² + 2 · ${G} · ${n.h}) = ${f(partEnd(n))} m/s` }],
      mistakes: (n) => [{ value: clean((detachSpeed(n) + partEnd(n)) / G), explain: 'זה רק הזמן אחרי הניתוק.' }] }),
  ],
  scene: (n) => {
    const v = detachSpeed(n)
    const t1 = v / n.a
    const T = t1 + (v + partEnd(n)) / G
    return pathScene({
      label: 'רקטה עולה, וחלק ניתק ממנה ונופל', duration: T, width: 10, height: (n.h + v ** 2 / (2 * G)) * 1.25,
      // הרקטה ממשיכה להאיץ עד שהיא יוצאת מהציור, והחלק שניתק ממשיך לבד
      looks: ['rocket', null],
      bodies: [
        (t) => [t <= t1 ? 5 : 5.8, Math.min((n.a * t * t) / 2, (n.h + v ** 2 / (2 * G)) * 1.15)],
        (t) => (t <= t1 ? [5, (n.a * t * t) / 2] : [5, n.h + v * (t - t1) - fallDistance(t - t1)]),
      ],
    })
  },
})

type Stairs = { v0: number; d: number }
const stairsReach = (n: Stairs) => clean((2 * n.v0 ** 2) / G)
const stairsStep = (n: Stairs) => Math.ceil(clean(stairsReach(n) / n.d) - 1e-9)
const stairs = extraQuestion<Stairs>({
  subtopicId: 'fall-3',
  id: 'fall-3-stairs',
  title: 'הכדור במדרגות',
  event: 'כדור מתגלגל מראש גרם המדרגות בכניסה לכפר. על איזו מדרגה יעמדו לתפוס אותו?',
  win: 'תפסתם אותו בקפיצה הראשונה.',
  fail: 'הכדור עבר אתכם והמשיך לקפוץ.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [v0, d] = pick(rng, [[1.5, 0.2], [2, 0.25], [2, 0.3], [3, 0.4], [3, 0.25]] as const)
    return { v0, d }
  },
  intro: (n) => `כדור מתגלגל אופקית מהמשטח העליון של מדרגות במהירות ${n.v0} מטר לשנייה. כל מדרגה נמוכה מקודמתה ב־${n.d} מטר, ורוחבה ${n.d} מטר. ${AIR()}`,
  parts: [
    part<Stairs>({ weight: 3, ...SECOND, sym: 't', got: 'הזמן:', ask: () => 'אחרי כמה זמן הכדור ירד בדיוק כמו שהתקדם קדימה?', answer: (n) => clean((2 * n.v0) / G),
      hint: 'משווים בין הדרך האנכית לאופקית.', how: 'g · t² חלקי 2 שווה ל־v₀ · t, ומכאן t.', math: (n) => `t = (2 · ${n.v0}) / ${G}` }),
    part<Stairs>({ weight: 3, ...METER, sym: 'x', uses: ['t'], got: 'המרחק:', ask: () => 'באיזה מרחק אופקי זה קורה?', answer: stairsReach,
      hint: 'בכיוון האופקי המהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `x = ${n.v0} · ${f(clean((2 * n.v0) / G))}` }),
    part<Stairs>({ weight: 4, unit: 'מספר המדרגה', sign: '', sym: 'n', uses: ['x'], got: 'המדרגה:', ask: () => 'על איזו מדרגה הוא פוגע לראשונה? (המדרגה הראשונה מתחת למשטח העליון היא 1)', answer: stairsStep,
      hint: 'קו המדרגות יורד באותו שיעור שהוא מתקדם.', how: 'מחלקים את המרחק ברוחב מדרגה ומעגלים כלפי מעלה.', math: (n) => `${f(stairsReach(n))} / ${n.d} = ${f(clean(stairsReach(n) / n.d))} → n`,
      mistakes: (n) => [{ value: stairsStep(n) - 1, explain: 'את המדרגה הזאת הוא עוד עובר מעליה.' }] }),
  ],
  scene: (n) => {
    const k = stairsStep(n) + 1
    const depth = k * n.d
    const lines: [number, number][] = [[-n.d, depth], [0, depth]]
    for (let i = 1; i <= k; i++) lines.push([(i - 1) * n.d, depth - i * n.d], [i * n.d, depth - i * n.d])
    const land = fallTime(stairsStep(n) * n.d)
    return pathScene({
      label: 'כדור מתגלגל מראש מדרגות וקופץ החוצה', duration: land, width: k * n.d, height: depth, lines: [lines],
      looks: ['ball'],
      bodies: [(t) => [n.v0 * t, depth - fallDistance(t)]],
    })
  },
})

export const fallBonus = [together, rocket, stairs]
