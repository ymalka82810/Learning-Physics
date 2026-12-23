import { G } from '../../src/physics/dynamics'
import { fallDistance, fallSpeed, fallTime, heightAfter, landingSpeed, throwHeight, throwRange } from '../../src/physics/flight'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'
import { part } from '../section'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

type Drop = { t: number }
type Height = { h: number }
type Up = { v0: number }
type Later = { v0: number; t: number }
type Throw = { v0: number; h: number }

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
export const air = () => `מתעלמים מהאוויר. (g = ${G})`

export const speed: Sections<Drop> = {
  intro: (n) => `אבן ניתקת ממצוק ונופלת ממנוחה במשך ${seconds(n.t)}. ${air()}`,
  whole: 0,
  parts: [
    part<Drop>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות בסוף:', ask: () => 'מה המהירות שלה בסוף הנפילה?', answer: (n) => G * n.t,
      hint: 'בכל שנייה נוספת מהירות של g.', how: 'כופלים את g בזמן.', math: (n) => `v = ${G} · ${n.t}` }),
    part<Drop>({ weight: 2, ...SPEED, sym: 'u', got: 'המהירות באמצע הזמן:', ask: () => 'ומה הייתה המהירות שלה באמצע זמן הנפילה?', answer: (n) => (G * n.t) / 2,
      hint: 'המהירות גדלה בקצב אחיד.', how: 'חצי מהזמן נותן חצי מהמהירות.', math: (n) => `u = ${G} · ${n.t / 2}` }),
    part<Drop>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן למהירות כפולה:', ask: (n) => `שאלה הפוכה: כמה זמן צריך ליפול כדי להגיע למהירות ${f(2 * G * n.t)} מטר לשנייה?`, answer: (n) => 2 * n.t,
      hint: 'מבודדים את הזמן.', how: 'מהירות חלקי g.', math: (n) => `t = ${f(2 * G * n.t)} / ${G}` }),
  ],
}

export const height: Sections<Drop> = {
  intro: (n) => `כדי למדוד את העומק של באר, מפילים לתוכה אבן ממנוחה. היא פוגעת במים אחרי ${seconds(n.t)}. ${air()}`,
  whole: 0,
  parts: [
    part<Drop>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות בפגיעה במים:', ask: () => 'מה המהירות של האבן כשהיא פוגעת במים?', answer: (n) => G * n.t,
      hint: 'g כפול זמן.', how: 'כופלים את g בזמן.', math: (n) => `v = ${G} · ${n.t}` }),
    part<Drop>({ weight: 2, ...SPEED, sym: 'u', got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת שלה בדרך למטה?', answer: (n) => (G * n.t) / 2,
      hint: 'היא התחילה מאפס.', how: 'ממוצע של ההתחלה והסוף.', math: (n) => `u = (0 + ${f(G * n.t)}) / 2` }),
    part<Drop>({ weight: 2, ...METER, sym: 'h', got: 'עומק הבאר:', ask: () => 'מה העומק עד המים?', answer: (n) => fallDistance(n.t),
      hint: 'מהירות ממוצעת כפול זמן.', how: 'נוסחת הנפילה.', math: (n) => `h = (${G} · ${n.t}²) / 2`,
      mistakes: (n) => [{ value: G * n.t ** 2, explain: 'כמעט. שכחת לחלק ב־2.' }] }),
    part<Drop>({ weight: 3, ...SECOND, sym: 't₂', got: 'זמן הנפילה בבאר עמוקה פי 4:', ask: (n) => `שאלה הפוכה: בבאר אחרת, בעומק ${f(4 * fallDistance(n.t))} מטר, תוך כמה זמן תגיע האבן למים?`, answer: (n) => 2 * n.t,
      hint: 'הזמן בנוסחה בריבוע.', how: 'עומק פי 4 נותן זמן פי 2.', math: (n) => `t₂ = √(2 · ${f(4 * fallDistance(n.t))} / ${G})`,
      mistakes: (n) => [{ value: 4 * n.t, explain: 'העומק גדל פי 4, אבל הזמן רק פי 2.' }] }),
  ],
}

