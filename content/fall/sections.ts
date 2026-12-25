import { drawThing } from '../../src/engine/things'
import { flightScene } from '../../src/engine/scenes'
import { G } from '../../src/physics/dynamics'
import { fallDistance, fallSpeed, fallTime, heightAfter, landingSpeed, throwHeight, throwRange } from '../../src/physics/flight'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'
import { part } from '../section'
import {
  across, flightTime, kickIntro, obliqueRange, obliqueScene, peakHeight, topTime, upward, wallDistance, wallHeight, type Kick, type Wall,
} from './4-oblique-throw'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

type Drop = { t: number }
type Height = { h: number }
type Up = { v0: number }
type Later = { v0: number; t: number }
type Throw = { v0: number; h: number }

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }
export const air = () => `התנגדות האוויר זניחה. (g = ${G})`

export const speed: Sections<Drop> = {
  intro: (n) => `אבן ניתקת ממצוק ונופלת ממנוחה במשך ${seconds(n.t)}. ${air()}`,
  whole: 0,
  parts: [
    part<Drop>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות בסוף:', ask: () => 'מה המהירות שלה בסוף הנפילה?', answer: (n) => G * n.t,
      hint: 'בכל שנייה נוספת מהירות של g.', how: 'כופלים את g בזמן.', math: (n) => `v = ${G} · ${n.t}` }),
    part<Drop>({ weight: 2, ...SPEED, sym: 'u', uses: ['v'], got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת שלה לאורך הנפילה?', answer: (n) => (G * n.t) / 2,
      hint: 'המהירות גדלה בקצב אחיד, והיא התחילה מאפס.', how: 'ממוצע של ההתחלה והסוף.', math: (n) => `u = (0 + ${f(G * n.t)}) / 2` }),
  ],
}

export const height: Sections<Drop> = {
  intro: (n) => `כדי למדוד את העומק של באר, מפילים לתוכה אבן ממנוחה. היא פוגעת במים אחרי ${seconds(n.t)}. ${air()}`,
  whole: 0,
  parts: [
    part<Drop>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות בפגיעה במים:', ask: () => 'מה המהירות של האבן כשהיא פוגעת במים?', answer: (n) => G * n.t,
      hint: 'g כפול זמן.', how: 'כופלים את g בזמן.', math: (n) => `v = ${G} · ${n.t}` }),
    part<Drop>({ weight: 2, ...SPEED, sym: 'u', uses: ['v'], got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת שלה בדרך למטה?', answer: (n) => (G * n.t) / 2,
      hint: 'היא התחילה מאפס.', how: 'ממוצע של ההתחלה והסוף.', math: (n) => `u = (0 + ${f(G * n.t)}) / 2` }),
    part<Drop>({ weight: 2, ...METER, sym: 'h', uses: ['u'], got: 'עומק הבאר:', ask: () => 'מה העומק עד המים?', answer: (n) => fallDistance(n.t),
      hint: 'מהירות ממוצעת כפול זמן.', how: 'מהירות ממוצעת כפול זמן.', math: (n) => `h = ${f((G * n.t) / 2)} · ${n.t}`,
      mistakes: (n) => [{ value: G * n.t ** 2, explain: 'כפלת במהירות שבסוף. האבן התחילה ממנוחה, ולכן כופלים במהירות הממוצעת.' }] }),
  ],
}

