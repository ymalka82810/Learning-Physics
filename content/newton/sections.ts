import { connected, frictionForce, G, normalInElevator, slopeAcceleration, weight } from '../../src/physics/dynamics'
import { brakingDistance } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'
import { part } from '../section'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

const FORCE = { unit: 'ניוטון', sign: 'N' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const METER = { unit: 'מטר', sign: 'm' }
const SECOND = { unit: 'שניות', sign: 's' }
const MASS = { unit: 'ק״ג', sign: 'kg' }
const gravity = () => `(g = ${G})`
/** מספר בתוך נוסחה */
const v = (value: number) => f(Math.round(value * 1e6) / 1e6)

// כוח ושקול כוחות

type Two = { right: number; left: number }
type Three = { a: number; b: number; left: number }
type Corner = { x: number; y: number }

export const opposite: Sections<Two> = {
  intro: (n) => `ספה חוסמת את השביל. שכן אחד מושך אותה ימינה ב־${n.right} ניוטון, והשני שמאלה ב־${n.left} ניוטון.`,
  parts: [
    part<Two>({ weight: 1, ...FORCE, sym: 'ΣF', got: 'שקול הכוחות, ימינה:', ask: () => 'מה גודל שקול הכוחות?', answer: (n) => n.right - n.left,
      hint: 'כוחות מנוגדים. מה נשאר?', how: 'כוחות מנוגדים מחסרים.', math: (n) => `ΣF = ${n.right} − ${n.left}`,
      mistakes: (n) => [{ value: n.right + n.left, explain: 'מחברים רק כוחות באותו כיוון.' }] }),
    part<Two>({ weight: 2, ...FORCE, sym: 'F', got: 'מה שחסר לשמאלי כדי לאזן:', ask: () => 'שאלה הפוכה: בכמה השכן השמאלי צריך להגדיל את הכוח שלו כדי שהספה תהיה בשיווי משקל?', answer: (n) => n.right - n.left,
      hint: 'בשיווי משקל השקול הוא אפס.', how: 'משלימים בדיוק את מה שנשאר.', math: (n) => `F = ${n.right} − ${n.left}` }),
    part<Two>({ weight: 2, ...FORCE, sym: 'ΣF₂', got: 'השקול כששניהם מושכים ימינה:', ask: () => 'שאלה מהצד: מה היה השקול אילו שניהם משכו ימינה?', answer: (n) => n.right + n.left,
      hint: 'עכשיו הכוחות באותו כיוון.', how: 'כוחות באותו כיוון מחברים.', math: (n) => `ΣF₂ = ${n.right} + ${n.left}` }),
  ],
}

export const three: Sections<Three> = {
  intro: (n) => `שני חברים דוחפים את הרכב קדימה בכוחות של ${n.a} ו־${n.b} ניוטון, והחול מתנגד בכוח של ${n.left} ניוטון אחורה.`,
  parts: [
    part<Three>({ weight: 1, ...FORCE, sym: 'F', got: 'הדחיפה של שניהם יחד:', ask: () => 'מה הכוח ששני החברים מפעילים יחד?', answer: (n) => n.a + n.b,
      hint: 'אותו כיוון.', how: 'מחברים.', math: (n) => `F = ${n.a} + ${n.b}` }),
    part<Three>({ weight: 2, ...FORCE, sym: 'ΣF', got: 'שקול הכוחות:', ask: () => 'מה גודל שקול הכוחות?', answer: (n) => n.a + n.b - n.left,
      hint: 'החול דוחף לכיוון ההפוך.', how: 'מחסרים את ההתנגדות.', math: (n) => `ΣF = ${n.a + n.b} − ${n.left}`,
      mistakes: (n) => [{ value: n.a + n.b + n.left, explain: 'את ההתנגדות מחסרים.' }] }),
    part<Three>({ weight: 2, ...FORCE, sym: 'f', got: 'התנגדות שהייתה מאזנת:', ask: () => 'שאלה הפוכה: איזו התנגדות של החול הייתה מאזנת את שני הדוחפים בדיוק?', answer: (n) => n.a + n.b,
      hint: 'מתי השקול אפס?', how: 'ההתנגדות צריכה להיות שווה לדחיפה.', math: (n) => `f = ${n.a + n.b}` }),
    part<Three>({ weight: 3, ...FORCE, sym: 'F₃', got: 'דחיפה של חבר שלישי:', ask: () => 'שאלה מהצד: מצטרף חבר שלישי. כמה הוא צריך לדחוף כדי שהשקול יהיה כפול ממה שמצאתם?', answer: (n) => n.a + n.b - n.left,
      hint: 'כמה חסר בין השקול הנוכחי לכפול ממנו?', how: 'החדש פחות הישן.', math: (n) => `F₃ = ${2 * (n.a + n.b - n.left)} − ${n.a + n.b - n.left}` }),
  ],
}

const hyp = (n: Corner) => Math.hypot(n.x, n.y)

export const corner: Sections<Corner> = {
  intro: (n) => `שתי סירות גוררות אסדה. האחת מושכת בכוח של ${n.x} ניוטון והשנייה בכוח של ${n.y} ניוטון.`,
  whole: 3,
  parts: [
    part<Corner>({ weight: 1, ...FORCE, sym: 'F₁', got: 'שתיהן לאותו כיוון:', ask: () => 'אם שתיהן מושכות מזרחה, מה השקול?', answer: (n) => n.x + n.y,
      hint: 'אותו כיוון.', how: 'מחברים.', math: (n) => `F₁ = ${n.x} + ${n.y}` }),
    part<Corner>({ weight: 1, ...FORCE, sym: 'F₂', got: 'בכיוונים מנוגדים:', ask: () => 'ואם האחת מושכת מזרחה והשנייה מערבה?', answer: (n) => Math.abs(n.x - n.y),
      hint: 'כיוונים מנוגדים.', how: 'הגדול פחות הקטן.', math: (n) => `F₂ = ${Math.max(n.x, n.y)} − ${Math.min(n.x, n.y)}` }),
    part<Corner>({ weight: 3, ...FORCE, sym: 'ΣF', got: 'השקול בזווית ישרה:', ask: () => 'עכשיו האחת מושכת מזרחה והשנייה צפונה. מה גודל השקול?', answer: hyp,
      hint: 'משולש ישר זווית.', how: 'משפט פיתגורס.', math: (n) => `ΣF = √(${n.x}² + ${n.y}²)`,
      mistakes: (n) => [{ value: n.x + n.y, explain: 'כשיש זווית ישרה לא מחברים ישירות.' }] }),
    part<Corner>({ weight: 2, ...FORCE, sym: 'F₃', got: 'הכוח שעוצר את האסדה:', ask: () => 'שאלה הפוכה: באיזה כוח סירה שלישית צריכה למשוך כדי שהאסדה לא תאיץ?', answer: hyp,
      hint: 'היא צריכה לבטל את השקול.', how: 'כוח שווה לשקול, בכיוון ההפוך.', math: (n) => `F₃ = ${v(hyp(n))}` }),
    part<Corner>({ weight: 3, ...FORCE, sym: 'F₄', got: 'השקול כשמכפילים את שני הכוחות:', ask: () => 'שאלה מהצד: כל אחת מושכת פי 2 יותר חזק, עדיין בזווית ישרה. מה השקול?', answer: (n) => 2 * hyp(n),
      hint: 'כל צלעות המשולש גדלות יחד.', how: 'השקול גדל פי 2.', math: (n) => `F₄ = 2 · ${v(hyp(n))}` }),
  ],
}

// תרשים כוחות

type Case = { story: number; mass: number }
type Lift = { mass: number; up: number }
type Push = Lift & { down: number }

const cases = [
  { text: (m: number) => `ארגז של ${m} ק״ג מונח על רצפת המחסן, ואף אחד לא נוגע בו.`, count: 2, holder: 'הנורמל' },
  { text: (m: number) => `מנורה של ${m} ק״ג תלויה מהתקרה על כבל.`, count: 2, holder: 'מתיחות הכבל' },
  { text: (m: number) => `דוחפים ארגז של ${m} ק״ג אופקית על רצפה חלקה לגמרי.`, count: 3, holder: 'הנורמל' },
  { text: (m: number) => `גוררים ארגז של ${m} ק״ג בחבל אופקי על רצפה מחוספסת.`, count: 4, holder: 'הנורמל' },
]

export const count: Sections<Case> = {
  intro: (n) => `${cases[n.story]!.text(n.mass)} ${gravity()}`,
  whole: 1,
  parts: [
    part<Case>({ weight: 1, unit: 'כוחות', sign: 'כוחות', sym: 'n', got: 'מספר הכוחות:', ask: () => 'כמה כוחות פועלים על הגוף?', answer: (n) => cases[n.story]!.count,
      hint: 'המשקל, ואז כל מה שנוגע בגוף.', how: 'סופרים משקל ואת כל מי שנוגע.', math: (n) => `n = ${Array(cases[n.story]!.count).fill(1).join(' + ')}` }),
    part<Case>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה גודל המשקל של הגוף?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים את המסה ב־g.', math: (n) => `W = ${n.mass} · ${G}`,
      mistakes: (n) => [{ value: n.mass, explain: 'זו המסה. משקל הוא כוח.' }] }),
    part<Case>({ weight: 2, ...FORCE, sym: 'F', got: 'הכוח שמחזיק את הגוף:', ask: (n) => `שאלה מהצד: מה גודל ${cases[n.story]!.holder}?`, answer: (n) => weight(n.mass),
      hint: 'הגוף לא זז למעלה או למטה.', how: 'אין תאוצה אנכית, ולכן הכוח שווה למשקל.', math: (n) => `F = ${v(weight(n.mass))}` }),
  ],
}