export const impact: Sections<Height> = {
  intro: (n) => `הפטיש נשמט ממנוחה מפיגום בגובה ${n.h} מטר. ${air()}`,
  whole: 1,
  parts: [
    part<Height>({ weight: 2, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן הוא נופל?', answer: (n) => fallTime(n.h),
      hint: 'מבודדים את הזמן בנוסחת הנפילה.', how: 'שורש של פעמיים הגובה חלקי g.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Height>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות בפגיעה:', ask: () => 'באיזו מהירות הוא פוגע בקרקע?', answer: (n) => fallSpeed(n.h),
      hint: 'g כפול הזמן שמצאתם.', how: 'כופלים את g בזמן.', math: (n) => `v = ${G} · ${f(fallTime(n.h))}`,
      mistakes: (n) => [{ value: 2 * G * n.h, explain: 'זו המהירות בריבוע.' }] }),
    part<Height>({ weight: 3, ...METER, sym: 'h₁', got: 'הדרך בחצי הזמן הראשון:', ask: () => 'שאלה מהצד: כמה מטרים נפל בחצי הראשון של הזמן?', answer: (n) => n.h / 4,
      hint: 'זה לא חצי מהגובה.', how: 'חצי מהזמן נותן רבע מהדרך.', math: (n) => `h₁ = ${n.h} / 4`,
      mistakes: (n) => [{ value: n.h / 2, explain: 'בתחילת הנפילה הוא איטי, ולכן עובר פחות מחצי.' }] }),
    part<Height>({ weight: 2, ...METER, sym: 'h₂', got: 'הדרך בחצי הזמן השני:', ask: () => 'וכמה מטרים נפל בחצי השני?', answer: (n) => (3 * n.h) / 4,
      hint: 'כל הגובה פחות החצי הראשון.', how: 'מחסרים.', math: (n) => `h₂ = ${n.h} − ${f(n.h / 4)}` }),
    part<Height>({ weight: 3, ...METER, sym: 'H', got: 'הגובה למהירות כפולה:', ask: (n) => `שאלה הפוכה: מאיזה גובה צריך להפיל אותו כדי שיפגע במהירות ${f(2 * fallSpeed(n.h))} מטר לשנייה?`, answer: (n) => 4 * n.h,
      hint: 'המהירות מופיעה בריבוע.', how: 'מהירות פי 2 דורשת גובה פי 4.', math: (n) => `H = ${f(2 * fallSpeed(n.h))}² / (2 · ${G})`,
      mistakes: (n) => [{ value: 2 * n.h, explain: 'גובה כפול לא נותן מהירות כפולה.' }] }),
  ],
}

