import { formatNumber as f, seconds } from '../../src/questions/engine'
import { areaUnder, brakingDistance, distanceWithAcceleration, speedAfterDistance } from '../../src/physics/kinematics'
import type { mission } from '../../src/story/mission'
import { part } from '../section'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

type Speeding = { v0: number; a: number; t: number }
type TwoStage = { a1: number; t1: number; a2: number; t2: number }
type Flat = { v: number; t: number }
type Rise = { v: number; t1: number; t2: number }
type Full = Rise & { t3: number }
type Start = { a: number; t: number }
type Brake = { v: number; a: number }
type Ramp = { v0: number; a: number; v: number }

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }

const final = (n: Speeding) => n.v0 + n.a * n.t

export const fromRest: Sections<Speeding> = {
  intro: (n) => `הרמזור התחלף לירוק. מכונית יצאה ממנוחה והגיעה למהירות ${final(n)} מטר לשנייה תוך ${n.t} שניות.`,
  whole: 0,
  parts: [
    part<Speeding>({ weight: 1, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה שלה?', answer: (n) => n.a,
      hint: 'בכמה המהירות גדלה בכל שנייה?', how: 'שינוי המהירות חלקי הזמן.', math: (n) => `a = ${final(n)} / ${n.t}`,
      mistakes: (n) => [{ value: final(n) * n.t, explain: 'כפלת. תאוצה היא שינוי מהירות חלקי זמן.' }] }),
    part<Speeding>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות שתי שניות אחר כך:', ask: () => 'אם תמשיך באותה תאוצה, מה תהיה המהירות שלה 2 שניות אחר כך?', answer: (n) => final(n) + 2 * n.a,
      hint: 'בכל שנייה נוספת אותה כמות מהירות.', how: 'מוסיפים את התוספת של שתי שניות.', math: (n) => `v = ${final(n)} + ${n.a} · 2`,
      mistakes: (n) => [{ value: final(n) + n.a, explain: 'זה אחרי שנייה אחת בלבד.' }] }),
    part<Speeding>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן למהירות כפולה:', ask: (n) => `שאלה הפוכה: כמה זמן מהרמזור עד שתגיע למהירות ${2 * final(n)} מטר לשנייה?`, answer: (n) => 2 * n.t,
      hint: 'המהירות מתחילה מאפס.', how: 'מהירות חלקי תאוצה.', math: (n) => `t = ${2 * final(n)} / ${n.a}` }),
  ],
}

export const overtake: Sections<Speeding> = {
  intro: (n) => `כדי לעבור לפני שהעץ נופל, הנהגת מאיצה מ־${n.v0} ל־${final(n)} מטר לשנייה במשך ${n.t} שניות.`,
  parts: [
    part<Speeding>({ weight: 1, ...SPEED, sym: 'Δv', got: 'שינוי המהירות:', ask: () => 'בכמה השתנתה המהירות?', answer: (n) => n.a * n.t,
      hint: 'בסוף פחות בהתחלה.', how: 'מחסרים.', math: (n) => `Δv = ${final(n)} − ${n.v0}`,
      mistakes: (n) => [{ value: final(n), explain: 'זו המהירות בסוף. היא לא התחילה מאפס.' }] }),
    part<Speeding>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה של המכונית?', answer: (n) => n.a,
      hint: 'שינוי המהירות חלקי הזמן.', how: 'שינוי המהירות חלקי הזמן.', math: (n) => `a = ${n.a * n.t} / ${n.t}`,
      mistakes: (n) => [{ value: final(n) / n.t, explain: 'חילקת את המהירות בסוף. מחלקים את השינוי.' }] }),
    part<Speeding>({ weight: 2, ...SPEED, sym: 'u', got: 'המהירות הממוצעת בהאצה:', ask: () => 'מה המהירות הממוצעת שלה בזמן ההאצה?', answer: (n) => (n.v0 + final(n)) / 2,
      hint: 'בתאוצה קבועה המהירות עולה בקצב אחיד.', how: 'ממוצע של ההתחלה והסוף.', math: (n) => `u = (${n.v0} + ${final(n)}) / 2` }),
    part<Speeding>({ weight: 3, ...METER, sym: 'Δx', got: 'הדרך בהאצה:', ask: () => 'שאלה מהצד: איזו דרך עברה בזמן ההאצה?', answer: (n) => ((n.v0 + final(n)) / 2) * n.t,
      hint: 'יש לכם מהירות ממוצעת וזמן.', how: 'מהירות ממוצעת כפול זמן.', math: (n) => `Δx = ${f((n.v0 + final(n)) / 2)} · ${n.t}`,
      mistakes: (n) => [{ value: final(n) * n.t, explain: 'היא לא נסעה כל הזמן במהירות שבסוף.' }] }),
  ],
}