export const lift: Sections<Lift> = {
  intro: (n) => `מזוודה של ${n.mass} ק״ג עומדת על הרצפה. מושכים את הידית למעלה בכוח של ${n.up} ניוטון, והיא לא מתרוממת. ${gravity()}`,
  whole: 2,
  parts: [
    part<Lift>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה משקל המזוודה?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.mass} · ${G}` }),
    part<Lift>({ weight: 3, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'באיזה כוח הרצפה דוחפת אותה למעלה?', answer: (n) => weight(n.mass) - n.up,
      hint: 'היד והרצפה מחזיקות יחד את המשקל.', how: 'המשקל פחות המשיכה.', math: (n) => `N = ${v(weight(n.mass))} − ${n.up}`,
      mistakes: (n) => [{ value: weight(n.mass) + n.up, explain: 'המשיכה עוזרת לרצפה, ולכן מחסרים.' }] }),
    part<Lift>({ weight: 2, ...FORCE, sym: 'F', got: 'כוח שמנתק מהרצפה:', ask: () => 'שאלה הפוכה: באיזה כוח צריך למשוך כדי שהנורמל יתאפס?', answer: (n) => weight(n.mass),
      hint: 'אז היד מחזיקה לבד.', how: 'היד צריכה להחזיק את כל המשקל.', math: (n) => `F = ${v(weight(n.mass))}` }),
    part<Lift>({ weight: 2, ...FORCE, sym: 'N₂', got: 'הנורמל כשלוחצים למטה:', ask: (n) => `שאלה מהצד: במקום למשוך, לוחצים למטה בכוח של ${n.up} ניוטון. מה הנורמל עכשיו?`, answer: (n) => weight(n.mass) + n.up,
      hint: 'עכשיו הרצפה מחזיקה גם את הלחיצה.', how: 'משקל ועוד לחיצה.', math: (n) => `N₂ = ${v(weight(n.mass))} + ${n.up}` }),
  ],
}

const load = (n: Push) => weight(n.mass) + n.down

export const pushLift: Sections<Push> = {
  intro: (n) => `ארגז של ${n.mass} ק״ג על רצפת משאית. עובד אחד נשען עליו ב־${n.down} ניוטון כלפי מטה, ועובדת אחרת מושכת אותו למעלה ב־${n.up} ניוטון. הארגז לא זז. ${gravity()}`,
  whole: 3,
  parts: [
    part<Push>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה משקל הארגז?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.mass} · ${G}` }),
    part<Push>({ weight: 2, ...FORCE, sym: 'F↓', got: 'כל מה שדוחף למטה:', ask: () => 'מה סכום הכוחות כלפי מטה?', answer: load,
      hint: 'המשקל, ועוד מישהו.', how: 'משקל ועוד ההישענות.', math: (n) => `F↓ = ${v(weight(n.mass))} + ${n.down}` }),
    part<Push>({ weight: 3, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל שמפעילה הרצפה?', answer: (n) => load(n) - n.up,
      hint: 'מה שדוחף מעלה שווה למה שדוחף מטה.', how: 'מה שדוחף למטה פחות המשיכה.', math: (n) => `N = ${v(load(n))} − ${n.up}`,
      mistakes: (n) => [{ value: load(n) + n.up, explain: 'החבל מושך למעלה, ולכן מקטין את הנורמל.' }] }),
    part<Push>({ weight: 2, ...FORCE, sym: 'N₂', got: 'הנורמל בלי ההישענות:', ask: () => 'העובד קם והולך. מה הנורמל עכשיו?', answer: (n) => weight(n.mass) - n.up,
      hint: 'אחד הכוחות נעלם.', how: 'משקל פחות משיכה.', math: (n) => `N₂ = ${v(weight(n.mass))} − ${n.up}` }),
    part<Push>({ weight: 3, ...FORCE, sym: 'F', got: 'משיכה שמאפסת את הנורמל:', ask: () => 'שאלה הפוכה: כשהעובד נשען, באיזה כוח צריך למשוך כדי שהארגז יתנתק מהרצפה?', answer: load,
      hint: 'הנורמל אפס.', how: 'המשיכה צריכה להשתוות לכל מה שדוחף למטה.', math: (n) => `F = ${v(load(n))}` }),
  ],
}

// החוק הראשון

type Glide = { speed: number; time: number }
type Balance = { engine: number; road: number; speed: number }
type Launch = { a: number; t1: number; t2: number }