export const top: Sections<Up> = {
  intro: (n) => `זורקים כדור ישר למעלה במהירות ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Up>({ weight: 1, ...SECOND, sym: 't', got: 'הזמן עד השיא:', ask: () => 'אחרי כמה זמן הוא מגיע לשיא?', answer: (n) => n.v0 / G,
      hint: 'בשיא המהירות אפס.', how: 'כמה פעמים g נכנס במהירות.', math: (n) => `t = ${n.v0} / ${G}` }),
    part<Up>({ weight: 2, ...SECOND, sym: 'T', got: 'הזמן עד שחוזר ליד:', ask: () => 'כמה זמן עובר עד שהוא חוזר ליד?', answer: (n) => (2 * n.v0) / G,
      hint: 'הירידה היא תמונת ראי של העלייה.', how: 'פעמיים זמן העלייה.', math: (n) => `T = 2 · ${f(n.v0 / G)}` }),
    part<Up>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות לזמן עלייה כפול:', ask: () => 'שאלה הפוכה: באיזו מהירות צריך לזרוק כדי שהעלייה תימשך פי 2 זמן?', answer: (n) => 2 * n.v0,
      hint: 'הזמן והמהירות גדלים יחד.', how: 'זמן פי 2 דורש מהירות פי 2.', math: (n) => `v = 2 · ${n.v0}` }),
  ],
}

export const peak: Sections<Up> = {
  intro: (n) => `זורקים כדור ישר למעלה במהירות ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Up>({ weight: 1, ...SECOND, sym: 't', got: 'הזמן עד השיא:', ask: () => 'אחרי כמה זמן הוא מגיע לשיא?', answer: (n) => n.v0 / G,
      hint: 'בשיא המהירות אפס.', how: 'מהירות חלקי g.', math: (n) => `t = ${n.v0} / ${G}` }),
    part<Up>({ weight: 2, ...METER, sym: 'h', got: 'גובה השיא:', ask: () => 'לאיזה גובה מעל נקודת הזריקה הוא מגיע?', answer: (n) => throwHeight(n.v0),
      hint: 'מהירות בריבוע חלקי פעמיים g.', how: 'נוסחת גובה השיא.', math: (n) => `h = ${n.v0}² / (2 · ${G})`,
      mistakes: (n) => [{ value: n.v0 ** 2 / G, explain: 'שכחת את ה־2 שבמכנה.' }] }),
    part<Up>({ weight: 2, ...METER, sym: 's', got: 'כל הדרך עד שחוזר ליד:', ask: () => 'שאלה מהצד: איזו דרך עבר הכדור עד שחזר ליד?', answer: (n) => 2 * throwHeight(n.v0),
      hint: 'עלה וירד.', how: 'פעמיים גובה השיא.', math: (n) => `s = 2 · ${f(throwHeight(n.v0))}`,
      }),
    part<Up>({ weight: 3, ...METER, sym: 'H', got: 'הגובה במהירות כפולה:', ask: (n) => `שאלה הפוכה: לאיזה גובה יגיע אם זורקים במהירות ${2 * n.v0} מטר לשנייה?`, answer: (n) => 4 * throwHeight(n.v0),
      hint: 'המהירות בנוסחה בריבוע.', how: 'מהירות פי 2 נותנת גובה פי 4.', math: (n) => `H = ${2 * n.v0}² / (2 · ${G})`,
      mistakes: (n) => [{ value: 2 * throwHeight(n.v0), explain: 'הגובה גדל בריבוע המהירות.' }] }),
  ],
}