const top = (n: TwoStage) => n.a1 * n.t1

export const twoStages: Sections<TwoStage> = {
  intro: (n) => `רכבת קלה יוצאת מהתחנה ממנוחה ומאיצה ${n.t1} שניות בתאוצה של ${n.a1} מטר לשנייה בריבוע. לפני הסיבוב היא בולמת ${seconds(n.t2)}, והמהירות יורדת ב־${n.a2} מטר לשנייה בכל שנייה.`,
  whole: 4,
  parts: [
    part<TwoStage>({ weight: 1, ...SPEED, sym: 'v₁', got: 'המהירות לפני הבלימה:', ask: () => 'מה המהירות שלה ברגע שהיא מתחילה לבלום?', answer: top,
      hint: 'כמה מהירות נוספה בכל שנייה, וכמה שניות?', how: 'תאוצה כפול זמן.', math: (n) => `v₁ = ${n.a1} · ${n.t1}` }),
    part<TwoStage>({ weight: 1, ...SPEED, sym: 'Δv', got: 'המהירות שאבדה בבלימה:', ask: () => 'בכמה יורדת המהירות בזמן הבלימה?', answer: (n) => n.a2 * n.t2,
      hint: 'בכל שנייה יורדת אותה כמות.', how: 'גודל התאוצה כפול זמן.', math: (n) => `Δv = ${n.a2} · ${n.t2}` }),
    part<TwoStage>({ weight: 2, ...SPEED, sym: 'v₂', got: 'המהירות בסיבוב:', ask: () => 'מה המהירות שלה בכניסה לסיבוב?', answer: (n) => top(n) - n.a2 * n.t2,
      hint: 'מהמהירות שהגיעה אליה מורידים את מה שאבד.', how: 'מחסרים.', math: (n) => `v₂ = ${top(n)} − ${n.a2 * n.t2}`,
      mistakes: (n) => [{ value: top(n) + n.a2 * n.t2, explain: 'בבלימה המהירות יורדת.' }] }),
    part<TwoStage>({ weight: 3, ...METER, sym: 'Δx', got: 'הדרך בזמן ההאצה:', ask: () => 'איזו דרך עברה בזמן ההאצה בלבד?', answer: (n) => distanceWithAcceleration({ acceleration: n.a1, time: n.t1 }),
      hint: 'ממנוחה: חצי, תאוצה, וזמן בריבוע.', how: 'דרך בתאוצה קבועה ממנוחה.', math: (n) => `Δx = (${n.a1} · ${n.t1}²) / 2`,
      mistakes: (n) => [{ value: top(n) * n.t1, explain: 'היא לא נסעה כל הזמן במהירות הסופית.' }] }),
    part<TwoStage>({ weight: 3, ...SECOND, sym: 't', got: 'זמן בלימה עד עצירה:', ask: () => 'שאלה הפוכה: כמה שניות של בלימה היו נדרשות כדי לעצור לגמרי?', answer: (n) => top(n) / n.a2,
      hint: 'המהירות צריכה לרדת עד אפס.', how: 'המהירות לפני הבלימה חלקי הירידה בכל שנייה.', math: (n) => `t = ${top(n)} / ${n.a2}` }),
  ],
}

export const rectangle: Sections<Flat> = {
  intro: (n) => `בגרף רואים משאית שנוסעת במהירות קבועה של ${n.v} מטר לשנייה במשך ${n.t} שניות.`,
  parts: [
    part<Flat>({ weight: 1, ...METER, sym: 'Δx', got: 'הדרך:', ask: () => 'איזו דרך היא עברה?', answer: (n) => areaUnder([[0, n.v], [n.t, n.v]]),
      hint: 'השטח שמתחת לקו הוא מלבן.', how: 'שטח המלבן.', math: (n) => `Δx = ${n.v} · ${n.t}` }),
    part<Flat>({ weight: 2, ...METER, sym: 'Δx₁', got: 'הדרך בחצי הזמן:', ask: () => 'איזה חלק מהשטח הוא החצי הראשון של הזמן? כמה מטרים עברה בו?', answer: (n) => (n.v * n.t) / 2,
      hint: 'מלבן עם אותו גובה וחצי רוחב.', how: 'אותה מהירות, חצי מהזמן.', math: (n) => `Δx₁ = ${n.v} · ${n.t / 2}` }),
    part<Flat>({ weight: 2, ...SPEED, sym: 'u', got: 'מהירות המשאית המהירה:', ask: () => 'שאלה הפוכה: משאית אחרת עברה את כל הדרך בחצי מהזמן. מה המהירות שלה?', answer: (n) => 2 * n.v,
      hint: 'אותו שטח, חצי רוחב. מה הגובה?', how: 'דרך חלקי זמן.', math: (n) => `u = ${n.v * n.t} / ${n.t / 2}`,
      mistakes: (n) => [{ value: n.v / 2, explain: 'פחות זמן לאותה דרך פירושו מהר יותר.' }] }),
  ],
}

