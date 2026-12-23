import { formatNumber as f } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'
import { part } from '../section'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

type Walk = { there: number; back: number }
type Turn = { east: number; north: number }
type Constant = { speed: number; time: number }
type Parts = { v1: number; t1: number; v2: number; t2: number }
type Halves = { v1: number; v2: number; half: number }
type Line = { x0: number; speed: number; time: number }
type Later = Line & { later: number }
type Taxi = { far: number; t1: number; t2: number; t3: number; home: number }
type Trains = { distance: number; speedA: number; speedB: number; time: number }
type Delayed = { distance: number; speedA: number; speedB: number; delayB: number }

const METER = { unit: 'מטר', sign: 'm' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const SECOND = { unit: 'שניות', sign: 's' }

const hypot = (n: Turn) => Math.hypot(n.east, n.north)

export const path: Sections<Walk> = {
  intro: (n) => `יצאתם מהבית והלכתם ${n.there} מטר לכיוון התחנה. אז הסתובבתם, וחזרתם ${n.back} מטר לכיוון הבית. שם פגשתם שכן שהביא לכם את המכשיר.`,
  whole: 2,
  parts: [
    part<Walk>({ weight: 1, ...METER, sym: 's', got: 'הדרך עד עכשיו:', ask: () => 'מה הדרך שהלכתם עד עכשיו?', answer: (n) => n.there + n.back,
      hint: 'דרך סופרת כל צעד, בכל כיוון.', how: 'מחברים את שני הקטעים.', math: (n) => `s = ${n.there} + ${n.back}`,
      mistakes: (n) => [{ value: n.there - n.back, explain: 'זה ההעתק. בדרך גם החזרה נספרת.' }] }),
    part<Walk>({ weight: 1, ...METER, sym: 'Δx', got: 'ההעתק מהבית:', ask: () => 'מה גודל ההעתק שלכם מהבית ברגע שפגשתם את השכן?', answer: (n) => n.there - n.back,
      hint: 'העתק הוא המרחק מנקודת ההתחלה לנקודת הסוף.', how: 'מה שהלכתם חזרה מקזז.', math: (n) => `Δx = ${n.there} − ${n.back}`,
      mistakes: (n) => [{ value: n.there + n.back, explain: 'זו הדרך. ההעתק מסתכל רק איפה התחלתם ואיפה אתם.' }] }),
    part<Walk>({ weight: 2, ...METER, sym: 's₂', got: 'הדרך אם חוזרים הביתה:', ask: () => 'שאלה מהצד: אילו במקום להמשיך הייתם חוזרים עד הבית, מה הייתה כל הדרך? (ההעתק אז היה אפס.)', answer: (n) => 2 * n.there,
      hint: 'הלכתם עד הנקודה הרחוקה וחזרתם את כולה.', how: 'הלוך ושוב.', math: (n) => `s₂ = 2 · ${n.there}`,
      mistakes: (n) => [{ value: n.there + n.back, explain: 'עוד לא הגעתם הביתה. נשאר ללכת את ההעתק.' }] }),
  ],
}

export const displacement: Sections<Walk> = {
  intro: (n) => `שליח הלך ${n.there} מטר מזרחה מהמסעדה, הבין שעבר את הבניין, וחזר ${n.back} מטר מערבה.`,
  whole: 2,
  parts: [
    part<Walk>({ weight: 1, ...METER, sym: 's', got: 'הדרך של השליח:', ask: () => 'מה הדרך שהשליח הלך?', answer: (n) => n.there + n.back,
      hint: 'כל צעד נספר.', how: 'מחברים.', math: (n) => `s = ${n.there} + ${n.back}` }),
    part<Walk>({ weight: 2, ...METER, sym: 'Δx', got: 'ההעתק מהמסעדה:', ask: () => 'מה גודל ההעתק שלו מהמסעדה?', answer: (n) => n.there - n.back,
      hint: 'מזרח ומערב הם כיוונים הפוכים.', how: 'מחסרים את מה שחזר.', math: (n) => `Δx = ${n.there} − ${n.back}`,
      mistakes: (n) => [{ value: n.there + n.back, explain: 'זו הדרך ולא ההעתק.' }] }),
    part<Walk>({ weight: 2, ...METER, sym: 'x', got: 'כדי לעבור את המסעדה ב־20 מטר הולכים מערבה:', ask: () => 'שאלה הפוכה: הוא רוצה להגיע לנקודה 20 מטר מערבית למסעדה. כמה מטרים מערבה עליו ללכת מהמקום שבו הוא עכשיו?', answer: (n) => n.there - n.back + 20,
      hint: 'קודם חוזרים למסעדה, ואז ממשיכים.', how: 'ההעתק שנשאר ועוד 20.', math: (n) => `x = ${n.there - n.back} + 20`,
      mistakes: (n) => [{ value: n.there - n.back - 20, explain: 'ה־20 נמצאים מעבר למסעדה, ולכן מוסיפים אותם.' }] }),
    part<Walk>({ weight: 2, ...METER, sym: 's₂', got: 'הדרך הכוללת אז:', ask: () => 'אחרי שיגיע לשם, מה תהיה כל הדרך שהלך?', answer: (n) => 2 * n.there + 20,
      hint: 'הדרך עד עכשיו, ועוד ההליכה החדשה.', how: 'מוסיפים לדרך את הקטע האחרון.', math: (n) => `s₂ = ${n.there + n.back} + ${n.there - n.back + 20}`,
      mistakes: () => [{ value: 20, explain: 'זה ההעתק בסוף, ולא הדרך.' }] }),
  ],
}

export const corner: Sections<Turn> = {
  intro: (n) => `רוכב אופניים נסע ${n.east} מטר מזרחה, פנה בצומת ונסע ${n.north} מטר צפונה.`,
  whole: 2,
  parts: [
    part<Turn>({ weight: 1, ...METER, sym: 's', got: 'הדרך:', ask: () => 'מה הדרך שהרוכב עבר?', answer: (n) => n.east + n.north,
      hint: 'דרך היא אורך המסלול.', how: 'מחברים.', math: (n) => `s = ${n.east} + ${n.north}` }),
    part<Turn>({ weight: 2, ...METER, sym: 'Δr', got: 'גודל ההעתק:', ask: () => 'מה גודל ההעתק שלו מנקודת ההתחלה?', answer: hypot,
      hint: 'הקו הישר הוא היתר במשולש ישר זווית.', how: 'פיתגורס.', math: (n) => `Δr = √(${n.east}² + ${n.north}²)`,
      mistakes: (n) => [{ value: n.east + n.north, explain: 'ההעתק הוא קו ישר, ולא המסלול.' }] }),
    part<Turn>({ weight: 2, ...METER, sym: 'd', got: 'כמה ארוך המסלול מהקו הישר:', ask: () => 'בכמה מטרים המסלול שלו ארוך מהקו הישר?', answer: (n) => n.east + n.north - hypot(n),
      hint: 'השוו בין הדרך לגודל ההעתק.', how: 'מחסרים.', math: (n) => `d = ${n.east + n.north} − ${f(hypot(n))}` }),
    part<Turn>({ weight: 2, ...METER, sym: 's₂', got: 'הדרך עם החזרה בקו ישר:', ask: () => 'הוא חוזר להתחלה בקו הישר. מה כל הדרך שעבר, הלוך וחזור?', answer: (n) => n.east + n.north + hypot(n),
      hint: 'ההעתק בסוף אפס, אבל הדרך לא.', how: 'הדרך הלוך ועוד הקו הישר.', math: (n) => `s₂ = ${n.east + n.north} + ${f(hypot(n))}`,
      }),
    part<Turn>({ weight: 3, ...METER, sym: 'y', got: 'כמה צפונה נסע הרוכב השני:', ask: (n) => `שאלה הפוכה: רוכבת אחרת נסעה ${2 * n.east} מטר מזרחה ואז צפונה, וההעתק שלה ${f(2 * hypot(n))} מטר. כמה מטרים נסעה צפונה?`, answer: (n) => 2 * n.north,
      hint: 'שוב פיתגורס, והפעם חסר אחד הניצבים.', how: 'מבודדים את הניצב.', math: (n) => `y = √(${f(2 * hypot(n))}² − ${2 * n.east}²)`,
      mistakes: (n) => [{ value: 2 * hypot(n) - 2 * n.east, explain: 'בפיתגורס מחסרים ריבועים, ולא את האורכים עצמם.' }] }),
  ],
}

export const constant: Sections<Constant> = {
  intro: (n) => `מכונית נוסעת במהירות קבועה ועוברת ${n.speed * n.time} מטר ב־${n.time} שניות.`,
  whole: 0,
  parts: [
    part<Constant>({ weight: 1, ...SPEED, sym: 'v', got: 'המהירות:', ask: () => 'מה המהירות שלה?', answer: (n) => n.speed,
      hint: 'כמה מטרים בכל שנייה?', how: 'דרך חלקי זמן.', math: (n) => `v = ${n.speed * n.time} / ${n.time}`,
      mistakes: (n) => [{ value: n.speed * n.time * n.time, explain: 'כפלת במקום לחלק.' }] }),
    part<Constant>({ weight: 2, ...METER, sym: 'Δx', got: 'הדרך בדקה:', ask: () => 'כמה מטרים תעבור בדקה אחת, באותה מהירות?', answer: (n) => n.speed * 60,
      hint: 'דקה היא 60 שניות.', how: 'מהירות כפול זמן.', math: (n) => `Δx = ${n.speed} · 60`,
      mistakes: (n) => [{ value: n.speed, explain: 'זו הדרך בשנייה אחת.' }] }),
    part<Constant>({ weight: 2, ...SECOND, sym: 't', got: 'הזמן לדרך כפולה:', ask: (n) => `שאלה הפוכה: כמה זמן ייקח לה לעבור ${2 * n.speed * n.time} מטר?`, answer: (n) => 2 * n.time,
      hint: 'דרך חלקי מהירות.', how: 'מבודדים את הזמן.', math: (n) => `t = ${2 * n.speed * n.time} / ${n.speed}` }),
  ],
}

const s1 = (n: Parts) => n.v1 * n.t1
const s2 = (n: Parts) => n.v2 * n.t2
const average = (n: Parts) => (s1(n) + s2(n)) / (n.t1 + n.t2)

export const twoParts: Sections<Parts> = {
  intro: (n) => `המשאית נסעה ${n.t1} שניות במהירות ${n.v1} מטר לשנייה בכביש הפתוח, ואז עוד ${n.t2} שניות במהירות ${n.v2} מטר לשנייה בעיר.`,
  whole: 2,
  parts: [
    part<Parts>({ weight: 1, ...METER, sym: 'Δx₁', got: 'הדרך בכביש הפתוח:', ask: () => 'כמה מטרים עברה בכביש הפתוח?', answer: s1,
      hint: 'מהירות כפול זמן.', how: 'בקטע הזה המהירות קבועה.', math: (n) => `Δx₁ = ${n.v1} · ${n.t1}` }),
    part<Parts>({ weight: 1, ...METER, sym: 'Δx₂', got: 'הדרך בעיר:', ask: () => 'וכמה מטרים עברה בעיר?', answer: s2,
      hint: 'אותה נוסחה, עם הנתונים של העיר.', how: 'מהירות כפול זמן.', math: (n) => `Δx₂ = ${n.v2} · ${n.t2}` }),
    part<Parts>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת בכל הנסיעה?', answer: average,
      hint: 'כל הדרך חלקי כל הזמן.', how: 'מחברים דרכים, מחברים זמנים, ומחלקים.', math: (n) => `v = (${s1(n)} + ${s2(n)}) / ${n.t1 + n.t2}`,
      mistakes: (n) => [{ value: (n.v1 + n.v2) / 2, explain: 'זה הממוצע של שתי המהירויות. הזמנים לא שווים, ולכן זה לא נכון.' }] }),
    part<Parts>({ weight: 2, ...METER, sym: 'Δx', got: 'הדרך ב־50 שניות בממוצע:', ask: () => 'שאלה מהצד: כמה מטרים תעבור ב־50 שניות משאית שנוסעת כל הזמן במהירות הממוצעת הזאת?', answer: (n) => average(n) * 50,
      hint: 'עכשיו המהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `Δx = ${f(average(n))} · 50` }),
  ],
}

const slow = (n: Halves) => n.half / n.v2
const fast = (n: Halves) => n.half / n.v1
const harmonic = (n: Halves) => (2 * n.half) / (fast(n) + slow(n))
const HOUR = { unit: 'שעות', sign: 'h' }

export const halves: Sections<Halves> = {
  intro: (n) => `משאית נסעה ${n.half} ק״מ במהירות ${n.v1} קמ״ש, ואז פקק: את ${n.half} הק״מ הבאים היא עברה במהירות ${n.v2} קמ״ש.`,
  whole: 2,
  parts: [
    part<Halves>({ weight: 1, ...HOUR, sym: 't₁', got: 'זמן החצי הראשון:', ask: () => 'כמה שעות נמשך החצי הראשון?', answer: fast,
      hint: 'דרך חלקי מהירות.', how: 'מבודדים את הזמן.', math: (n) => `t₁ = ${n.half} / ${n.v1}` }),
    part<Halves>({ weight: 1, ...HOUR, sym: 't₂', got: 'זמן החצי השני:', ask: () => 'וכמה שעות נמשך החצי בפקק?', answer: slow,
      hint: 'אותו חישוב, במהירות האחרת.', how: 'דרך חלקי מהירות.', math: (n) => `t₂ = ${n.half} / ${n.v2}` }),
    part<Halves>({ weight: 3, unit: 'קמ״ש', sign: 'km/h', sym: 'v', got: 'המהירות הממוצעת:', ask: () => 'מה המהירות הממוצעת בכל הדרך?', answer: harmonic,
      hint: 'כל הדרך חלקי כל הזמן. אל תמצעו מהירויות.', how: 'כל הדרך חלקי כל הזמן.', math: (n) => `v = ${2 * n.half} / (${f(fast(n))} + ${f(slow(n))})`,
      mistakes: (n) => [{ value: (n.v1 + n.v2) / 2, explain: 'בפקק היא בילתה יותר זמן, ולכן הממוצע קרוב יותר למהירות האיטית.' }] }),
    part<Halves>({ weight: 2, ...HOUR, sym: 'Δt', got: 'הזמן שהפקק הוסיף:', ask: () => 'שאלה מהצד: כמה שעות הוסיף הפקק, לעומת נסיעה של כל הדרך במהירות הראשונה?', answer: (n) => slow(n) - fast(n),
      hint: 'השוו רק את החצי השני, בשתי המהירויות.', how: 'ההפרש בזמן של החצי השני.', math: (n) => `Δt = ${f(slow(n))} − ${f(fast(n))}` }),
    part<Halves>({ weight: 3, unit: 'קמ״ש', sign: 'km/h', sym: 'u', got: 'המהירות שהייתה מביאה בזמן במקום:', ask: (n) => `שאלה הפוכה: משאית אחרת עוברת את כל ${2 * n.half} הק״מ במהירות קבועה, ומגיעה באותו רגע כמו הראשונה. מה המהירות שלה?`, answer: harmonic,
      hint: 'אותה דרך ואותו זמן.', how: 'זו בדיוק ההגדרה של מהירות ממוצעת.', math: (n) => `u = ${2 * n.half} / ${f(fast(n) + slow(n))}` }),
  ],
}

const end = (n: Line) => n.x0 + n.speed * n.time

export const slope: Sections<Line> = {
  intro: (n) => `הגרף מראה את המקום של קורקינט. בהתחלה הוא היה במקום ${n.x0} מטר, ואחרי ${n.time} שניות במקום ${end(n)} מטר.`,
  parts: [
    part<Line>({ weight: 1, ...METER, sym: 'Δx', got: 'ההעתק:', ask: () => 'מה ההעתק של הקורקינט בזמן הזה?', answer: (n) => end(n) - n.x0,
      hint: 'מקום בסוף פחות מקום בהתחלה.', how: 'מחסרים מקומות.', math: (n) => `Δx = ${end(n)} − ${n.x0}`,
      mistakes: (n) => [{ value: end(n), explain: 'זה המקום בסוף. הקורקינט לא התחיל באפס.' }] }),
    part<Line>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות:', ask: () => 'מה המהירות שלו?', answer: (n) => n.speed,
      hint: 'השיפוע בגרף מקום־זמן.', how: 'העתק חלקי זמן.', math: (n) => `v = ${n.speed * n.time} / ${n.time}`,
      mistakes: (n) => [{ value: end(n) / n.time, explain: 'חילקת את המקום, ולא את ההעתק.' }] }),
    part<Line>({ weight: 2, ...SECOND, sym: 't', got: 'מתי יגיע רחוק יותר:', ask: (n) => `שאלה הפוכה: אם ימשיך כך, אחרי כמה שניות מההתחלה יהיה במקום ${end(n) + 5 * n.speed} מטר?`, answer: (n) => n.time + 5,
      hint: 'כמה עוד עליו לעבור אחרי הנקודה האחרונה? או כמה מההתחלה?', how: 'העתק מההתחלה חלקי המהירות.', math: (n) => `t = (${end(n) + 5 * n.speed} − ${n.x0}) / ${n.speed}`,
      mistakes: () => [{ value: 5, explain: 'זה הזמן הנוסף אחרי הנקודה שבגרף. שאלו מההתחלה.' }] }),
  ],
}