export const impact: Sections<Height> = {
  intro: (n) => `הפטיש נשמט ממנוחה מפיגום בגובה ${n.h} מטר. ${air()}`,
  whole: 1,
  parts: [
    part<Height>({ weight: 2, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן הוא נופל?', answer: (n) => fallTime(n.h),
      hint: 'מבודדים את הזמן בנוסחת הנפילה.', how: 'שורש של פעמיים הגובה חלקי g.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Height>({ weight: 3, ...METER, sym: 'h₁', uses: ['t'], got: 'הדרך בחצי הזמן הראשון:', ask: () => 'כמה מטרים הוא נפל בחצי הראשון של הזמן הזה?', answer: (n) => n.h / 4,
      hint: 'זה לא חצי מהגובה.', how: 'חצי מהזמן נותן רבע מהדרך.', math: (n) => `h₁ = ${n.h} / 4`,
      mistakes: (n) => [{ value: n.h / 2, explain: 'בתחילת הנפילה הוא איטי, ולכן עובר פחות מחצי.' }] }),
    part<Height>({ weight: 2, ...METER, sym: 'h₂', uses: ['h₁'], got: 'הדרך בחצי הזמן השני:', ask: () => 'וכמה מטרים הוא נפל בחצי השני של הזמן?', answer: (n) => (3 * n.h) / 4,
      hint: 'כל הגובה פחות החצי הראשון.', how: 'מחסרים.', math: (n) => `h₂ = ${n.h} − ${f(n.h / 4)}` }),
    part<Height>({ weight: 2, ...SPEED, sym: 'v', uses: ['t'], got: 'המהירות בפגיעה:', ask: () => 'באיזו מהירות הוא פוגע בקרקע?', answer: (n) => fallSpeed(n.h),
      hint: 'g כפול הזמן שמצאתם.', how: 'כופלים את g בזמן.', math: (n) => `v = ${G} · ${f(fallTime(n.h))}`,
      mistakes: (n) => [{ value: 2 * G * n.h, explain: 'זו המהירות בריבוע.' }] }),
  ],
}