const riseTotal = (n: Rise) => (n.v * n.t1) / 2 + n.v * n.t2

export const rise: Sections<Rise> = {
  intro: (n) => `האופנוע יוצא ממנוחה ומגיע ל־${n.v} מטר לשנייה תוך ${n.t1} שניות. אחר כך הוא ממשיך במהירות הזאת עוד ${n.t2} שניות, עד הגשר.`,
  parts: [
    part<Rise>({ weight: 2, ...METER, sym: 'Δx₁', got: 'הדרך בהאצה:', ask: () => 'איזו דרך עבר בזמן ההאצה?', answer: (n) => (n.v * n.t1) / 2,
      hint: 'בגרף זה שטח של משולש.', how: 'שטח משולש.', math: (n) => `Δx₁ = (${n.v} · ${n.t1}) / 2`,
      mistakes: (n) => [{ value: n.v * n.t1, explain: 'זה שטח מלבן. כאן המהירות עולה מאפס, ולכן משולש.' }] }),
    part<Rise>({ weight: 1, ...METER, sym: 'Δx₂', got: 'הדרך במהירות קבועה:', ask: () => 'ואיזו דרך עבר במהירות הקבועה?', answer: (n) => n.v * n.t2,
      hint: 'שטח של מלבן.', how: 'שטח מלבן.', math: (n) => `Δx₂ = ${n.v} · ${n.t2}` }),
    part<Rise>({ weight: 2, ...METER, sym: 'Δx', got: 'המרחק לגשר:', ask: () => 'מה המרחק עד הגשר?', answer: riseTotal,
      hint: 'כל השטח שמתחת לקו.', how: 'מחברים את שני השטחים.', math: (n) => `Δx = ${(n.v * n.t1) / 2} + ${n.v * n.t2}` }),
    part<Rise>({ weight: 3, ...SECOND, sym: 't', got: 'זמן בלי האצה:', ask: (n) => `שאלה מהצד: אילו נסע כל הדרך במהירות ${n.v} מטר לשנייה, מההתחלה, תוך כמה שניות היה מגיע?`, answer: (n) => riseTotal(n) / n.v,
      hint: 'דרך חלקי מהירות.', how: 'כל הדרך חלקי המהירות.', math: (n) => `t = ${riseTotal(n)} / ${n.v}`,
      mistakes: (n) => [{ value: n.t1 + n.t2, explain: 'זה הזמן עם ההאצה. בלעדיה מגיעים קודם.' }] }),
  ],
}

const parts = (n: Full) => [(n.v * n.t1) / 2, n.v * n.t2, (n.v * n.t3) / 2] as const
const full = (n: Full) => parts(n)[0] + parts(n)[1] + parts(n)[2]