export const later: Sections<Later> = {
  intro: (n) => `בגרף רואים שבהתחלה הרוכבת הייתה במקום ${n.x0} מטר, ואחרי ${n.time} שניות במקום ${end(n)} מטר. היא ממשיכה באותה מהירות.`,
  parts: [
    part<Later>({ weight: 1, ...METER, sym: 'Δx', got: 'ההעתק בקטע שבגרף:', ask: (n) => `מה ההעתק שלה ב־${n.time} השניות הראשונות?`, answer: (n) => end(n) - n.x0,
      hint: 'הפרש בין המקומות.', how: 'סוף פחות התחלה.', math: (n) => `Δx = ${end(n)} − ${n.x0}` }),
    part<Later>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות:', ask: () => 'מה המהירות שלה?', answer: (n) => n.speed,
      hint: 'העתק חלקי זמן.', how: 'שיפוע הגרף.', math: (n) => `v = ${n.speed * n.time} / ${n.time}` }),
    part<Later>({ weight: 2, ...METER, sym: 'x', got: 'המקום בהמשך:', ask: (n) => `באיזה מקום תהיה ${n.later} שניות אחרי ההתחלה?`, answer: (n) => n.x0 + n.speed * n.later,
      hint: 'מתחילים מהמקום ההתחלתי ומוסיפים את הדרך.', how: 'מקום התחלתי ועוד מהירות כפול זמן.', math: (n) => `x = ${n.x0} + ${n.speed} · ${n.later}`,
      mistakes: (n) => [{ value: n.speed * n.later, explain: 'שכחת איפה היא התחילה.' }] }),
    part<Later>({ weight: 3, ...METER, sym: 'x₂', got: 'מקום ההתחלה של רוכבת שנייה:', ask: (n) => `שאלה הפוכה: רוכבת שנייה רוכבת באותה מהירות, ואחרי ${n.later} שניות היא 10 מטר לפני הראשונה. מאיזה מקום היא התחילה?`, answer: (n) => n.x0 + 10,
      hint: 'שתיהן עוברות אותה דרך באותו זמן.', how: 'באותה מהירות, המרחק ביניהן לא משתנה.', math: (n) => `x₂ = ${n.x0} + 10`,
      mistakes: (n) => [{ value: n.x0 + n.speed * n.later + 10, explain: 'זה המקום שלה בסוף. שאלו מאיפה התחילה.' }] }),
  ],
}

