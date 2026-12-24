import { along } from '../decor'
import { drawLandscape, INK, ruler, type Scene } from '../../src/engine/scene'
import { moveScene } from '../../src/engine/scenes'
import { drawTrain, TRAIN_LENGTH } from '../../src/engine/vehicles'
import { brakingDistance, distanceWithAcceleration, toMetersPerSecond } from '../../src/physics/kinematics'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { part } from '../section'
import { extraQuestion } from './question'
import { sideBySide } from './velocity'

/* אתגרי בונוס, ברמה ג של הספר. במפה אפשר לדלג עליהם, ובתרגול הם ברמה מאתגרת. */

const METER = { unit: 'מטר', sign: 'm' }
const SECOND = { unit: 'שניות', sign: 's' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const nice = (value: number) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-6

type Head = { kmh: number; r: number; a1: number; a2: number }
const headSpeed = (n: Head) => toMetersPerSecond(n.kmh)
const reacted = (n: Head) => 2 * headSpeed(n) * n.r
const stopOne = (n: Head) => brakingDistance(headSpeed(n), n.a1)
const gap = (n: Head) => reacted(n) + stopOne(n) + brakingDistance(headSpeed(n), n.a2)

/** שתי רכבות על אותה מסילה, זו לקראת זו, ובולמות */
function headOn(n: Head): Scene {
  const v = headSpeed(n)
  const total = gap(n)
  const travel = (a: number, t: number) =>
    t <= n.r ? v * t : v * n.r + distanceWithAcceleration({ speed: v, acceleration: -a, time: Math.min(t - n.r, v / a) })
  const duration = n.r + v / Math.min(n.a1, n.a2)
  return {
    duration,
    revealUntil: duration * 0.35,
    label: 'שתי רכבות זו לקראת זו בולמות',
    draw(c, { w, h, t, skins }) {
      const ground = h - 46
      const margin = TRAIN_LENGTH + 6
      const scale = (w - margin * 2) / total
      drawLandscape(c, w, h, ground)
      c.fillStyle = INK
      c.fillRect(0, ground - 4, w, 3)
      drawTrain(c, { x: margin + travel(n.a1, t) * scale, rail: ground - 5, facing: 'right', variant: 'red', skins })
      drawTrain(c, { x: margin + (total - travel(n.a2, t)) * scale, rail: ground - 5, facing: 'left', variant: 'blue', skins })
      ruler(c, { x0: margin, pxPerMeter: scale, meters: total, y: ground + 6 })
    },
  }
}

const trains = extraQuestion<Head>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-trains',
  title: 'אותה מסילה',
  event: 'שתי רכבות אספקה נכנסו בטעות לאותה מסילה. לאחת הבלמים חלשים יותר. כמה חזק צריכה לבלום השנייה?',
  win: 'שתי הרכבות נעצרו ברגע האחרון.',
  fail: 'החישוב לא הספיק לעצור אותן.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    const [a1, a2] = pick(rng, [[4, 2], [4, 5], [5, 4], [2, 4], [5, 2], [2, 1]] as const)
    return { kmh: pick(rng, [72, 108, 144]), r: pick(rng, [0.5, 1]), a1, a2 }
  },
  intro: (n) =>
    `שתי רכבות נוסעות זו לקראת זו על אותה מסילה, כל אחת ב־${n.kmh} קמ״ש. כשהמרחק ביניהן ${f(gap(n))} מטר שני הנהגים מבחינים בסכנה, ואחרי ${seconds(n.r)} שניהם בולמים. רכבת א מאטה ב־${n.a1} מטר לשנייה בריבוע.`,
  parts: [
    part<Head>({ weight: 3, ...METER, sym: 'x₁', got: 'הדרך בזמן התגובה, שתיהן:', ask: () => 'בכמה מטרים מתקצר המרחק בזמן התגובה?', answer: reacted,
      hint: 'שתי הרכבות נוסעות.', how: 'שתי דרכי תגובה.', math: (n) => `x₁ = 2 · ${f(headSpeed(n))} · ${n.r}`,
      mistakes: (n) => [{ value: headSpeed(n) * n.r, explain: 'שתי הרכבות מתקרבות, ולכן יש לכפול בשתיים.' }] }),
    part<Head>({ weight: 4, ...METER, sym: 'x₂', got: 'דרך הבלימה של א:', ask: () => 'איזו דרך עוברת רכבת א מרגע הבלימה ועד העצירה?', answer: stopOne,
      hint: 'בלימה עד עצירה.', how: 'המהירות בריבוע, חלקי פעמיים התאוטה.', math: (n) => `x₂ = ${f(headSpeed(n))}² / (2 · ${n.a1})` }),
    part<Head>({ weight: 4, ...ACCEL, sym: 'a', uses: ['x₁', 'x₂'], got: 'התאוטה הדרושה:', ask: () => 'מה התאוטה המינימלית של רכבת ב, כדי שלא יתנגשו?', answer: (n) => n.a2,
      hint: 'כמה מטרים נשארים לב אחרי התגובה ואחרי הבלימה של א?', how: 'המרחק שנשאר לב, ואז a = v²/(2·x).', math: (n) => `a = ${f(headSpeed(n))}² / (2 · (${f(gap(n))} − ${f(reacted(n))} − ${f(stopOne(n))}))` }),
  ],
  scene: headOn,
})