export const station: Sections<Full> = {
  intro: (n) => `רכבת נוסעת בין שתי תחנות. היא מאיצה ממנוחה ל־${n.v} מטר לשנייה תוך ${n.t1} שניות, נוסעת כך ${n.t2} שניות, ובולמת עד עצירה תוך ${n.t3} שניות.`,
  parts: [
    part<Full>({ weight: 2, ...METER, sym: 'Δx₁', got: 'הדרך בהאצה:', ask: () => 'איזו דרך עברה בזמן ההאצה?', answer: (n) => parts(n)[0],
      hint: 'משולש.', how: 'שטח משולש.', math: (n) => `Δx₁ = (${n.v} · ${n.t1}) / 2` }),
    part<Full>({ weight: 1, ...METER, sym: 'Δx₂', got: 'הדרך במהירות קבועה:', ask: () => 'ובזמן הנסיעה במהירות קבועה?', answer: (n) => parts(n)[1],
      hint: 'מלבן.', how: 'שטח מלבן.', math: (n) => `Δx₂ = ${n.v} · ${n.t2}` }),
    part<Full>({ weight: 2, ...METER, sym: 'Δx₃', got: 'הדרך בבלימה:', ask: () => 'ובזמן הבלימה?', answer: (n) => parts(n)[2],
      hint: 'שוב משולש, הפעם יורד.', how: 'שטח משולש.', math: (n) => `Δx₃ = (${n.v} · ${n.t3}) / 2` }),
    part<Full>({ weight: 2, ...METER, sym: 'Δx', got: 'המרחק בין התחנות:', ask: () => 'מה המרחק בין התחנות?', answer: full,
      hint: 'שלושת השטחים יחד.', how: 'מחברים.', math: (n) => `Δx = ${parts(n).join(' + ')}` }),
    part<Full>({ weight: 3, ...SECOND, sym: 't', got: 'זמן בלי לעצור ולהאיץ:', ask: () => 'שאלה מהצד: רכבת מהירה עוברת את אותו מרחק במהירות המרבית בלי להאיץ ובלי לבלום. כמה זמן ייקח לה?', answer: (n) => full(n) / n.v,
      hint: 'דרך חלקי מהירות.', how: 'כל הדרך חלקי המהירות.', math: (n) => `t = ${full(n)} / ${n.v}` }),
  ],
}

const startDistance = (n: Start) => distanceWithAcceleration({ acceleration: n.a, time: n.t })

export const start: Sections<Start> = {
  intro: (n) => `מכונית יוצאת ממנוחה בתאוצה קבועה של ${n.a} מטר לשנייה בריבוע, ונוסעת כך ${n.t} שניות.`,
  whole: 2,
  parts: [
    part<Start>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות בסוף:', ask: () => 'מה המהירות שלה בסוף הזמן הזה?', answer: (n) => n.a * n.t,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${n.a} · ${n.t}` }),
    part<Start>({ weight: 2, ...METER, sym: 'Δx', got: 'הדרך:', ask: () => 'איזו דרך עברה בזמן הזה?', answer: startDistance,
      hint: 'אל תשכחו את הריבוע ואת החצי.', how: 'דרך בתאוצה קבועה ממנוחה.', math: (n) => `Δx = (${n.a} · ${n.t}²) / 2`,
      mistakes: (n) => [{ value: n.a * n.t ** 2, explain: 'כמעט. שכחת לחלק ב־2.' }] }),
    part<Start>({ weight: 2, ...METER, sym: 'Δx₂', got: 'הדרך בזמן כפול:', ask: (n) => `שאלה מהצד: איזו דרך תעבור בזמן כפול, ${2 * n.t} שניות?`, answer: (n) => 4 * startDistance(n),
      hint: 'הזמן בנוסחה בריבוע.', how: 'זמן פי 2 נותן דרך פי 4.', math: (n) => `Δx₂ = 4 · ${f(startDistance(n))}`,
      mistakes: (n) => [{ value: 2 * startDistance(n), explain: 'בתאוצה הדרך גדלה בריבוע הזמן.' }] }),
  ],
}

const stop = (n: Brake) => brakingDistance(n.v, n.a)

export const brake: Sections<Brake> = {
  intro: (n) => `המשאית נוסעת במהירות ${n.v} מטר לשנייה. בבלימה המהירות יורדת ב־${n.a} מטר לשנייה בכל שנייה.`,
  whole: 3,
  parts: [
    part<Brake>({ weight: 1, ...SECOND, sym: 't', got: 'זמן הבלימה:', ask: () => 'כמה זמן נמשכת הבלימה עד עצירה?', answer: (n) => n.v / n.a,
      hint: 'כמה פעמים צריך להוריד כדי להגיע לאפס?', how: 'מהירות חלקי הירידה בכל שנייה.', math: (n) => `t = ${n.v} / ${n.a}` }),
    part<Brake>({ weight: 2, ...SPEED, sym: 'u', got: 'המהירות הממוצעת בבלימה:', ask: () => 'מה המהירות הממוצעת של המשאית בזמן הבלימה?', answer: (n) => n.v / 2,
      hint: 'המהירות יורדת בקצב אחיד עד אפס.', how: 'ממוצע של ההתחלה והאפס.', math: (n) => `u = (${n.v} + 0) / 2` }),
    part<Brake>({ weight: 2, ...METER, sym: 'Δx', got: 'מרחק הבלימה:', ask: () => 'כמה מטרים לפני המחסום הנהג חייב להתחיל לבלום?', answer: stop,
      hint: 'מהירות ממוצעת כפול זמן.', how: 'נוסחת מרחק הבלימה.', math: (n) => `Δx = ${n.v}² / (2 · ${n.a})`,
      mistakes: (n) => [{ value: n.v ** 2 / n.a, explain: 'שכחת את ה־2 שבמכנה.' }] }),
    part<Brake>({ weight: 3, ...ACCEL, sym: 'a₂', got: 'הבלימה שמספיקה במרחק כפול:', ask: (n) => `שאלה הפוכה: אם מתחילים לבלום ${f(2 * stop(n))} מטר לפני המחסום, באיזה קצב מספיק שהמהירות תרד?`, answer: (n) => n.a / 2,
      hint: 'מרחק פי 2. מה קורה לתאוצה הדרושה?', how: 'מבודדים את התאוצה בנוסחת הבלימה.', math: (n) => `a₂ = ${n.v}² / (2 · ${f(2 * stop(n))})` }),
  ],
}