export const top: Sections<Up> = {
  intro: (n) => `זורקים כדור ישר למעלה במהירות ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Up>({ weight: 1, ...SECOND, sym: 't', got: 'הזמן עד השיא:', ask: () => 'אחרי כמה זמן הוא מגיע לשיא?', answer: (n) => n.v0 / G,
      hint: 'בשיא המהירות אפס.', how: 'כמה פעמים g נכנס במהירות.', math: (n) => `t = ${n.v0} / ${G}` }),
    part<Up>({ weight: 2, ...SECOND, sym: 'T', uses: ['t'], got: 'הזמן עד שחוזר ליד:', ask: () => 'כמה זמן עובר עד שהוא חוזר ליד?', answer: (n) => (2 * n.v0) / G,
      hint: 'הירידה היא תמונת ראי של העלייה.', how: 'פעמיים זמן העלייה.', math: (n) => `T = 2 · ${f(n.v0 / G)}` }),
  ],
}

export const peak: Sections<Up> = {
  intro: (n) => `זורקים כדור ישר למעלה במהירות ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Up>({ weight: 1, ...SECOND, sym: 't', got: 'הזמן עד השיא:', ask: () => 'אחרי כמה זמן הוא מגיע לשיא?', answer: (n) => n.v0 / G,
      hint: 'בשיא המהירות אפס.', how: 'מהירות חלקי g.', math: (n) => `t = ${n.v0} / ${G}` }),
    part<Up>({ weight: 2, ...METER, sym: 'h', uses: ['t'], got: 'גובה השיא:', ask: () => 'לאיזה גובה מעל נקודת הזריקה הוא מגיע?', answer: (n) => throwHeight(n.v0),
      hint: 'בעלייה המהירות יורדת בקצב אחיד עד אפס. מה המהירות הממוצעת?', how: 'המהירות הממוצעת היא חצי מההתחלתית, וכופלים אותה בזמן.', math: (n) => `h = (${n.v0} / 2) · ${f(n.v0 / G)}`,
      mistakes: (n) => [{ value: n.v0 ** 2 / G, explain: 'כפלת במהירות ההתחלתית. הכדור מאט, ולכן כופלים במהירות הממוצעת.' }] }),
    part<Up>({ weight: 2, ...METER, sym: 's', uses: ['h'], got: 'כל הדרך עד שחוזר ליד:', ask: () => 'הכדור יורד בחזרה ליד. איזו דרך הוא עבר בסך הכול?', answer: (n) => 2 * throwHeight(n.v0),
      hint: 'עלה וירד.', how: 'פעמיים גובה השיא.', math: (n) => `s = 2 · ${f(throwHeight(n.v0))}`,
      }),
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
    part<Later>({ weight: 2, ...METER, sym: 'y', uses: ['y₀', 'd'], got: 'הגובה שלו:', ask: () => 'באיזה גובה הוא באמת?', answer: (n) => heightAfter(n.v0, n.t),
      hint: 'שני החלקים שמצאתם.', how: 'מחסרים.', math: (n) => `y = ${n.v0 * n.t} − ${f(fallDistance(n.t))}` }),
    part<Later>({ weight: 2, ...METER, sym: 'h', got: 'הגובה הגדול ביותר:', ask: () => 'מה הגובה הגדול ביותר שהזיקוק מגיע אליו לאורך כל המעוף?', answer: (n) => throwHeight(n.v0),
      hint: 'בשיא המהירות אפס.', how: 'נוסחת גובה השיא.', math: (n) => `h = ${n.v0}² / (2 · ${G})` }),
    part<Later>({ weight: 3, ...SECOND, sym: 'T', got: 'הזמן עד שנוחת:', ask: () => 'כמה זמן אחרי הירי הוא חוזר לקרקע?', answer: (n) => (2 * n.v0) / G,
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
    part<Throw>({ weight: 2, ...METER, sym: 'x', uses: ['t'], got: 'המרחק מהבית:', ask: () => 'באיזה מרחק אופקי מהבית הוא נוחת?', answer: (n) => throwRange(n.v0, n.h),
      hint: 'קדימה המהירות קבועה.', how: 'מהירות אופקית כפול הזמן.', math: (n) => `x = ${n.v0} · ${f(down(n))}` }),
  ],
}

export const range: Sections<Throw> = {
  intro: (n) => `זורקים את החבילה אופקית מגובה ${n.h} מטר, במהירות ${n.v0} מטר לשנייה. ${air()}`,
  whole: 1,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן באוויר:', ask: () => 'כמה זמן החבילה באוויר?', answer: down,
      hint: 'רק הגובה קובע.', how: 'כמו נפילה חופשית.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Throw>({ weight: 2, ...METER, sym: 'x', uses: ['t'], got: 'איפה הצוות צריך לעמוד:', ask: () => 'באיזה מרחק מרגלי המצוק הצוות צריך לעמוד?', answer: (n) => throwRange(n.v0, n.h),
      hint: 'מהירות קבועה קדימה.', how: 'מהירות כפול זמן.', math: (n) => `x = ${n.v0} · ${f(down(n))}` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v_y', uses: ['t'], got: 'המהירות כלפי מטה בנחיתה:', ask: () => 'מה המהירות כלפי מטה של החבילה כשהיא מגיעה לידיים?', answer: (n) => G * down(n),
      hint: 'כמו בנפילה חופשית.', how: 'g כפול הזמן.', math: (n) => `v_y = ${G} · ${f(down(n))}` }),
    part<Throw>({ weight: 3, ...SPEED, sym: 'u', uses: ['t'], got: 'המהירות למרחק כפול:', ask: (n) => `לפני הזריקה הבאה הצוות זז למרחק ${f(2 * throwRange(n.v0, n.h))} מטר. באיזו מהירות צריך לזרוק מאותו גובה כדי להגיע אליו?`, answer: (n) => 2 * n.v0,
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
    part<Throw>({ weight: 2, ...SPEED, sym: 'v₀', uses: ['t'], got: 'מהירות הזריקה:', ask: () => 'באיזו מהירות צריך לזרוק?', answer: (n) => n.v0,
      hint: 'בזמן הזה צריך לעבור את כל המרחק.', how: 'מרחק חלקי זמן.', math: (n) => `v₀ = ${f(target(n))} / ${f(down(n))}` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v_y', uses: ['t'], got: 'המהירות כלפי מטה בפגיעה:', ask: () => 'מה המהירות כלפי מטה של התיק בפגיעה?', answer: (n) => fallSpeed(n.h),
      hint: 'g כפול הזמן.', how: 'g כפול הזמן.', math: (n) => `v_y = ${G} · ${f(down(n))}` }),
    part<Throw>({ weight: 3, ...SECOND, sym: 't₂', uses: ['t'], got: 'הזמן מגג גבוה פי 4:', ask: (n) => `עכשיו זורקים תיק נוסף לאותו מזרן, מגג בגובה ${f(4 * n.h)} מטר. כמה זמן התיק הזה באוויר?`, answer: (n) => 2 * down(n),
      hint: 'הזמן גדל לפי שורש הגובה.', how: 'גובה פי 4 נותן זמן פי 2.', math: (n) => `t₂ = √(2 · ${f(4 * n.h)} / ${G})` }),
    part<Throw>({ weight: 3, ...SPEED, sym: 'u', uses: ['t₂'], got: 'מהירות הזריקה מהגג הגבוה:', ask: () => 'באיזו מהירות צריך לזרוק את התיק הנוסף כדי שינחת על המזרן?', answer: (n) => n.v0 / 2,
      hint: 'אותו מרחק, פי 2 זמן.', how: 'מרחק חלקי הזמן החדש.', math: (n) => `u = ${f(target(n))} / ${f(2 * down(n))}`,
      scene: (n) => flightScene({ label: 'תיק נוסף נזרק מגג גבוה פי 4 אל אותו מזרן', look: 'bag', start: 'roof', decor: (c, { land, ground, skins }) => drawThing(c, 'mattress', land - 8, ground, skins), from: 4 * n.h, across: n.v0 / 2, duration: 2 * down(n), height: `${f(4 * n.h)} m`, range: `${f(target(n))} m` }),
      mistakes: (n) => [{ value: 2 * n.v0, explain: 'יותר זמן באוויר, ולכן צריך לזרוק לאט יותר.' }] }),
  ],
}