export const later: Sections<Later> = {
  intro: (n) => `הזיקוק יוצא מהקרקע ישר למעלה במהירות ${n.v0} מטר לשנייה, וכבה מיד. מסתכלים עליו אחרי ${seconds(n.t)}. ${air()}`,
  whole: 0,
  parts: [
    part<Later>({ weight: 1, ...METER, sym: 'y₀', got: 'הגובה בלי כובד:', ask: () => 'לאיזה גובה היה מגיע בזמן הזה אילו לא היה כובד?', answer: (n) => n.v0 * n.t,
      hint: 'מהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `y₀ = ${n.v0} · ${n.t}` }),
    part<Later>({ weight: 2, ...METER, sym: 'd', got: 'כמה הכובד הוריד:', ask: () => 'בכמה מטרים הכובד ״מוריד״ אותו בזמן הזה?', answer: (n) => fallDistance(n.t),
      hint: 'כמו נפילה ממנוחה.', how: 'נוסחת הנפילה.', math: (n) => `d = (${G} · ${n.t}²) / 2` }),
    part<Later>({ weight: 2, ...METER, sym: 'y', got: 'הגובה שלו:', ask: () => 'באיזה גובה הוא באמת?', answer: (n) => heightAfter(n.v0, n.t),
      hint: 'שני החלקים שמצאתם.', how: 'מחסרים.', math: (n) => `y = ${n.v0 * n.t} − ${f(fallDistance(n.t))}` }),
    part<Later>({ weight: 2, ...METER, sym: 'h', got: 'הגובה הגדול ביותר:', ask: () => 'מה הגובה הגדול ביותר שהזיקוק מגיע אליו?', answer: (n) => throwHeight(n.v0),
      hint: 'בשיא המהירות אפס.', how: 'נוסחת גובה השיא.', math: (n) => `h = ${n.v0}² / (2 · ${G})` }),
    part<Later>({ weight: 3, ...SECOND, sym: 'T', got: 'הזמן עד שנוחת:', ask: () => 'שאלה מהצד: כמה זמן אחרי הירי הוא חוזר לקרקע?', answer: (n) => (2 * n.v0) / G,
      hint: 'עלייה וירידה נמשכות אותו זמן.', how: 'פעמיים זמן העלייה.', math: (n) => `T = 2 · ${n.v0} / ${G}`,
      mistakes: (n) => [{ value: n.v0 / G, explain: 'זה רק זמן העלייה.' }] }),
  ],
}

const down = (n: Throw) => fallTime(n.h)

export const rolled: Sections<Throw> = {
  intro: (n) => `כדור מתגלגל מקצה גג שטוח בגובה ${n.h} מטר, במהירות אופקית של ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן באוויר:', ask: () => 'כמה זמן הוא באוויר?', answer: down,
      hint: 'רק הגובה קובע.', how: 'כמו נפילה חופשית.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Throw>({ weight: 2, ...METER, sym: 'x', got: 'המרחק מהבית:', ask: () => 'באיזה מרחק אופקי מהבית הוא נוחת?', answer: (n) => throwRange(n.v0, n.h),
      hint: 'קדימה המהירות קבועה.', how: 'מהירות אופקית כפול הזמן.', math: (n) => `x = ${n.v0} · ${f(down(n))}` }),
    part<Throw>({ weight: 2, ...SECOND, sym: 't₂', got: 'זמן הנפילה של כדור שנשמט:', ask: () => 'שאלה מהצד: כדור שני נשמט מאותו גובה בלי מהירות. כמה זמן הוא באוויר?', answer: down,
      hint: 'האם התנועה קדימה משנה את הנפילה?', how: 'אותו גובה, אותה נפילה, אותו זמן.', math: (n) => `t₂ = √(2 · ${n.h} / ${G})` }),
  ],
}

export const range: Sections<Throw> = {
  intro: (n) => `זורקים את החבילה אופקית מגובה ${n.h} מטר, במהירות ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן באוויר:', ask: () => 'כמה זמן החבילה באוויר?', answer: down,
      hint: 'רק הגובה קובע.', how: 'כמו נפילה חופשית.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Throw>({ weight: 2, ...METER, sym: 'x', got: 'איפה הצוות צריך לעמוד:', ask: () => 'באיזה מרחק מרגלי המצוק הצוות צריך לעמוד?', answer: (n) => throwRange(n.v0, n.h),
      hint: 'מהירות קבועה קדימה.', how: 'מהירות כפול זמן.', math: (n) => `x = ${n.v0} · ${f(down(n))}` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v_y', got: 'המהירות כלפי מטה בנחיתה:', ask: () => 'מה המהירות כלפי מטה של החבילה כשהיא מגיעה לידיים?', answer: (n) => G * down(n),
      hint: 'כמו בנפילה חופשית.', how: 'g כפול הזמן.', math: (n) => `v_y = ${G} · ${f(down(n))}` }),
    part<Throw>({ weight: 3, ...SPEED, sym: 'u', got: 'המהירות למרחק כפול:', ask: (n) => `שאלה הפוכה: הצוות זז למרחק ${f(2 * throwRange(n.v0, n.h))} מטר. באיזו מהירות צריך לזרוק עכשיו?`, answer: (n) => 2 * n.v0,
      hint: 'הזמן באוויר לא השתנה.', how: 'מרחק חלקי זמן.', math: (n) => `u = ${f(2 * throwRange(n.v0, n.h))} / ${f(down(n))}` }),
  ],
}

const target = (n: Throw) => throwRange(n.v0, n.h)