export const glide: Sections<Glide> = {
  intro: (n) => `מזחלת מחליקה על קרח חלק במהירות ${n.speed} מטר לשנייה. אף אחד לא מושך אותה, ואין חיכוך.`,
  whole: 2,
  parts: [
    part<Glide>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות אחרי הזמן הזה:', ask: (n) => `מה תהיה המהירות שלה אחרי ${n.time} שניות?`, answer: (n) => n.speed,
      hint: 'איזה כוח יכול לשנות אותה?', how: 'אין כוח, ולכן המהירות לא משתנה.', math: (n) => `v = ${n.speed}`,
      mistakes: (n) => [{ value: n.speed * n.time, explain: 'זו הדרך, ולא המהירות.' }] }),
    part<Glide>({ weight: 2, ...METER, sym: 'Δx', got: 'הדרך:', ask: () => 'איזו דרך היא עוברת בזמן הזה?', answer: (n) => n.speed * n.time,
      hint: 'מהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `Δx = ${n.speed} · ${n.time}` }),
    part<Glide>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן לדרך כפולה:', ask: (n) => `שאלה הפוכה: תוך כמה זמן היא תעבור ${2 * n.speed * n.time} מטר?`, answer: (n) => 2 * n.time,
      hint: 'דרך חלקי מהירות.', how: 'מבודדים את הזמן.', math: (n) => `t = ${2 * n.speed * n.time} / ${n.speed}` }),
  ],
}

export const balance: Sections<Balance> = {
  intro: (n) => `משאית נוסעת בכביש ישר במהירות קבועה של ${n.speed} מטר לשנייה. המנוע דוחף קדימה ב־${n.engine} ניוטון, והכביש מתנגד ב־${n.road} ניוטון. גם האוויר מתנגד.`,
  parts: [
    part<Balance>({ weight: 2, ...FORCE, sym: 'f', got: 'כל ההתנגדות יחד:', ask: () => 'מה סכום כל כוחות ההתנגדות?', answer: (n) => n.engine,
      hint: 'מהירות קבועה. מה השקול?', how: 'השקול אפס, ולכן ההתנגדות שווה לכוח המנוע.', math: (n) => `f = ${n.engine}` }),
    part<Balance>({ weight: 2, ...FORCE, sym: 'F', got: 'התנגדות האוויר:', ask: () => 'מה כוח ההתנגדות של האוויר?', answer: (n) => n.engine - n.road,
      hint: 'מההתנגדות הכוללת מורידים את הכביש.', how: 'מחסרים.', math: (n) => `F = ${n.engine} − ${n.road}` }),
    part<Balance>({ weight: 1, ...METER, sym: 'Δx', got: 'הדרך בעשר שניות:', ask: () => 'איזו דרך היא עוברת ב־10 שניות?', answer: (n) => n.speed * 10,
      hint: 'המהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `Δx = ${n.speed} · 10` }),
    part<Balance>({ weight: 3, ...FORCE, sym: 'F₂', got: 'כוח המנוע מול רוח חזקה:', ask: () => 'שאלה מהצד: רוח מכפילה את התנגדות האוויר. באיזה כוח המנוע צריך לדחוף כדי לשמור על אותה מהירות?', answer: (n) => n.road + 2 * (n.engine - n.road),
      hint: 'הכביש לא השתנה.', how: 'הכביש ועוד פעמיים האוויר.', math: (n) => `F₂ = ${n.road} + 2 · ${n.engine - n.road}`,
      mistakes: (n) => [{ value: 2 * n.engine, explain: 'רק התנגדות האוויר הוכפלה.' }] }),
  ],
}

const boost = (n: Launch) => (n.a * n.t1 ** 2) / 2
const cruise = (n: Launch) => n.a * n.t1 * n.t2

export const launch: Sections<Launch> = {
  intro: (n) => `חללית יוצאת ממנוחה בחלל הריק. המנוע פועל ${n.t1} שניות ונותן לה תאוצה של ${n.a} מטר לשנייה בריבוע, ואז נכבה. עוקבים אחריה עוד ${n.t2} שניות.`,
  whole: 0,
  parts: [
    part<Launch>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות כשהמנוע נכבה:', ask: () => 'מה המהירות שלה ברגע שהמנוע נכבה?', answer: (n) => n.a * n.t1,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${n.a} · ${n.t1}` }),
    part<Launch>({ weight: 2, ...METER, sym: 'Δx₁', got: 'הדרך כשהמנוע פועל:', ask: () => 'איזו דרך עברה בזמן שהמנוע פעל?', answer: boost,
      hint: 'ממנוחה, בתאוצה קבועה.', how: 'חצי, תאוצה, זמן בריבוע.', math: (n) => `Δx₁ = (${n.a} · ${n.t1}²) / 2` }),
    part<Launch>({ weight: 2, ...METER, sym: 'Δx₂', got: 'הדרך עם מנוע כבוי:', ask: () => 'ואיזו דרך עברה אחרי שנכבה?', answer: cruise,
      hint: 'אין כוח. מה קורה למהירות?', how: 'מהירות קבועה כפול זמן.', math: (n) => `Δx₂ = ${n.a * n.t1} · ${n.t2}` }),
    part<Launch>({ weight: 2, ...METER, sym: 'Δx', got: 'כל הדרך:', ask: () => 'מה הדרך בסך הכול?', answer: (n) => boost(n) + cruise(n),
      hint: 'שני החלקים.', how: 'מחברים.', math: (n) => `Δx = ${v(boost(n))} + ${cruise(n)}` }),
    part<Launch>({ weight: 3, ...SECOND, sym: 't', got: 'זמן בלי מנוע לדרך כפולה:', ask: (n) => `שאלה הפוכה: כמה זמן עם מנוע כבוי צריך כדי לעבור ${2 * cruise(n)} מטר?`, answer: (n) => 2 * n.t2,
      hint: 'דרך חלקי מהירות.', how: 'מבודדים את הזמן.', math: (n) => `t = ${2 * cruise(n)} / ${n.a * n.t1}` }),
  ],
}

// החוק השני

type Simple = { mass: number; force: number }
type Resisted = { mass: number; force: number; resistance: number }
type Start = { mass: number; speed: number; time: number; resistance: number }

export const accelerate: Sections<Simple> = {
  intro: (n) => `מזחלת מטען של ${n.mass} ק״ג על קרח חלק. מושכים אותה בכוח אופקי של ${n.force} ניוטון.`,
  whole: 1,
  parts: [
    part<Simple>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה שלה?', answer: (n) => n.force / n.mass,
      hint: 'F = m · a.', how: 'כוח חלקי מסה.', math: (n) => `a = ${n.force} / ${n.mass}`,
      mistakes: (n) => [{ value: n.force * n.mass, explain: 'כפלת. מחלקים את הכוח במסה.' }] }),
    part<Simple>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות אחרי 3 שניות:', ask: () => 'אם התחילה ממנוחה, מה מהירותה אחרי 3 שניות?', answer: (n) => (n.force / n.mass) * 3,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${v(n.force / n.mass)} · 3` }),
    part<Simple>({ weight: 2, ...FORCE, sym: 'F₂', got: 'הכוח לתאוצה כפולה:', ask: () => 'שאלה הפוכה: איזה כוח ייתן לה תאוצה כפולה?', answer: (n) => 2 * n.force,
      hint: 'אותה מסה.', how: 'תאוצה פי 2 דורשת כוח פי 2.', math: (n) => `F₂ = 2 · ${n.force}` }),
  ],
}

