import { along } from './decor'
import { moveScene } from '../src/engine/scenes'
import type { Scene } from '../src/engine/scene'
import { formatNumber as f, seconds } from '../src/questions/engine'
import type { Numbers } from '../src/questions/types'
import { throwRange } from '../src/physics/flight'
import { air } from './fall/sections'

/** איך שאלה של המפה מנוסחת בתרגול: אותם נתונים ואותם סעיפים, אבל אירוע רגיל שעומד בפני עצמו */
export interface PracticeEvent {
  intro: (n: Numbers) => string
  /** רק הסעיפים שמזכירים את העלילה, לפי ה־id שלהם. got הוא המשפט ב״מה כבר מצאנו״ */
  parts?: Record<string, { ask: (n: Numbers) => string; got?: string }>
  /** כשהניסוח של התרגול מזכיר דברים אחרים מאלה שבסיפור */
  scene?: (n: Numbers) => Scene
}

/**
 * שלבים שהפתיח או הסעיפים שלהם שייכים לסיפור. שלב שלא מופיע כאן כבר מנוסח כאירוע רגיל,
 * והתרגול משתמש בו כמו שהוא.
 */
export const practiceEvents: Record<string, PracticeEvent> = {
  'units-1-trip': {
    intro: (n) => `משאית נוסעת במהירות קבועה של ${n.v} קמ״ש כבר ${n.minutes} דקות.`,
    parts: {
      km: { ask: () => 'כמה קילומטרים עברה המשאית בזמן הזה?' },
    },
  },
  'velocity-1-path': {
    intro: (n) => `יצאתם מהבית והלכתם ${n.there} מטר לכיוון התחנה. נזכרתם ששכחתם משהו, וחזרתם ${n.back} מטר לכיוון הבית.`,
    parts: { 'Δx': { ask: () => 'מה גודל ההעתק שלכם מהבית עכשיו?' } },
  },
  'velocity-2-two-parts': {
    intro: (n) =>
      `משאית נסעה ${n.t1} שניות במהירות ${n.v1} מטר לשנייה בכביש פתוח, ואז נכנסה לעיר ונסעה עוד ${n.t2} שניות במהירות ${n.v2} מטר לשנייה.`,
  },
  'velocity-3-later': {
    intro: (n) =>
      `רוכבת אופניים נוסעת במהירות קבועה. בגרף רואים שבהתחלה היא הייתה במקום ${n.x0} מטר, ואחרי ${n.time} שניות במקום ${n.x0! + n.speed! * n.time!} מטר. היא ממשיכה באותה מהירות.`,
  },
  'velocity-5-overtake': {
    scene: (n) => {
      const x = (t: number) => n.v0! * t + (n.a! * t * t) / 2
      return moveScene({ who: 'car', label: 'מכונית מאיצה ועוקפת משאית', duration: n.t!, meters: x(n.t!), position: x, decor: along(['truck', x(n.t!) * 0.55]) })
    },
    intro: (n) => `כדי לעקוף משאית, נהגת מאיצה מ־${n.v0} ל־${n.v0! + n.a! * n.t!} מטר לשנייה במשך ${n.t} שניות.`,
  },
  'velocity-6-rise': {
    intro: (n) =>
      `אופנוע יוצא ממנוחה ומגיע ל־${n.v} מטר לשנייה תוך ${n.t1} שניות. אחר כך הוא ממשיך במהירות הזאת עוד ${n.t2} שניות, עד הגשר.`,
  },
  'velocity-7-brake': {
    intro: (n) =>
      `נהג משאית רואה לפניו מחסום. הוא נוסע במהירות ${n.v} מטר לשנייה, ובבלימה המהירות יורדת ב־${n.a} מטר לשנייה בכל שנייה.`,
  },
  'fall-1-impact': {
    intro: (n) => `פטיש נשמט ממנוחה מפיגום בגובה ${n.h} מטר. ${air()}`,
  },
  'fall-2-later': {
    intro: (n) =>
      `יורים זיקוק מהקרקע ישר למעלה במהירות ${n.v0} מטר לשנייה, והוא כבה מיד. מסתכלים עליו אחרי ${seconds(n.t!)}. ${air()}`,
  },
  'fall-3-range': {
    intro: (n) => `מראש מצוק בגובה ${n.h} מטר זורקים חבילה אופקית, במהירות ${n.v0} מטר לשנייה. ${air()}`,
    parts: {
      x: { ask: () => 'באיזה מרחק מרגלי המצוק היא נוחתת?', got: 'המרחק מרגלי המצוק:' },
      v_y: { ask: () => 'מה המהירות כלפי מטה של החבילה כשהיא נוחתת?' },
      u: {
        ask: (n) => `זורקים מאותו מצוק חבילה נוספת, והיא צריכה לנחות במרחק ${f(2 * throwRange(n.v0!, n.h!))} מטר. באיזו מהירות צריך לזרוק אותה?`,
      },
    },
  },
  'newton-1-three': {
    intro: (n) =>
      `רכב נתקע בחול. שני חברים דוחפים אותו קדימה בכוחות של ${n.a} ו־${n.b} ניוטון, והחול מתנגד בכוח של ${n.left} ניוטון אחורה.`,
  },
  'newton-4-net-force': {
    intro: (n) => `מושכים בשלג מזחלת של ${n.mass} ק״ג בכוח אופקי של ${n.force} ניוטון, והשלג מתנגד בכוח של ${n.resistance} ניוטון.`,
  },
}