export const drone: Sections<Throw> = {
  intro: (n) => `רחפן טס אופקית במהירות ${n.v0} מטר לשנייה בגובה ${n.h} מטר, ומשחרר חבילה. ${air()}`,
  whole: 1,
  parts: [
    part<Throw>({ weight: 2, ...SECOND, sym: 't', got: 'זמן הנפילה:', ask: () => 'כמה זמן החבילה נופלת?', answer: down,
      hint: 'לפי הגובה בלבד.', how: 'נפילה חופשית.', math: (n) => `t = √(2 · ${n.h} / ${G})` }),
    part<Throw>({ weight: 2, ...METER, sym: 'x', uses: ['t'], got: 'המרחק האופקי:', ask: () => 'כמה רחוק קדימה מנקודת השחרור היא פוגעת בקרקע?', answer: (n) => throwRange(n.v0, n.h),
      hint: 'מהירות קדימה כפול זמן.', how: 'מהירות כפול זמן.', math: (n) => `x = ${n.v0} · ${f(down(n))}` }),
    part<Throw>({ weight: 2, ...SPEED, sym: 'v_y', uses: ['t'], got: 'המהירות כלפי מטה:', ask: () => 'מה המהירות כלפי מטה שלה ברגע הפגיעה?', answer: (n) => fallSpeed(n.h),
      hint: 'g כפול הזמן.', how: 'g כפול הזמן.', math: (n) => `v_y = ${G} · ${f(down(n))}` }),
    part<Throw>({ weight: 3, ...SPEED, sym: 'v', uses: ['v_y'], got: 'גודל המהירות בפגיעה:', ask: () => 'מה גודל המהירות של החבילה בפגיעה?', answer: (n) => landingSpeed(n.v0, n.h),
      hint: 'קדימה שום דבר לא דוחף או בולם, ולכן המהירות האופקית לא השתנתה. שתי המהירויות ניצבות זו לזו.', how: 'פיתגורס.', math: (n) => `v = √(${n.v0}² + ${f(fallSpeed(n.h))}²)`,
      mistakes: (n) => [{ value: n.v0 + fallSpeed(n.h), explain: 'הכיוונים שונים, ולכן לא מחברים כמו מספרים.' }] }),
  ],
}

export const launch: Sections<Kick> = {
  intro: kickIntro,
  whole: 0,
  scene: (n) => obliqueScene(n),
  parts: [
    part<Kick>({ weight: 1, ...SPEED, sym: 'vₓ', got: 'הרכיב האופקי:', ask: () => 'מה גודל הרכיב האופקי של המהירות ההתחלתית?', answer: across,
      hint: 'ליד הזווית: קוסינוס.', how: 'המהירות כפול הקוסינוס.', math: (n) => `vₓ = ${n.v0} · ${n.cos}` }),
    part<Kick>({ weight: 2, ...SPEED, sym: 'vᵧ', got: 'הרכיב האנכי:', ask: () => 'מה גודל הרכיב האנכי של המהירות ההתחלתית?', answer: upward,
      hint: 'מול הזווית: סינוס.', how: 'המהירות כפול הסינוס.', math: (n) => `vᵧ = ${n.v0} · ${n.sin}` }),
  ],
}