const net = (n: Resisted) => n.force - n.resistance

export const netPull: Sections<Resisted> = {
  intro: (n) => `מסת המזחלת ${n.mass} ק״ג. מושכים אותה בכוח אופקי של ${n.force} ניוטון, והשלג מתנגד בכוח של ${n.resistance} ניוטון.`,
  whole: 2,
  parts: [
    part<Resisted>({ weight: 1, ...FORCE, sym: 'ΣF', got: 'שקול הכוחות:', ask: () => 'מה שקול הכוחות?', answer: net,
      hint: 'כוחות מנוגדים.', how: 'מחסרים.', math: (n) => `ΣF = ${n.force} − ${n.resistance}` }),
    part<Resisted>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה שלה?', answer: (n) => net(n) / n.mass,
      hint: 'רק השקול מאיץ.', how: 'שקול חלקי מסה.', math: (n) => `a = ${net(n)} / ${n.mass}`,
      mistakes: (n) => [{ value: n.force / n.mass, explain: 'שכחת את ההתנגדות.' }] }),
    part<Resisted>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות אחרי 4 שניות:', ask: () => 'היא התחילה ממנוחה. מה מהירותה אחרי 4 שניות?', answer: (n) => (net(n) / n.mass) * 4,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${v(net(n) / n.mass)} · 4` }),
    part<Resisted>({ weight: 2, ...FORCE, sym: 'F₂', got: 'הכוח למהירות קבועה:', ask: () => 'שאלה הפוכה: באיזה כוח צריך למשוך כדי שתמשיך במהירות קבועה?', answer: (n) => n.resistance,
      hint: 'מהירות קבועה, שקול אפס.', how: 'הכוח המושך צריך רק לבטל את ההתנגדות.', math: (n) => `F₂ = ${n.resistance}` }),
  ],
}

const need = (n: Start) => n.speed / n.time

export const startPull: Sections<Start> = {
  intro: (n) => `מזחלת של ${n.mass} ק״ג עומדת. היא צריכה להגיע ל־${n.speed} מטר לשנייה בתוך ${n.time} שניות, וכוח התנגדות של ${n.resistance} ניוטון פועל נגדה.`,
  whole: 1,
  parts: [
    part<Start>({ weight: 1, ...ACCEL, sym: 'a', got: 'התאוצה הדרושה:', ask: () => 'איזו תאוצה דרושה?', answer: need,
      hint: 'שינוי מהירות חלקי זמן.', how: 'שינוי מהירות חלקי זמן.', math: (n) => `a = ${n.speed} / ${n.time}` }),
    part<Start>({ weight: 2, ...METER, sym: 'Δx', got: 'הדרך עד שמגיעים למהירות:', ask: () => 'איזו דרך היא תעבור עד שתגיע למהירות הזאת?', answer: (n) => (n.speed * n.time) / 2,
      hint: 'מהירות ממוצעת כפול זמן.', how: 'חצי המהירות הסופית כפול הזמן.', math: (n) => `Δx = (${n.speed} / 2) · ${n.time}` }),
    part<Start>({ weight: 2, ...FORCE, sym: 'ΣF', got: 'שקול הכוחות הדרוש:', ask: () => 'מה שקול הכוחות הדרוש?', answer: (n) => n.mass * need(n),
      hint: 'החוק השני.', how: 'מסה כפול תאוצה.', math: (n) => `ΣF = ${n.mass} · ${v(need(n))}` }),
    part<Start>({ weight: 3, ...FORCE, sym: 'F', got: 'הכוח המושך:', ask: () => 'באיזה כוח אופקי צריך למשוך?', answer: (n) => n.mass * need(n) + n.resistance,
      hint: 'צריך גם להתגבר על ההתנגדות.', how: 'שקול ועוד התנגדות.', math: (n) => `F = ${v(n.mass * need(n))} + ${n.resistance}`,
      mistakes: (n) => [{ value: n.mass * need(n), explain: 'זה השקול. הכוח המושך גדול ממנו.' }] }),
    part<Start>({ weight: 3, ...FORCE, sym: 'F₂', got: 'הכוח כשיש זמן כפול:', ask: (n) => `שאלה מהצד: אם מותר להגיע לאותה מהירות ב־${2 * n.time} שניות, באיזה כוח צריך למשוך?`, answer: (n) => (n.mass * need(n)) / 2 + n.resistance,
      hint: 'התאוצה קטנה. ההתנגדות לא.', how: 'חצי השקול ועוד אותה התנגדות.', math: (n) => `F₂ = ${v((n.mass * need(n)) / 2)} + ${n.resistance}`,
      mistakes: (n) => [{ value: (n.mass * need(n) + n.resistance) / 2, explain: 'ההתנגדות לא מתחלקת בשתיים.' }] }),
  ],
}

// משקל ונורמל

type Mass = { mass: number }
type Ride = { mass: number; a: number }

export const sack: Sections<Mass> = {
  intro: (n) => `שק תפוחי אדמה של ${n.mass} ק״ג מונח על הרצפה. ${gravity()}`,
  whole: 2,
  parts: [
    part<Mass>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה המשקל של השק?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.mass} · ${G}`,
      mistakes: (n) => [{ value: n.mass, explain: 'זו המסה, בקילוגרם.' }] }),
    part<Mass>({ weight: 1, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'באיזה כוח הרצפה דוחפת אותו?', answer: (n) => weight(n.mass),
      hint: 'השק לא זז.', how: 'אין תאוצה, ולכן הנורמל שווה למשקל.', math: (n) => `N = ${v(weight(n.mass))}` }),
    part<Mass>({ weight: 2, ...MASS, sym: 'm₂', got: 'מסת שק שמשקלו כפול:', ask: (n) => `שאלה הפוכה: שק אחר שוקל ${v(2 * weight(n.mass))} ניוטון. מה המסה שלו?`, answer: (n) => 2 * n.mass,
      hint: 'ממשקל למסה מחלקים ב־g.', how: 'משקל חלקי g.', math: (n) => `m₂ = ${v(2 * weight(n.mass))} / ${G}` }),
  ],
}

export const up: Sections<Ride> = {
  intro: (n) => `ארגז של ${n.mass} ק״ג עומד במעלית, והיא מתחילה לעלות בתאוצה של ${n.a} מטר לשנייה בריבוע. ${gravity()}`,
  whole: 3,
  parts: [
    part<Ride>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה משקל הארגז?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.mass} · ${G}` }),
    part<Ride>({ weight: 2, ...FORCE, sym: 'ΣF', got: 'הכוח שמאיץ:', ask: () => 'מה שקול הכוחות על הארגז?', answer: (n) => n.mass * n.a,
      hint: 'החוק השני.', how: 'מסה כפול תאוצה.', math: (n) => `ΣF = ${n.mass} · ${n.a}` }),
    part<Ride>({ weight: 3, ...FORCE, sym: 'N', got: 'הנורמל בעלייה:', ask: () => 'באיזה כוח הרצפה דוחפת את הארגז?', answer: (n) => normalInElevator(n.mass, n.a),
      hint: 'גם להחזיק וגם להאיץ.', how: 'משקל ועוד הכוח שמאיץ.', math: (n) => `N = ${v(weight(n.mass))} + ${n.mass * n.a}`,
      mistakes: (n) => [{ value: normalInElevator(n.mass, -n.a), explain: 'זה מתאים למעלית שמאיצה כלפי מטה.' }] }),
    part<Ride>({ weight: 3, ...FORCE, sym: 'N₂', got: 'הנורמל כשמאיצים מטה:', ask: () => 'שאלה מהצד: ואם המעלית מאיצה כלפי מטה באותה תאוצה, מה הנורמל?', answer: (n) => normalInElevator(n.mass, -n.a),
      hint: 'עכשיו השקול כלפי מטה.', how: 'משקל פחות הכוח שמאיץ.', math: (n) => `N₂ = ${v(weight(n.mass))} − ${n.mass * n.a}` }),
  ],
}