type Police = { v: number; top: number; a: number; r: number }
const rise = (n: Police) => n.top / n.a
const lead = (n: Police) => n.v * n.r
const gapAtTop = (n: Police) => n.v * (n.r + rise(n)) - brakingDistance(n.top, n.a)
const after = (n: Police) => gapAtTop(n) / (n.top - n.v)
const caughtAt = (n: Police) => n.v * (n.r + rise(n) + after(n))

const police = extraQuestion<Police>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-police',
  title: 'אחרי המשאית הגנובה',
  event: 'משאית עם התרופות נגנבה מול עיניכם. ניידת יוצאת אחריה, אבל לוקח לשוטרת רגע להבין מה קרה.',
  win: 'הניידת עצרה את המשאית, והתרופות חזרו.',
  fail: 'הניידת חיכתה במקום הלא נכון, והמשאית ברחה.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    for (;;) {
      const n = { v: pick(rng, [25, 30]), top: pick(rng, [40, 50]), a: pick(rng, [2, 4, 5]), r: int(rng, 1, 3) }
      if (gapAtTop(n) > 0 && nice(rise(n)) && nice(after(n)) && nice(caughtAt(n))) return n
    }
  },
  intro: (n) =>
    `משאית חולפת על פני ניידת עומדת במהירות קבועה של ${n.v} מטר לשנייה. אחרי ${seconds(n.r)} הניידת יוצאת ממנוחה, מאיצה ב־${n.a} מטר לשנייה בריבוע עד ${n.top} מטר לשנייה, וממשיכה במהירות הזאת.`,
  parts: [
    part<Police>({ weight: 3, ...METER, sym: 'x₀', got: 'היתרון:', ask: () => 'כמה מטרים מקדימה המשאית כשהניידת יוצאת?', answer: lead,
      hint: 'המשאית נוסעת במהירות קבועה.', how: 'מהירות כפול זמן התגובה.', math: (n) => `x₀ = ${n.v} · ${n.r}` }),
    part<Police>({ weight: 4, ...SECOND, sym: 't', got: 'הזמן עד המהירות המרבית:', ask: () => 'כמה זמן מהיציאה לוקח לניידת להגיע למהירות המרבית?', answer: rise,
      hint: 'מהירות חלקי תאוצה.', how: 'מהירות חלקי תאוצה.', math: (n) => `t = ${n.top} / ${n.a}` }),
    part<Police>({ weight: 4, ...METER, sym: 'x', uses: ['x₀', 't'], got: 'מקום התפיסה:', ask: () => 'באיזה מרחק מנקודת היציאה של הניידת היא תשיג את המשאית?', answer: caughtAt,
      hint: 'בדקו את המרחק ביניהן כשהניידת מגיעה למהירות המרבית. משם הוא מתקצר בקצב קבוע.', how: 'המרחק שנשאר חלקי הפרש המהירויות, ואז מקום המשאית.', math: (n) => `x = ${n.v} · (${n.r} + ${f(rise(n))} + ${f(after(n))})`,
      lead: (n) => [
        { text: 'כמה מטרים מקדימה המשאית כשהניידת מגיעה למהירות המרבית.', math: `d = ${n.v} · (${n.r} + ${f(rise(n))}) − (${n.a} · ${f(rise(n))}²) / 2 = ${f(gapAtTop(n))} m` },
        { text: 'משם המרחק מתקצר בהפרש המהירויות.', math: `t₂ = ${f(gapAtTop(n))} / (${n.top} − ${n.v}) = ${f(after(n))} s` },
      ],
      mistakes: (n) => [{ value: n.v * (n.r + rise(n)), explain: 'ברגע הזה הניידת עוד לא השיגה את המשאית. מוסיפים את הזמן עד ההשגה.' }] }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'ניידת רודפת אחרי משאית',
      chaser: 'police',
      duration: n.r + rise(n) + after(n),
      meters: caughtAt(n),
      first: (t) =>
        t <= n.r ? 0 : t - n.r <= rise(n) ? distanceWithAcceleration({ acceleration: n.a, time: t - n.r }) : brakingDistance(n.top, n.a) + n.top * (t - n.r - rise(n)),
      second: (t) => n.v * t,
    }),
})