const backSpeed = (n: Taxi) => (n.far - n.home) / (n.t3 - n.t2)

export const taxi: Sections<Taxi> = {
  intro: (n) => `הגרף מתאר מונית. היא יצאה ממקום 0, הגיעה למקום ${n.far} מטר אחרי ${n.t1} שניות, חיכתה לנוסע עד השנייה ה־${n.t2}, וחזרה אחורה למקום ${n.home} מטר בשנייה ה־${n.t3}.`,
  parts: [
    part<Taxi>({ weight: 1, ...SECOND, sym: 't', got: 'זמן ההמתנה:', ask: () => 'כמה שניות חיכתה המונית?', answer: (n) => n.t2 - n.t1,
      hint: 'בגרף זה הקטע האופקי.', how: 'מחסרים זמנים.', math: (n) => `t = ${n.t2} − ${n.t1}` }),
    part<Taxi>({ weight: 1, ...METER, sym: 'Δx', got: 'כמה חזרה:', ask: () => 'כמה מטרים היא חזרה אחורה?', answer: (n) => n.far - n.home,
      hint: 'מהמקום הרחוק עד המקום שבו עצרה.', how: 'מחסרים מקומות.', math: (n) => `Δx = ${n.far} − ${n.home}` }),
    part<Taxi>({ weight: 2, ...SPEED, sym: 'v', got: 'המהירות בחזרה:', ask: () => 'מה גודל המהירות שלה בדרך חזרה?', answer: backSpeed,
      hint: 'הדרך חזרה חלקי הזמן של החזרה בלבד.', how: 'שיפוע הקטע היורד.', math: (n) => `v = ${n.far - n.home} / (${n.t3} − ${n.t2})`,
      mistakes: (n) => [{ value: (n.far - n.home) / n.t3, explain: 'חילקת בכל הזמן. בחזרה היא נסעה רק מהשנייה שבה יצאה.' }] }),
    part<Taxi>({ weight: 2, ...METER, sym: 's', got: 'כל הדרך:', ask: () => 'מה כל הדרך שהמונית נסעה?', answer: (n) => 2 * n.far - n.home,
      hint: 'הלוך ועוד חזור.', how: 'מחברים את שני הקטעים.', math: (n) => `s = ${n.far} + ${n.far - n.home}`,
      mistakes: (n) => [{ value: n.home, explain: 'זה ההעתק. בדרך גם החזרה נספרת.' }] }),
    part<Taxi>({ weight: 3, ...SECOND, sym: 't₂', got: 'זמן החזרה במהירות כפולה:', ask: () => 'שאלה הפוכה: אילו חזרה במהירות כפולה, כמה שניות הייתה נמשכת הדרך חזרה לאותו מקום?', answer: (n) => (n.t3 - n.t2) / 2,
      hint: 'אותה דרך, מהירות אחרת.', how: 'אותה דרך במהירות כפולה לוקחת חצי מהזמן.', math: (n) => `t₂ = ${n.far - n.home} / ${2 * backSpeed(n)}`,
      mistakes: (n) => [{ value: (n.t3 - n.t2) * 2, explain: 'מהר יותר פירושו פחות זמן.' }] }),
  ],
}