const reading = (n: Ride) => normalInElevator(n.mass, n.a)
const extra = (n: Ride) => n.mass * n.a

export const scale: Sections<Ride> = {
  intro: (n) => `אדם של ${n.mass} ק״ג עומד על מאזניים במעלית. כשהיא מתחילה לעלות, המאזניים מראים ${v(reading(n))} ניוטון. ${gravity()}`,
  parts: [
    part<Ride>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה המשקל של האדם?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.mass} · ${G}` }),
    part<Ride>({ weight: 2, ...FORCE, sym: 'ΣF', got: 'הכוח שמאיץ:', ask: () => 'מה שקול הכוחות על האדם?', answer: extra,
      hint: 'מה שהמאזניים מראים פחות המשקל.', how: 'נורמל פחות משקל.', math: (n) => `ΣF = ${v(reading(n))} − ${v(weight(n.mass))}` }),
    part<Ride>({ weight: 3, ...ACCEL, sym: 'a', got: 'תאוצת המעלית:', ask: () => 'מה תאוצת המעלית?', answer: (n) => n.a,
      hint: 'החוק השני.', how: 'שקול חלקי מסה.', math: (n) => `a = ${v(extra(n))} / ${n.mass}`,
      mistakes: (n) => [{ value: reading(n) / n.mass, explain: 'קודם מחסרים את המשקל.' }] }),
    part<Ride>({ weight: 2, ...FORCE, sym: 'N₁', got: 'הקריאה במהירות קבועה:', ask: () => 'המעלית ממשיכה לעלות במהירות קבועה. מה מראים המאזניים?', answer: (n) => weight(n.mass),
      hint: 'מהירות קבועה, אין תאוצה.', how: 'הנורמל חוזר להיות שווה למשקל.', math: (n) => `N₁ = ${v(weight(n.mass))}` }),
    part<Ride>({ weight: 3, ...FORCE, sym: 'N₂', got: 'הקריאה כשמאיצים מטה:', ask: () => 'שאלה מהצד: מה יראו המאזניים כשהמעלית מאיצה כלפי מטה באותה תאוצה?', answer: (n) => normalInElevator(n.mass, -n.a),
      hint: 'אותו הפרש, לכיוון ההפוך.', how: 'משקל פחות הכוח שמאיץ.', math: (n) => `N₂ = ${v(weight(n.mass))} − ${v(extra(n))}` }),
  ],
}

// החוק השלישי

type Crash = { truck: number; car: number; force: number }
type Skaters = { m1: number; m2: number; force: number }
type Ratio = { m1: number; a1: number; m2: number }

export const crash: Sections<Crash> = {
  intro: (n) => `משאית של ${n.truck} ק״ג נוגעת מאחור במכונית של ${n.car} ק״ג, ומפעילה עליה כוח של ${n.force} ניוטון. ${gravity()}`,
  whole: 1,
  parts: [
    part<Crash>({ weight: 2, ...FORCE, sym: 'F', got: 'הכוח על המשאית:', ask: () => 'מה גודל הכוח שהמכונית מפעילה על המשאית?', answer: (n) => n.force,
      hint: 'החוק השלישי. האם המסה משנה?', how: 'זוג כוחות שווה בגודלו.', math: (n) => `F = ${n.force}`,
      mistakes: (n) => [{ value: (n.force * n.car) / n.truck, explain: 'המסה לא משנה את הכוח.' }] }),
    part<Crash>({ weight: 2, ...FORCE, sym: 'F₂', got: 'הכוח כשלוחצים פי 2:', ask: () => 'המשאית לוחצת פי 2 חזק יותר. מה הכוח על המשאית עכשיו?', answer: (n) => 2 * n.force,
      hint: 'הזוג תמיד שווה.', how: 'שני הכוחות בזוג גדלים יחד.', math: (n) => `F₂ = 2 · ${n.force}` }),
    part<Crash>({ weight: 1, ...FORCE, sym: 'W', got: 'משקל המכונית:', ask: () => 'שאלה מהצד: מה משקל המכונית? (זה כוח אחר, שלא קשור למשאית)', answer: (n) => weight(n.car),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.car} · ${G}` }),
  ],
}