export const aim: Sections<Throw> = {
  intro: (n) => `מגג בגובה ${n.h} מטר זורקים תיק אופקית, והוא צריך לנחות על מזרן במרחק ${f(target(n))} מטר מהבניין. ${air()}`,
  whole: 1,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן באוויר:', ask: () => 'כמה זמן יש לתיק עד שהוא פוגע בקרקע?', answer: down,
      hint: 'לפי הגובה.', how: 'נפילה חופשית.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v₀', got: 'מהירות הזריקה:', ask: () => 'באיזו מהירות צריך לזרוק?', answer: (n) => n.v0,
      hint: 'בזמן הזה צריך לעבור את כל המרחק.', how: 'מרחק חלקי זמן.', math: (n) => `v₀ = ${f(target(n))} / ${f(down(n))}` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v_y', got: 'המהירות כלפי מטה בפגיעה:', ask: () => 'מה המהירות כלפי מטה של התיק בפגיעה?', answer: (n) => fallSpeed(n.h),
      hint: 'g כפול הזמן.', how: 'g כפול הזמן.', math: (n) => `v_y = ${G} · ${f(down(n))}` }),
    part<Throw>({ weight: 3, ...SECOND, sym: 't₂', got: 'הזמן מגג גבוה פי 4:', ask: (n) => `שאלה מהצד: מגג בגובה ${f(4 * n.h)} מטר, כמה זמן יהיה התיק באוויר?`, answer: (n) => 2 * down(n),
      hint: 'הזמן גדל לפי שורש הגובה.', how: 'גובה פי 4 נותן זמן פי 2.', math: (n) => `t₂ = √(2 · ${f(4 * n.h)} / ${G})` }),
    part<Throw>({ weight: 3, ...SPEED, sym: 'u', got: 'מהירות הזריקה מהגג הגבוה:', ask: () => 'שאלה הפוכה: באיזו מהירות צריך לזרוק מהגג הגבוה כדי לפגוע באותו מזרן?', answer: (n) => n.v0 / 2,
      hint: 'אותו מרחק, פי 2 זמן.', how: 'מרחק חלקי הזמן החדש.', math: (n) => `u = ${f(target(n))} / ${f(2 * down(n))}`,
      mistakes: (n) => [{ value: 2 * n.v0, explain: 'יותר זמן באוויר, ולכן צריך לזרוק לאט יותר.' }] }),
  ],
}

export const drone: Sections<Throw> = {
  intro: (n) => `רחפן טס אופקית במהירות ${n.v0} מטר לשנייה בגובה ${n.h} מטר, ומשחרר חבילה. ${air()}`,
  whole: 1,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן החבילה נופלת?', answer: down,
      hint: 'לפי הגובה בלבד.', how: 'נפילה חופשית.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v_y', got: 'המהירות כלפי מטה:', ask: () => 'מה המהירות כלפי מטה שלה בפגיעה?', answer: (n) => fallSpeed(n.h),
      hint: 'g כפול הזמן.', how: 'g כפול הזמן.', math: (n) => `v_y = ${G} · ${f(down(n))}` }),
    part<Throw>({ weight: 1, ...SPEED, sym: 'v_x', got: 'המהירות קדימה:', ask: () => 'ומה המהירות קדימה שלה באותו רגע?', answer: (n) => n.v0,
      hint: 'האם משהו דוחף או בולם אותה קדימה?', how: 'בלי אוויר, המהירות קדימה לא משתנה.', math: () => `v_x = v₀` }),
    part<Throw>({ weight: 3, ...SPEED, sym: 'v', got: 'גודל המהירות בפגיעה:', ask: () => 'מה גודל המהירות של החבילה בפגיעה?', answer: (n) => landingSpeed(n.v0, n.h),
      hint: 'שתי המהירויות ניצבות זו לזו.', how: 'פיתגורס.', math: (n) => `v = √(${n.v0}² + ${f(fallSpeed(n.h))}²)`,
      mistakes: (n) => [{ value: n.v0 + fallSpeed(n.h), explain: 'הכיוונים שונים, ולכן לא מחברים כמו מספרים.' }] }),
    part<Throw>({ weight: 2, ...METER, sym: 'x', got: 'המרחק האופקי:', ask: () => 'שאלה מהצד: כמה רחוק קדימה מנקודת השחרור היא פוגעת?', answer: (n) => throwRange(n.v0, n.h),
      hint: 'מהירות קדימה כפול זמן.', how: 'מהירות כפול זמן.', math: (n) => `x = ${n.v0} · ${f(down(n))}` }),
    part<Throw>({ weight: 4, ...METER, sym: 'x₂', got: 'המרחק מגובה פי 4:', ask: (n) => `שאלה הפוכה: הרחפן עולה לגובה ${f(4 * n.h)} מטר וטס באותה מהירות. כמה רחוק קדימה תפגע החבילה עכשיו?`, answer: (n) => 2 * throwRange(n.v0, n.h),
      hint: 'קודם הזמן החדש.', how: 'גובה פי 4, זמן פי 2, ולכן מרחק פי 2.', math: (n) => `x₂ = ${n.v0} · ${f(2 * down(n))}`,
      mistakes: (n) => [{ value: 4 * throwRange(n.v0, n.h), explain: 'הזמן גדל רק פי 2.' }] }),
  ],
}