export const summit: Sections<Kick> = {
  intro: kickIntro,
  whole: 0,
  scene: (n) => obliqueScene(n),
  parts: [
    part<Kick>({ weight: 2, ...SECOND, sym: 't₁', got: 'הזמן עד השיא:', ask: () => 'כמה זמן עובר מהבעיטה ועד שהכדור מגיע לשיא?', answer: topTime,
      hint: 'בשיא הרכיב האנכי אפס.', how: 'הרכיב האנכי חלקי g.', math: (n) => `t₁ = ${f(upward(n))} / ${G}`,
      lead: (n) => [{ text: 'קודם הרכיב האנכי.', math: `vᵧ = ${n.v0} · ${n.sin} = ${f(upward(n))} m/s` }] }),
    part<Kick>({ weight: 3, ...METER, sym: 'h', uses: ['t₁'], got: 'גובה השיא:', ask: () => 'מה גובה השיא של הכדור?', answer: peakHeight,
      hint: 'המהירות האנכית יורדת בקצב אחיד עד אפס.', how: 'המהירות האנכית הממוצעת כפול הזמן.', math: (n) => `h = (${f(upward(n))} / 2) · ${f(topTime(n))}` }),
  ],
}

export const flight: Sections<Kick> = {
  intro: kickIntro,
  whole: 0,
  scene: (n) => obliqueScene(n),
  parts: [
    part<Kick>({ weight: 3, ...SECOND, sym: 't₂', got: 'זמן הטיסה:', ask: () => 'כמה זמן הכדור באוויר?', answer: flightTime,
      hint: 'הירידה נמשכת כמו העלייה.', how: 'פעמיים הזמן עד השיא.', math: (n) => `t₂ = (2 · ${f(upward(n))}) / ${G}`,
      lead: (n) => [{ text: 'קודם הרכיב האנכי.', math: `vᵧ = ${n.v0} · ${n.sin} = ${f(upward(n))} m/s` }] }),
    part<Kick>({ weight: 4, ...METER, sym: 'Δx', uses: ['t₂'], got: 'המרחק עד הנחיתה:', ask: () => 'באיזה מרחק אופקי מנקודת הבעיטה הכדור פוגע בקרקע?', answer: obliqueRange,
      hint: 'קדימה המהירות קבועה.', how: 'הרכיב האופקי כפול זמן הטיסה.', math: (n) => `Δx = ${f(across(n))} · ${f(flightTime(n))}`,
      lead: (n) => [{ text: 'הרכיב האופקי.', math: `vₓ = ${n.v0} · ${n.cos} = ${f(across(n))} m/s` }] }),
  ],
}

export const wall: Sections<Wall> = {
  intro: (n) => `${kickIntro(n)} קיר נמוך עומד במרחק אופקי של \u2066${f(wallDistance(n))} m\u2069 מנקודת הבעיטה.`,
  whole: 0,
  scene: (n) => obliqueScene(n, wallDistance(n)),
  parts: [
    part<Wall>({ weight: 3, ...SECOND, sym: 't', got: 'הזמן עד הקיר:', ask: () => 'כמה זמן עובר מהבעיטה ועד שהכדור מעל הקיר?', answer: (n) => n.t,
      hint: 'קדימה המהירות קבועה.', how: 'המרחק חלקי הרכיב האופקי.', math: (n) => `t = ${f(wallDistance(n))} / ${f(across(n))}`,
      lead: (n) => [{ text: 'הרכיב האופקי.', math: `vₓ = ${n.v0} · ${n.cos} = ${f(across(n))} m/s` }] }),
    part<Wall>({ weight: 4, ...METER, sym: 'h', uses: ['t'], got: 'הגובה מעל הקיר:', ask: () => 'באיזה גובה נמצא הכדור כשהוא מעל הקיר?', answer: wallHeight,
      hint: 'עלייה בלי כובד, פחות מה שהכובד הוריד.', how: 'נוסחת הגובה בזריקה למעלה.', math: (n) => `h = ${f(upward(n))} · ${n.t} − (${G} · ${n.t}²) / 2`,
      lead: (n) => [{ text: 'הרכיב האנכי.', math: `vᵧ = ${n.v0} · ${n.sin} = ${f(upward(n))} m/s` }] }),
  ],
}