export const skaters: Sections<Skaters> = {
  intro: (n) => `שני מחליקים עומדים על קרח חלק. הראשון, ${n.m1} ק״ג, דוחף את השני, ${n.m2} ק״ג, בכוח של ${n.force} ניוטון.`,
  parts: [
    part<Skaters>({ weight: 1, ...FORCE, sym: 'F₁', got: 'הכוח על הראשון:', ask: () => 'איזה כוח פועל על המחליק הראשון?', answer: (n) => n.force,
      hint: 'החוק השלישי.', how: 'אותו כוח, בכיוון ההפוך.', math: (n) => `F₁ = ${n.force}` }),
    part<Skaters>({ weight: 2, ...ACCEL, sym: 'a₂', got: 'התאוצה של השני:', ask: () => 'מה התאוצה של המחליק השני?', answer: (n) => n.force / n.m2,
      hint: 'רק המסה שלו.', how: 'כוח חלקי המסה שלו.', math: (n) => `a₂ = ${n.force} / ${n.m2}`,
      mistakes: (n) => [{ value: n.force / (n.m1 + n.m2), explain: 'הם לא זזים יחד.' }] }),
    part<Skaters>({ weight: 2, ...SPEED, sym: 'v₂', got: 'המהירות של השני אחרי הדחיפה:', ask: () => 'הדחיפה נמשכת 2 שניות. באיזו מהירות השני מחליק בסופה?', answer: (n) => (n.force / n.m2) * 2,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v₂ = ${v(n.force / n.m2)} · 2` }),
    part<Skaters>({ weight: 3, ...FORCE, sym: 'F₃', got: 'הכוח לתאוצה כפולה:', ask: () => 'שאלה הפוכה: באיזה כוח צריך לדחוף כדי שהתאוצה של השני תהיה כפולה?', answer: (n) => 2 * n.force,
      hint: 'אותה מסה.', how: 'תאוצה פי 2 דורשת כוח פי 2.', math: (n) => `F₃ = 2 · ${n.force}` }),
  ],
}

const second = (n: Ratio) => (n.m1 * n.a1) / n.m2

export const boats: Sections<Ratio> = {
  intro: (n) => `שתי סירות נהדפות זו מזו. הראשונה, עם הנוסע ${n.m1} ק״ג, מקבלת תאוצה של ${n.a1} מטר לשנייה בריבוע. מסת השנייה עם הנוסע ${n.m2} ק״ג, ומתעלמים מהמים.`,
  parts: [
    part<Ratio>({ weight: 2, ...FORCE, sym: 'F', got: 'הכוח על כל סירה:', ask: () => 'איזה כוח פועל על הסירה הראשונה?', answer: (n) => n.m1 * n.a1,
      hint: 'החוק השני.', how: 'מסה כפול תאוצה.', math: (n) => `F = ${n.m1} · ${n.a1}` }),
    part<Ratio>({ weight: 3, ...ACCEL, sym: 'a₂', got: 'התאוצה של השנייה:', ask: () => 'מה גודל התאוצה של השנייה?', answer: second,
      hint: 'אותו כוח, מסה אחרת.', how: 'כוח חלקי המסה השנייה.', math: (n) => `a₂ = ${n.m1 * n.a1} / ${n.m2}`,
      mistakes: (n) => [{ value: n.a1, explain: 'הכוחות שווים, אבל המסות שונות.' }] }),
    part<Ratio>({ weight: 1, ...SPEED, sym: 'v₁', got: 'המהירות של הראשונה:', ask: () => 'הדחיפה נמשכת 2 שניות. מה מהירות הראשונה בסופה?', answer: (n) => 2 * n.a1,
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v₁ = ${n.a1} · 2` }),
    part<Ratio>({ weight: 2, ...SPEED, sym: 'v₂', got: 'המהירות של השנייה:', ask: () => 'ומה מהירות השנייה?', answer: (n) => 2 * second(n),
      hint: 'אותו זמן, תאוצה אחרת.', how: 'תאוצה כפול זמן.', math: (n) => `v₂ = ${v(second(n))} · 2` }),
    part<Ratio>({ weight: 3, ...MASS, sym: 'm', got: 'מסה לתאוצות שוות:', ask: () => 'שאלה הפוכה: איזו מסה הייתה צריכה להיות לשנייה כדי ששתיהן יאיצו באותו קצב?', answer: (n) => n.m1,
      hint: 'אותו כוח, אותה תאוצה.', how: 'אותו כוח ואותה תאוצה מחייבים אותה מסה.', math: (n) => `m = ${n.m1 * n.a1} / ${n.a1}` }),
  ],
}

// חיכוך

type Drag = { mass: number; mu: number }
type Pull = Drag & { a: number }
type Slide = { v: number; mu: number }

export const cupboard: Sections<Drag> = {
  intro: (n) => `מזיזים ארון של ${n.mass} ק״ג על רצפה ישרה. מקדם החיכוך הוא ${n.mu}. ${gravity()}`,
  parts: [
    part<Drag>({ weight: 1, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל שמפעילה הרצפה?', answer: (n) => weight(n.mass),
      hint: 'רצפה ישרה, בלי כוחות אנכיים נוספים.', how: 'הנורמל שווה למשקל.', math: (n) => `N = ${n.mass} · ${G}` }),
    part<Drag>({ weight: 2, ...FORCE, sym: 'f', got: 'כוח החיכוך:', ask: () => 'מה כוח החיכוך כשהארון מחליק?', answer: (n) => frictionForce(n.mu, n.mass),
      hint: 'מקדם כפול נורמל.', how: 'כופלים את הנורמל במקדם.', math: (n) => `f = ${n.mu} · ${v(weight(n.mass))}`,
      mistakes: (n) => [{ value: n.mu * n.mass, explain: 'כפלת במסה ולא בנורמל.' }] }),
    part<Drag>({ weight: 2, ...FORCE, sym: 'F', got: 'הכוח לתאוצה של 1:', ask: () => 'שאלה הפוכה: באיזה כוח אופקי צריך לדחוף כדי שיאיץ במטר לשנייה בריבוע?', answer: (n) => frictionForce(n.mu, n.mass) + n.mass,
      hint: 'להתגבר על החיכוך ועוד להאיץ.', how: 'חיכוך ועוד מסה כפול תאוצה.', math: (n) => `F = ${v(frictionForce(n.mu, n.mass))} + ${n.mass} · 1` }),
  ],
}

const pull = (n: Pull) => n.mass * n.a + frictionForce(n.mu, n.mass)

export const crate: Sections<Pull> = {
  intro: (n) => `גוררים ארגז של ${n.mass} ק״ג בכוח אופקי של ${v(pull(n))} ניוטון. הוא כבר בתנועה, ומקדם החיכוך הוא ${n.mu}. ${gravity()}`,
  parts: [
    part<Pull>({ weight: 1, ...FORCE, sym: 'f', got: 'כוח החיכוך:', ask: () => 'מה כוח החיכוך?', answer: (n) => frictionForce(n.mu, n.mass),
      hint: 'מקדם כפול נורמל.', how: 'מקדם כפול משקל.', math: (n) => `f = ${n.mu} · ${n.mass} · ${G}` }),
    part<Pull>({ weight: 2, ...FORCE, sym: 'ΣF', got: 'שקול הכוחות:', ask: () => 'מה שקול הכוחות?', answer: (n) => n.mass * n.a,
      hint: 'כוח פחות חיכוך.', how: 'מחסרים.', math: (n) => `ΣF = ${v(pull(n))} − ${v(frictionForce(n.mu, n.mass))}` }),
    part<Pull>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה של הארגז?', answer: (n) => n.a,
      hint: 'שקול חלקי מסה.', how: 'שקול חלקי מסה.', math: (n) => `a = ${n.mass * n.a} / ${n.mass}`,
      mistakes: (n) => [{ value: pull(n) / n.mass, explain: 'שכחת את החיכוך.' }] }),
    part<Pull>({ weight: 3, ...FORCE, sym: 'F', got: 'הכוח למהירות קבועה:', ask: () => 'שאלה הפוכה: באיזה כוח צריך לגרור כדי שהמהירות תישאר קבועה?', answer: (n) => frictionForce(n.mu, n.mass),
      hint: 'שקול אפס.', how: 'הכוח שווה לחיכוך.', math: (n) => `F = ${v(frictionForce(n.mu, n.mass))}` }),
  ],
}

const brake = (n: Slide) => n.mu * G
const skidTime = (n: Slide) => n.v / brake(n)
const skidLength = (n: Slide) => brakingDistance(n.v, brake(n))