type Works = { kmh1: number; kmh2: number; a: number; km: number }
const fast = (n: Works) => toMetersPerSecond(n.kmh1)
const slow = (n: Works) => toMetersPerSecond(n.kmh2)
const changeTime = (n: Works) => (fast(n) - slow(n)) / n.a
const changeRoad = (n: Works) => (fast(n) ** 2 - slow(n) ** 2) / (2 * n.a)
const actual = (n: Works) => 2 * changeTime(n) + (n.km * 1000) / slow(n)
const usual = (n: Works) => (2 * changeRoad(n) + n.km * 1000) / fast(n)

const roadworks = extraQuestion<Works>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-roadworks',
  title: 'עבודות בכביש',
  event: 'קטע מהכביש בעבודות. המוקד צריך לדעת כמה זמן הפסדתם, לתכנן מחדש.',
  win: 'עדכנתם את לוח הזמנים בדיוק.',
  fail: 'הפסדתם יותר זמן ממה שדיווחתם.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => {
    for (;;) {
      const n = { kmh1: pick(rng, [72, 90, 108]), kmh2: pick(rng, [36, 54]), a: pick(rng, [2, 2.5, 3, 5]), km: pick(rng, [1.5, 3]) }
      if (nice(changeTime(n)) && nice(actual(n)) && nice(actual(n) - usual(n))) return n
    }
  },
  intro: (n) =>
    `נהג נוסע ${n.kmh1} קמ״ש, ומאט ל־${n.kmh2} קמ״ש לפני קטע עבודות באורך ${n.km} ק״מ. בסופו הוא חוזר למהירות הקודמת. התאוטה והתאוצה: ${n.a} מטר לשנייה בריבוע.`,
  parts: [
    part<Works>({ weight: 3, ...SECOND, sym: 't', got: 'זמן ההאטה:', ask: () => 'כמה זמן נמשכת ההאטה?', answer: changeTime,
      hint: 'עוברים למטר לשנייה.', how: 'שינוי המהירות חלקי התאוטה.', math: (n) => `t = (${f(fast(n))} − ${f(slow(n))}) / ${n.a}` }),
    part<Works>({ weight: 4, ...SECOND, sym: 'T', uses: ['t'], got: 'כל הזמן:', ask: () => 'כמה זמן עובר מתחילת ההאטה ועד שהוא שוב במהירות הקודמת?', answer: actual,
      hint: 'האטה, קטע עבודות, והאצה. ההאצה נמשכת כמו ההאטה.', how: 'שני זמני שינוי, ועוד זמן קטע העבודות.', math: (n) => `T = 2 · ${f(changeTime(n))} + ${n.km * 1000} / ${f(slow(n))}` }),
    part<Works>({ weight: 4, ...SECOND, sym: 'Δt', uses: ['T'], got: 'הזמן שהפסיד:', ask: () => 'כמה זמן הוא הפסיד, לעומת נסיעה רצופה במהירות הקודמת על אותה דרך?', answer: (n) => actual(n) - usual(n),
      hint: 'כמה מטרים עבר בסך הכול? כמה זמן זה היה לוקח במהירות הראשונה?', how: 'הזמן בפועל פחות הזמן הרגיל על אותה דרך.', math: (n) => `Δt = ${f(actual(n))} − (${f(2 * changeRoad(n) + n.km * 1000)} / ${f(fast(n))})`,
      lead: (n) => [
        { text: 'הדרך בהאטה, וכמוה בהאצה.', math: `d₁ = (${f(fast(n))}² − ${f(slow(n))}²) / (2 · ${n.a}) = ${f(changeRoad(n))} m` },
        { text: 'כל הדרך: ההאטה, קטע העבודות וההאצה.', math: `d = 2 · ${f(changeRoad(n))} + ${n.km * 1000} = ${f(2 * changeRoad(n) + n.km * 1000)} m` },
      ] }),
  ],
  scene: (n) => {
    const t = changeTime(n)
    const end = actual(n)
    const d = changeRoad(n)
    return moveScene({
      who: 'car',
      label: 'מכונית מאטה, עוברת קטע עבודות וחוזרת להאיץ',
      decor: along(['cone', d], ['worker', d + n.km * 150], ['cone', d + n.km * 350], ['barrier', d + n.km * 550], ['worker', d + n.km * 750], ['cone', d + n.km * 1000]),
      duration: end,
      meters: 2 * d + n.km * 1000,
      position: (x) =>
        x <= t
          ? distanceWithAcceleration({ speed: fast(n), acceleration: -n.a, time: x })
          : x <= end - t
            ? d + slow(n) * (x - t)
            : d + n.km * 1000 + distanceWithAcceleration({ speed: slow(n), acceleration: n.a, time: x - (end - t) }),
    })
  },
})