const length = (n: Ramp) => (n.v ** 2 - n.v0 ** 2) / (2 * n.a)
const time = (n: Ramp) => (n.v - n.v0) / n.a

export const ramp: Sections<Ramp> = {
  intro: (n) => `מכונית נכנסת לנתיב ההאצה במהירות ${n.v0} מטר לשנייה, ומאיצה בתאוצה של ${n.a} מטר לשנייה בריבוע לאורך ${f(length(n))} מטר.`,
  whole: 3,
  parts: [
    part<Ramp>({ weight: 3, ...SPEED, sym: 'v', got: 'מהירות ההשתלבות:', ask: () => 'באיזו מהירות היא משתלבת בתנועה?', answer: (n) => speedAfterDistance({ speed: n.v0, acceleration: n.a, distance: length(n) }),
      hint: 'הזמן לא נתון. איזו נוסחה מסתדרת בלעדיו?', how: 'v² = v₀² + 2aΔx, ואז שורש.', math: (n) => `v = √(${n.v0}² + 2 · ${n.a} · ${f(length(n))})`,
      mistakes: (n) => [{ value: Math.sqrt(2 * n.a * length(n)), explain: 'שכחת את המהירות ההתחלתית.' }] }),
    part<Ramp>({ weight: 1, ...SPEED, sym: 'Δv', got: 'תוספת המהירות:', ask: () => 'בכמה גדלה המהירות בנתיב?', answer: (n) => n.v - n.v0,
      hint: 'סוף פחות התחלה.', how: 'מחסרים.', math: (n) => `Δv = ${n.v} − ${n.v0}` }),
    part<Ramp>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן בנתיב:', ask: () => 'כמה זמן היא בנתיב ההאצה?', answer: time,
      hint: 'תוספת המהירות חלקי התאוצה.', how: 'מבודדים את הזמן.', math: (n) => `t = ${n.v - n.v0} / ${n.a}` }),
    part<Ramp>({ weight: 2, ...SPEED, sym: 'u', got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת שלה בנתיב?', answer: (n) => (n.v + n.v0) / 2,
      hint: 'תאוצה קבועה.', how: 'ממוצע של ההתחלה והסוף.', math: (n) => `u = (${n.v0} + ${n.v}) / 2` }),
    part<Ramp>({ weight: 2, ...METER, sym: 'x₀', got: 'הדרך בלי להאיץ:', ask: () => 'שאלה מהצד: איזו דרך הייתה עוברת באותו זמן אילו לא האיצה בכלל?', answer: (n) => n.v0 * time(n),
      hint: 'מהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `x₀ = ${n.v0} · ${f(time(n))}` }),
    part<Ramp>({ weight: 4, ...ACCEL, sym: 'a₂', got: 'התאוצה בנתיב כפול:', ask: (n) => `שאלה הפוכה: בנתיב אחר, באורך ${f(2 * length(n))} מטר, מכונית צריכה להגיע מאותה מהירות לאותה מהירות. איזו תאוצה מספיקה?`, answer: (n) => n.a / 2,
      hint: 'שינוי המהירויות זהה, והדרך כפולה.', how: 'מבודדים את התאוצה.', math: (n) => `a₂ = (${n.v}² − ${n.v0}²) / (2 · ${f(2 * length(n))})` }),
  ],
}