export const skid: Sections<Slide> = {
  intro: (n) => `מכונית נוסעת במהירות ${n.v} מטר לשנייה. הגלגלים ננעלים והיא מחליקה עד עצירה. מקדם החיכוך עם הכביש הוא ${n.mu}. ${gravity()}`,
  whole: 4,
  parts: [
    part<Slide>({ weight: 2, ...ACCEL, sym: 'a', got: 'קצב ההאטה:', ask: () => 'בכמה יורדת המהירות בכל שנייה?', answer: brake,
      hint: 'רק החיכוך עוצר. המסה מצטמצמת.', how: 'מקדם החיכוך כפול g.', math: (n) => `a = ${n.mu} · ${G}` }),
    part<Slide>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן עד עצירה:', ask: () => 'כמה זמן נמשכת ההחלקה?', answer: skidTime,
      hint: 'מהירות חלקי קצב ההאטה.', how: 'מבודדים את הזמן.', math: (n) => `t = ${n.v} / ${v(brake(n))}` }),
    part<Slide>({ weight: 1, ...SPEED, sym: 'u', got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת בהחלקה?', answer: (n) => n.v / 2,
      hint: 'ירידה אחידה עד אפס.', how: 'ממוצע של ההתחלה והאפס.', math: (n) => `u = (${n.v} + 0) / 2` }),
    part<Slide>({ weight: 3, ...METER, sym: 'Δx', got: 'מרחק ההחלקה:', ask: () => 'מה מרחק ההחלקה?', answer: skidLength,
      hint: 'מהירות ממוצעת כפול זמן.', how: 'נוסחת מרחק הבלימה.', math: (n) => `Δx = ${n.v}² / (2 · ${v(brake(n))})`,
      mistakes: (n) => [{ value: n.v ** 2 / brake(n), explain: 'שכחת את ה־2 שבמכנה.' }] }),
    part<Slide>({ weight: 3, ...METER, sym: 'Δx₂', got: 'המרחק במהירות כפולה:', ask: (n) => `שאלה מהצד: מה מרחק ההחלקה במהירות ${2 * n.v} מטר לשנייה?`, answer: (n) => 4 * skidLength(n),
      hint: 'המהירות בנוסחה בריבוע.', how: 'מהירות פי 2, מרחק פי 4.', math: (n) => `Δx₂ = ${2 * n.v}² / (2 · ${v(brake(n))})`,
      mistakes: (n) => [{ value: 2 * skidLength(n), explain: 'המרחק גדל בריבוע המהירות.' }] }),
  ],
}

// מדרון

type Slope = { mass: number; angle: number; sin: number; cos: number }
type Rough = Slope & { mu: number }

const slide = (n: Slope) => slopeAcceleration({ sin: n.sin, cos: n.cos })
const along = (n: Slope) => weight(n.mass) * n.sin