type Sprint = { va: number; vb: number; hold: number; r: number }
/** מאיצים 2 שניות, ואז שומרים על המהירות */
const run = (v: number, t: number) => (t <= 0 ? 0 : t <= 2 ? distanceWithAcceleration({ acceleration: v / 2, time: t }) : v + v * (t - 2))
const whole = (n: Sprint) => 2 + n.hold
const chaser = (n: Sprint) => run(n.va, whole(n))
const fleeing = (n: Sprint) => run(n.vb, whole(n) - n.r)
const safe = (n: Sprint) => chaser(n) - fleeing(n)

const chasedGap = extraQuestion<Sprint>({
  subtopicId: 'velocity-7',
  id: 'velocity-7-gap',
  title: 'המרחק הבטוח',
  event: 'דוושת הגז של מכונית נתקעה, והיא דוהרת לכיוון משאית האספקה שלכם עד שיאזל הדלק. כמה רחוק מספיק להיות?',
  win: 'שמרתם מרחק מספיק, והמכונית נעצרה מאחור.',
  fail: 'המרחק לא הספיק.',
  bonus: true,
  difficulty: 'challenge',
  numbers: (rng) => ({ va: pick(rng, [30, 35]), vb: pick(rng, [20, 25]), hold: pick(rng, [10, 15]), r: pick(rng, [0.5, 1]) }),
  intro: (n) =>
    `מכונית מתחילה לדהור לכיוון משאית עומדת. היא מגיעה ממנוחה ל־${n.va} מטר לשנייה תוך 2 שניות, שומרת עליה ${n.hold} שניות, ואז נעצרת מיד. המשאית יוצאת ממנה והלאה: אחרי ${seconds(n.r)} תגובה היא מגיעה ל־${n.vb} מטר לשנייה תוך 2 שניות, וממשיכה כך.`,
  parts: [
    part<Sprint>({ weight: 3, ...METER, sym: 'x₁', got: 'הדרך של המכונית:', ask: () => 'איזו דרך עוברת המכונית עד שהיא נעצרת?', answer: chaser,
      hint: 'שני שלבים: האצה, ואז מהירות קבועה.', how: 'חצי המהירות כפול 2 שניות, ועוד המהירות כפול זמן ההחזקה.', math: (n) => `x₁ = ${n.va} + ${n.va} · ${n.hold}` }),
    part<Sprint>({ weight: 4, ...METER, sym: 'x₂', got: 'הדרך של המשאית:', ask: () => 'איזו דרך עוברת המשאית באותו זמן?', answer: fleeing,
      hint: 'למשאית יש פחות זמן תנועה, בגלל התגובה.', how: 'אותו חישוב, כשזמן התנועה קצר בזמן התגובה.', math: (n) => `x₂ = ${n.vb} + ${n.vb} · (${whole(n)} − ${n.r} − 2)`,
      mistakes: (n) => [{ value: run(n.vb, whole(n)), explain: 'שכחתם את זמן התגובה.' }] }),
    part<Sprint>({ weight: 4, ...METER, sym: 'd', uses: ['x₁', 'x₂'], got: 'המרחק המינימלי:', ask: () => 'מה המרחק ההתחלתי הקטן ביותר ביניהן שבו המכונית לא תשיג את המשאית?', answer: safe,
      hint: 'כמה יותר עוברת המכונית מהמשאית?', how: 'מחסרים את הדרכים.', math: (n) => `d = ${chaser(n)} − ${f(fleeing(n))}` }),
  ],
  scene: (n) =>
    sideBySide({
      label: 'מכונית דוהרת אחרי משאית',
      duration: whole(n),
      meters: safe(n) + fleeing(n),
      first: (t) => run(n.va, t),
      second: (t) => safe(n) + run(n.vb, t - n.r),
    }),
})

export const storyBonus = [trains, police, roadworks, chasedGap]