const closing = (n: { speedA: number; speedB: number }) => n.speedA + n.speedB
const meetAt = (n: Trains) => n.distance / closing(n)

const trainsIntro = (n: { distance: number; speedA: number; speedB: number }) =>
  `שתי רכבות נמצאות במרחק ${n.distance} מטר זו מזו, ונוסעות זו לקראת זו. האדומה נוסעת במהירות ${n.speedA} מטר לשנייה והכחולה במהירות ${n.speedB} מטר לשנייה.`

const sum = part<Trains>({ weight: 1, ...SPEED, sym: 'u', got: 'קצב ההתקרבות:', ask: () => 'בכמה מטרים מתקצר המרחק ביניהן בכל שנייה?', answer: closing,
  hint: 'שתיהן סוגרות את המרחק.', how: 'מחברים את המהירויות, כי הן זו לקראת זו.', math: (n) => `u = ${n.speedA} + ${n.speedB}`,
  mistakes: (n) => [{ value: Math.abs(n.speedA - n.speedB), explain: 'מחסרים כשנוסעים באותו כיוון. כאן זו לקראת זו.' }] })
const meetTime = part<Trains>({ weight: 2, ...SECOND, sym: 't', got: 'זמן המפגש:', ask: () => 'אחרי כמה זמן הן ייפגשו?', answer: meetAt,
  hint: 'המרחק חלקי קצב ההתקרבות.', how: 'המרחק חלקי סכום המהירויות.', math: (n) => `t = ${n.distance} / ${closing(n)}`,
  mistakes: (n) => [{ value: n.distance / n.speedA, explain: 'זה הזמן אם רק האדומה הייתה נוסעת.' }] })