export const sled: Sections<Slope> = {
  intro: (n) => `ילדה עם מזחלת, ${n.mass} ק״ג יחד, מחליקה ממנוחה במדרון שלג חלק בזווית ${n.angle} מעלות. (g = ${G}, sin ${n.angle}° = ${n.sin})`,
  parts: [
    part<Slope>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה במדרון:', ask: () => 'מה התאוצה שלה?', answer: slide,
      hint: 'אין חיכוך, והמסה מצטמצמת.', how: 'g כפול סינוס הזווית.', math: (n) => `a = ${G} · ${n.sin}`,
      mistakes: () => [{ value: G, explain: 'זו נפילה חופשית. כאן זה מדרון.' }] }),
    part<Slope>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות אחרי 2 שניות:', ask: () => 'מה מהירותה אחרי 2 שניות?', answer: (n) => 2 * slide(n),
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${v(slide(n))} · 2` }),
    part<Slope>({ weight: 2, ...ACCEL, sym: 'a₂', got: 'תאוצה של רוכב כבד פי 2:', ask: () => 'שאלה מהצד: מה תאוצתו של רוכב שמסתו כפולה?', answer: slide,
      hint: 'האם המסה מופיעה בתשובה הראשונה?', how: 'התאוצה לא תלויה במסה.', math: (n) => `a₂ = ${G} · ${n.sin}` }),
  ],
}

export const fridge: Sections<Slope> = {
  intro: (n) => `מקרר של ${n.mass} ק״ג עומד על רמפה חלקה בזווית ${n.angle} מעלות, ומחזיקים אותו. (g = ${G}, sin ${n.angle}° = ${n.sin}, cos ${n.angle}° = ${n.cos})`,
  parts: [
    part<Slope>({ weight: 1, ...FORCE, sym: 'W', got: 'המשקל:', ask: () => 'מה משקל המקרר?', answer: (n) => weight(n.mass),
      hint: 'מסה כפול g.', how: 'כופלים.', math: (n) => `W = ${n.mass} · ${G}` }),
    part<Slope>({ weight: 3, ...FORCE, sym: 'F', got: 'הכוח להחזיק אותו:', ask: () => 'באיזה כוח לאורך הרמפה צריך להחזיק אותו?', answer: along,
      hint: 'החלק של המשקל שמושך במורד.', how: 'משקל כפול סינוס.', math: (n) => `F = ${v(weight(n.mass))} · ${n.sin}`,
      mistakes: (n) => [{ value: weight(n.mass), explain: 'הרמפה מחזיקה חלק מהמשקל.' }] }),
    part<Slope>({ weight: 2, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל שמפעילה הרמפה?', answer: (n) => weight(n.mass) * n.cos,
      hint: 'החלק שניצב לרמפה.', how: 'משקל כפול קוסינוס.', math: (n) => `N = ${v(weight(n.mass))} · ${n.cos}` }),
    part<Slope>({ weight: 2, ...FORCE, sym: 'F₂', got: 'הכוח למקרר כבד פי 2:', ask: () => 'שאלה מהצד: איזה כוח יחזיק מקרר כבד פי 2?', answer: (n) => 2 * along(n),
      hint: 'הכוח יחסי למסה.', how: 'פי 2 מסה, פי 2 כוח.', math: (n) => `F₂ = 2 · ${v(along(n))}` }),
  ],
}

const normal = (n: Rough) => weight(n.mass) * n.cos
const rubbing = (n: Rough) => n.mu * normal(n)
const runaway = (n: Rough) => slopeAcceleration({ sin: n.sin, cos: n.cos, coefficient: n.mu })

export const rough: Sections<Rough> = {
  intro: (n) => `ארגז של ${n.mass} ק״ג מחליק ממנוחה במורד רמפה בזווית ${n.angle} מעלות. מקדם החיכוך ${n.mu}. (g = ${G}, sin ${n.angle}° = ${n.sin}, cos ${n.angle}° = ${n.cos})`,
  parts: [
    part<Rough>({ weight: 1, ...FORCE, sym: 'F', got: 'הכוח במורד:', ask: () => 'איזה חלק מהמשקל מושך את הארגז במורד?', answer: along,
      hint: 'משקל כפול סינוס.', how: 'משקל כפול סינוס.', math: (n) => `F = ${n.mass} · ${G} · ${n.sin}` }),
    part<Rough>({ weight: 2, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל?', answer: normal,
      hint: 'משקל כפול קוסינוס.', how: 'משקל כפול קוסינוס.', math: (n) => `N = ${n.mass} · ${G} · ${n.cos}`,
      mistakes: (n) => [{ value: weight(n.mass), explain: 'במדרון הנורמל קטן מהמשקל.' }] }),
    part<Rough>({ weight: 2, ...FORCE, sym: 'f', got: 'כוח החיכוך:', ask: () => 'מה כוח החיכוך?', answer: rubbing,
      hint: 'מקדם כפול נורמל.', how: 'מקדם כפול נורמל.', math: (n) => `f = ${n.mu} · ${v(normal(n))}` }),
    part<Rough>({ weight: 3, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה תאוצת הארגז?', answer: runaway,
      hint: 'במורד פחות חיכוך, חלקי מסה.', how: 'שקול חלקי מסה.', math: (n) => `a = (${v(along(n))} − ${v(rubbing(n))}) / ${n.mass}` }),
    part<Rough>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות אחרי 2 שניות:', ask: () => 'מה מהירותו אחרי 2 שניות?', answer: (n) => 2 * runaway(n),
      hint: 'תאוצה כפול זמן.', how: 'תאוצה כפול זמן.', math: (n) => `v = ${v(runaway(n))} · 2` }),
  ],
}

// גופים קשורים

type Pair = { front: number; back: number; a: number }

const whole = (n: Pair) => (n.front + n.back) * n.a
const solve = (n: Pair) => connected({ pull: whole(n), front: n.front, back: n.back })

export const carts: Sections<Pair> = {
  intro: (n) => `מושכים שתי עגלות קשורות. הקדמית ${n.front} ק״ג, האחורית ${n.back} ק״ג, והכוח המושך ${whole(n)} ניוטון. אין חיכוך.`,
  parts: [
    part<Pair>({ weight: 1, ...MASS, sym: 'M', got: 'המסה של שתיהן:', ask: () => 'איזו מסה הכוח המושך צריך להאיץ?', answer: (n) => n.front + n.back,
      hint: 'הן זזות יחד.', how: 'מחברים מסות.', math: (n) => `M = ${n.front} + ${n.back}` }),
    part<Pair>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה המשותפת:', ask: () => 'מה התאוצה של העגלות?', answer: (n) => n.a,
      hint: 'החוק השני על שתיהן יחד.', how: 'כוח חלקי המסה הכוללת.', math: (n) => `a = ${whole(n)} / ${n.front + n.back}`,
      mistakes: (n) => [{ value: whole(n) / n.front, explain: 'הכוח מאיץ גם את האחורית.' }] }),
    part<Pair>({ weight: 2, ...FORCE, sym: 'T', got: 'המתיחות בחבל:', ask: () => 'שאלה מהצד: באיזה כוח החבל מושך את האחורית?', answer: (n) => solve(n).tension,
      hint: 'את האחורית מושך רק החבל.', how: 'מסת האחורית כפול התאוצה.', math: (n) => `T = ${n.back} · ${n.a}` }),
  ],
}

export const train: Sections<Pair> = {
  intro: (n) => `מושכים את הקרון הקדמי, ${n.front} ק״ג, בכוח של ${whole(n)} ניוטון. אליו קשור בחבל הקרון האחורי, ${n.back} ק״ג. אין חיכוך.`,
  parts: [
    part<Pair>({ weight: 1, ...ACCEL, sym: 'a', got: 'התאוצה המשותפת:', ask: () => 'מה התאוצה של הקרונות?', answer: (n) => n.a,
      hint: 'שניהם יחד.', how: 'כוח חלקי המסה הכוללת.', math: (n) => `a = ${whole(n)} / ${n.front + n.back}` }),
    part<Pair>({ weight: 3, ...FORCE, sym: 'T', got: 'המתיחות בחבל:', ask: () => 'מה המתיחות בחבל שבין הקרונות?', answer: (n) => solve(n).tension,
      hint: 'רק החבל מושך את האחורי.', how: 'מסת האחורי כפול התאוצה.', math: (n) => `T = ${n.back} · ${n.a}`,
      mistakes: (n) => [{ value: whole(n), explain: 'זה הכוח על הקדמי, לא בחבל.' }] }),
    part<Pair>({ weight: 2, ...FORCE, sym: 'ΣF', got: 'השקול על הקדמי:', ask: () => 'מה שקול הכוחות על הקרון הקדמי לבדו?', answer: (n) => n.front * n.a,
      hint: 'החוק השני על הקדמי.', how: 'הכוח המושך פחות המתיחות.', math: (n) => `ΣF = ${whole(n)} − ${n.back * n.a}` }),
    part<Pair>({ weight: 3, ...FORCE, sym: 'F₂', got: 'כוח למתיחות כפולה:', ask: (n) => `שאלה הפוכה: באיזה כוח צריך למשוך כדי שהמתיחות תהיה ${2 * n.back * n.a} ניוטון?`, answer: (n) => 2 * whole(n),
      hint: 'קודם התאוצה מתוך הקרון האחורי.', how: 'תאוצה פי 2, ולכן כוח פי 2.', math: (n) => `F₂ = (${n.front} + ${n.back}) · ${2 * n.a}` }),
  ],
}

export const cable: Sections<Pair> = {
  intro: (n) => `משאית גרר מושכת מכונית של ${n.front} ק״ג, ואליה קשור בכבל נגרר של ${n.back} ק״ג. הכבל נקרע מעל ${n.back * n.a} ניוטון. מתעלמים מהחיכוך.`,
  parts: [
    part<Pair>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה הגדולה ביותר:', ask: () => 'מה התאוצה הגדולה ביותר שהכבל יכול לתת לנגרר?', answer: (n) => n.a,
      hint: 'את הנגרר מושך רק הכבל.', how: 'מתיחות חלקי מסת הנגרר.', math: (n) => `a = ${n.back * n.a} / ${n.back}` }),
    part<Pair>({ weight: 1, ...MASS, sym: 'M', got: 'המסה הכוללת:', ask: () => 'איזו מסה צריך להאיץ בסך הכול?', answer: (n) => n.front + n.back,
      hint: 'שניהם יחד.', how: 'מחברים.', math: (n) => `M = ${n.front} + ${n.back}` }),
    part<Pair>({ weight: 3, ...FORCE, sym: 'F', got: 'הכוח הגדול ביותר:', ask: () => 'מה הכוח הגדול ביותר שבו מותר למשוך את המכונית?', answer: whole,
      hint: 'החוק השני על שניהם.', how: 'מסה כוללת כפול תאוצה.', math: (n) => `F = ${n.front + n.back} · ${n.a}`,
      mistakes: (n) => [{ value: n.back * n.a, explain: 'זו המתיחות המותרת, לא הכוח המושך.' }] }),
    part<Pair>({ weight: 2, ...FORCE, sym: 'T', got: 'המתיחות בחצי כוח:', ask: () => 'מושכים בחצי מהכוח הזה. מה המתיחות בכבל?', answer: (n) => (n.back * n.a) / 2,
      hint: 'התאוצה קטנה פי 2.', how: 'חצי כוח, חצי מתיחות.', math: (n) => `T = ${n.back * n.a} / 2` }),
    part<Pair>({ weight: 3, ...FORCE, sym: 'F₂', got: 'הכוח עם כבל חזק פי 2:', ask: () => 'שאלה הפוכה: מחליפים לכבל חזק פי 2. מה הכוח הגדול ביותר עכשיו?', answer: (n) => 2 * whole(n),
      hint: 'התאוצה המותרת גדלה.', how: 'תאוצה פי 2, כוח פי 2.', math: (n) => `F₂ = ${n.front + n.back} · ${2 * n.a}` }),
  ],
}