const red = part<Trains>({ weight: 2, ...METER, sym: 'x', got: 'מקום המפגש, מהאדומה:', ask: () => 'באיזה מרחק מנקודת היציאה של האדומה הן ייפגשו?', answer: (n) => n.speedA * meetAt(n),
  hint: 'כמה הספיקה האדומה בזמן הזה?', how: 'מהירות האדומה כפול זמן המפגש.', math: (n) => `x = ${n.speedA} · ${f(meetAt(n))}`,
  mistakes: (n) => [{ value: n.distance / 2, explain: 'הן לא נפגשות באמצע, כי המהירויות שונות.' }] })

export const when: Sections<Trains> = {
  intro: (n) => `${trainsIntro(n)} הן יוצאות באותו רגע.`,
  parts: [sum, meetTime, red],
}

export const where: Sections<Trains> = {
  intro: (n) => `${trainsIntro(n)} הן יוצאות באותו רגע.`,
  parts: [
    sum,
    meetTime,
    red,
    part<Trains>({ weight: 3, ...METER, sym: 'd', got: 'בכמה האדומה עברה יותר או פחות:', ask: () => 'שאלה מהצד: בכמה מטרים שונות הדרכים ששתי הרכבות עברו עד המפגש?', answer: (n) => Math.abs(n.speedA - n.speedB) * meetAt(n),
      hint: 'מצאו גם את הדרך של הכחולה.', how: 'הפרש המהירויות כפול זמן המפגש.', math: (n) => `d = ${Math.abs(n.speedA - n.speedB)} · ${f(meetAt(n))}` }),
  ],
}

const lead = (n: Delayed) => n.speedA * n.delayB
const together = (n: Delayed) => (n.distance - lead(n)) / closing(n)

export const delay: Sections<Delayed> = {
  intro: (n) => `${trainsIntro(n)} האדומה יוצאת ראשונה, והכחולה יוצאת ${n.delayB} שניות אחריה.`,
  parts: [
    part<Delayed>({ weight: 1, ...METER, sym: 'x₁', got: 'הדרך של האדומה לבדה:', ask: () => 'כמה מטרים עברה האדומה לפני שהכחולה יצאה?', answer: lead,
      hint: 'בזמן הזה רק היא נוסעת.', how: 'מהירות כפול זמן.', math: (n) => `x₁ = ${n.speedA} · ${n.delayB}` }),
    part<Delayed>({ weight: 1, ...METER, sym: 'd', got: 'המרחק שנשאר:', ask: () => 'מה המרחק בין הרכבות ברגע שהכחולה יוצאת?', answer: (n) => n.distance - lead(n),
      hint: 'מהמרחק ההתחלתי מורידים מה שהאדומה כבר עברה.', how: 'מחסרים.', math: (n) => `d = ${n.distance} − ${lead(n)}` }),
    part<Delayed>({ weight: 2, ...SECOND, sym: 't₁', got: 'מהיציאה של הכחולה עד המפגש:', ask: () => 'כמה זמן עובר מהיציאה של הכחולה ועד המפגש?', answer: together,
      hint: 'עכשיו שתיהן סוגרות את המרחק שנשאר.', how: 'המרחק שנשאר חלקי סכום המהירויות.', math: (n) => `t₁ = ${n.distance - lead(n)} / ${closing(n)}`,
      mistakes: (n) => [{ value: n.distance / closing(n), explain: 'האדומה כבר עברה חלק מהדרך לפני כן.' }] }),
    part<Delayed>({ weight: 2, ...SECOND, sym: 't', got: 'זמן המפגש מהיציאה של האדומה:', ask: () => 'כמה זמן אחרי היציאה של האדומה הן ייפגשו?', answer: (n) => n.delayB + together(n),
      hint: 'אל תשכחו את הזמן שהאדומה נסעה לבד.', how: 'מוסיפים את העיכוב.', math: (n) => `t = ${n.delayB} + ${f(together(n))}`,
      mistakes: (n) => [{ value: together(n), explain: 'זה הזמן מהיציאה של הכחולה.' }] }),
    part<Delayed>({ weight: 3, ...METER, sym: 'x', got: 'מקום המפגש, מהאדומה:', ask: () => 'ובאיזה מרחק מנקודת היציאה של האדומה הן ייפגשו?', answer: (n) => n.speedA * (n.delayB + together(n)),
      hint: 'כמה זמן נסעה האדומה בסך הכול?', how: 'מהירות האדומה כפול כל הזמן שנסעה.', math: (n) => `x = ${n.speedA} · ${f(n.delayB + together(n))}`,
      mistakes: (n) => [{ value: n.speedA * together(n), explain: 'האדומה נסעה גם לפני שהכחולה יצאה.' }] }),
  ],
}
