import { pulleyScene } from '../../src/engine/scenes'
import { G } from '../../src/physics/dynamics'
import type { Solved } from '../../src/tasks/chain/types'
import { pick } from '../../src/questions/random'
import { BODY, chained, start, to } from './chained'

/*
 * שאלות מתגלגלות בכוחות. שאלה עם title היא גם שלב במפה, והעלילה כתובה רק ב־event.
 */

const { crate, sled, weight, sack, person, lift } = BODY
const board = { text: 'קרש', gender: 'm' } as const

/** הגוף שעל השולחן מחליק לבד, אחרי שהחוט רפוי או נקרע, והגוף השני כבר על הרצפה */
const alone = (string: 'loose' | 'cut', load: 'sack' | 'weight') => ({ before: s, dt }: Solved) =>
  pulleyScene({
    label: string === 'cut' ? 'הדגמה: הארגז מחליק אחרי שהחוט נקרע' : 'הדגמה: הארגז ממשיך להחליק אחרי שהחוט רפוי',
    table: `${s.m1} kg`,
    hanging: `${s.m2} kg`,
    duration: dt,
    acceleration: s.a!,
    load,
    alone: { speed: s.v!, string },
  })

/* ---------- שלבים במפה ---------- */

const headwind = chained({
  subtopicId: 'newton-4',
  id: 'newton-4-headwind',
  difficulty: 'medium',
  title: 'מזחלת הציוד',
  event: 'בקטע הקפוא מושכים את הציוד על מזחלת. הדרך חלקה כמעט לגמרי, ואז מתחילה רוח נגדית.',
  win: 'המזחלת נעצרה ברכות ליד השיירה, והציוד במקומו.',
  fail: 'המזחלת החליקה למקום אחר, וצריך לגרור אותה בחזרה.',
  numbers: (rng) => ({ m: pick(rng, [20, 25, 40, 50]), F: pick(rng, [40, 50, 80, 100]), t1: pick(rng, [3, 4, 5]), t2: pick(rng, [4, 5, 10]), B: pick(rng, [20, 25, 40, 50]) }),
  start: (n) => start('force', [sled], 'מזחלת נמצאת על קרח אופקי חלק.', { m: n.m, F: n.F }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t1 }, asks: ['a', 'v'], hint: 'אין חיכוך, ולכן הכוח השקול הוא הכוח המושך. ממנו מוצאים תאוצה, וממנה מהירות.' },
    { level: 2, change: to('F', { F: 0 }), end: { id: 'time', value: n.t2 }, asks: ['dx'], uses: ['0:v'], hint: 'אין כוח אופקי, ולכן המהירות לא משתנה.' },
    { level: 3, change: to('B', { B: n.B }), end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], uses: ['0:v'], hint: 'עכשיו הכוח השקול הוא הכוח הנגדי, והוא מאט. המהירות בסוף היא 0.' },
  ],
})

const iceRoad = chained({
  subtopicId: 'newton-8',
  id: 'newton-8-ice-road',
  difficulty: 'hard',
  title: 'עפר, קרח ושוב עפר',
  event: 'ארגז התרופות נתקע בשביל. דוחפים אותו על העפר, ובהמשך השביל קפוא. כשהוא חוזר לעפר, כולם כבר עייפים.',
  win: 'הארגז נעצר בדיוק ליד המזחלת, ואף בקבוקון לא נשבר.',
  fail: 'הארגז נעצר רחוק מהמזחלת, וצריך לדחוף אותו שוב.',
  numbers: (rng) => ({ m: pick(rng, [10, 20, 25]), k: pick(rng, [0.2, 0.3, 0.4]), F: pick(rng, [60, 80, 100, 120, 150]), t1: pick(rng, [2, 3, 4]), t2: pick(rng, [1, 2, 3]), r: pick(rng, [0.4, 0.5]) }),
  start: (n) => start('force', [crate], 'דוחפים ארגז על שביל אופקי, שחלק ממנו קפוא.', { m: n.m, F: n.F, mus: n.k + 0.1, mu: n.k }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t1 }, asks: ['f', 'a', 'v'], hint: 'הכוח גדול מהחיכוך הסטטי המרבי, ולכן הארגז נע והחיכוך קינטי. מחסירים אותו מהכוח.' },
    { level: 3, change: to('surface', { mus: 0, mu: 0 }), end: { id: 'time', value: n.t2 }, asks: ['a', 'v'], uses: ['0:v'], hint: 'על משטח חלק נשאר רק הכוח הדוחף. המהירות ממשיכה מהסוף של הקטע הקודם.' },
    { level: 4, change: to('F', { F: 0 }), end: { id: 'time', value: 2 }, words: { text: 'הארגז עדיין על הקרח. מה קורה למהירות שלו אחרי שהפסיקו לדחוף?', options: ['היא קטנה עד שהוא נעצר.', 'היא מתאפסת מיד.', 'היא לא משתנה.'], right: 2 }, hint: 'אילו כוחות אופקיים פועלים עליו עכשיו?' },
    { level: 4, change: to('surface', { mus: n.r + 0.1, mu: n.r }), end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], uses: ['1:v'], hint: 'רק החיכוך הקינטי פועל לאורך השביל, ולכן התאוטה לא תלויה במסה.' },
  ],
})

const hillToYard = chained({
  subtopicId: 'newton-9',
  id: 'newton-9-yard',
  difficulty: 'medium',
  title: 'מהגבעה לחצר',
  event: 'הכפר למטה, והמזחלת עם האוכל למעלה. משחררים אותה בגבעה המושלגת, והיא צריכה להיעצר בחצר ולא בקיר.',
  win: 'המזחלת נעצרה באמצע החצר. הילדים כבר פורקים ממנה לחם.',
  fail: 'המזחלת לא נעצרה איפה שחשבתם. מזל שהיה שם ערמת שלג.',
  numbers: (rng) => ({ m: pick(rng, [20, 30, 40]), d: pick(rng, [6.4, 10, 14.4, 22.5, 40]), k: pick(rng, [0.2, 0.25, 0.4, 0.5]) }),
  start: (n) => start('slope', [sled], 'מזחלת משוחררת בראש מדרון חלק. הכיוון החיובי הוא במורד המדרון.', { m: n.m, angle: 30 }),
  sections: (n) => [
    { level: 2, end: { id: 'dist', value: n.d }, asks: ['a', 'v'], hint: 'במדרון חלק התאוצה היא g כפול סינוס הזווית. מהתאוצה ומהדרך מוצאים את המהירות.' },
    { level: 3, change: to('flat', { mus: n.k + 0.1, mu: n.k }), end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], uses: ['0:v'], hint: 'על המשטח האופקי פועל רק החיכוך הקינטי, והוא מאט עד לעצירה.' },
  ],
})

const lostCart = chained({
  subtopicId: 'newton-7',
  id: 'newton-7-lost-cart',
  difficulty: 'medium',
  title: 'העגלה שהתנתקה',
  event: 'שתי עגלות עם קמח קשורות זו לזו, ומושכים אותן אל המאפייה. החוט ביניהן כבר ראה ימים טובים יותר.',
  win: 'ידעתם כמה העגלה האחורית נשארה מאחור, ואספתם אותה לפני כולם.',
  fail: 'חיפשתם את העגלה האחורית במקום הלא נכון. הלחם יתעכב.',
  numbers: (rng) => ({ m1: pick(rng, [20, 30, 40]), m2: pick(rng, [10, 20, 30]), F: pick(rng, [60, 80, 100, 120, 150]), t1: pick(rng, [2, 3, 4]), t2: pick(rng, [2, 3, 4]) }),
  start: (n) => start('rope', [{ text: 'עגלה הקדמית', gender: 'f' }, { text: 'עגלה האחורית', gender: 'f' }], 'שתי עגלות קשורות בחוט על משטח אופקי. כוח אופקי מושך את העגלה הקדמית.', { m1: n.m1, m2: n.m2, F: n.F }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t1 }, asks: ['a', 'T', 'v'], hint: 'לשתי העגלות אותה תאוצה, ולכן מתייחסים אליהן כאל גוף אחד. את המתיחות מוצאים מהעגלה האחורית לבדה.' },
    { level: 3, change: to('cut'), end: { id: 'time', value: n.t2 }, asks: ['a', 'gap'], uses: ['0:v'], hint: 'עכשיו הכוח מושך רק את הקדמית. האחורית ממשיכה במהירות קבועה.' },
  ],
})

const sackDown = chained({
  subtopicId: 'newton-13',
  id: 'newton-13-sack',
  difficulty: 'medium',
  title: 'מורידים שק מהעלייה',
  event: 'השק האחרון נמצא בעליית הגג של המרפאה. מורידים אותו בחבל, וארגז כבד על הרצפה למעלה מאט אותו.',
  win: 'השק ירד לאט ונחת בשלום. גם הארגז נעצר בזמן.',
  fail: 'השק ירד מהר מדי. התרופות שלמות, אבל כולם נבהלו.',
  numbers: (rng) => ({ m1: pick(rng, [4, 5, 6, 8, 12]), m2: pick(rng, [2, 3, 4, 5, 8]), k: pick(rng, [0.2, 0.25, 0.4, 0.5]), h: pick(rng, [1, 1.6, 2, 2.5, 4]) }),
  start: (n) => start('pulley', [crate, sack], 'ארגז מונח על רצפה אופקית, וקשור בחוט שעובר על גלגלת לשק תלוי.', { m1: n.m1, m2: n.m2, mus: n.k + 0.05, mu: n.k, h: n.h }),
  sections: () => [
    { level: 2, end: { id: 'floor', value: 0 }, asks: ['a', 'T'], hint: 'משקל השק מניע את שני הגופים, והחיכוך על הארגז מתנגד. את המתיחות מוצאים מהשק לבדו.' },
    { level: 3, note: 'השק כבר על הרצפה, והחוט רפוי.', end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], uses: ['0:a'], hint: 'קודם מצאו את מהירות הארגז ברגע שהשק הגיע לרצפה. אחר כך רק החיכוך פועל עליו ומאט אותו.' },
  ],
  scene: (_, at, solved) => (at === 1 ? alone('loose', 'sack')(solved) : undefined),
})

export const forceStages = [headwind, iceRoad, hillToYard, lostCart, sackDown]

/* ---------- לתרגול בלבד ---------- */

const twoPulls = chained({
  subtopicId: 'newton-1',
  id: 'newton-1-chain',
  difficulty: 'medium',
  numbers: (rng) => {
    const [a, b] = pick(rng, [[30, 40], [60, 80], [50, 120], [90, 120], [80, 150]] as const)
    return { a, b, c: pick(rng, [a, a + b, 2 * a]) }
  },
  start: (n) => start('net', [crate], 'שני כוחות פועלים על ארגז, במישור אחד.', { r1: n.a, d1: 0, r2: n.b, d2: 90 }),
  sections: (n) => [
    { level: 2, asks: ['R'], hint: 'הכוחות מאונכים זה לזה, ולכן משתמשים במשפט פיתגורס.' },
    { level: 3, change: to('set3', { r3: n.c, d3: 180 }), asks: ['Rx', 'eq'], hint: 'הכוח החדש הפוך לכוח הראשון. מחברים קודם בכל ציר לחוד.' },
  ],
})

const lifted = chained({
  subtopicId: 'newton-2',
  id: 'newton-2-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ m: pick(rng, [15, 20, 25, 30]), F: pick(rng, [20, 40, 60]), G: pick(rng, [80, 100]) }),
  start: (n) => start('force', [crate], 'ארגז נמצא במנוחה על משטח אופקי. מושכים אותו בחבל נטוי.', { m: n.m, F: n.F, angle: 30, mus: 0.9, mu: 0.8 }),
  sections: (n) => [
    { level: 2, asks: ['W', 'N'], hint: 'הרכיב האנכי של המשיכה עוזר להחזיק את הארגז, ולכן הנורמל קטן מהמשקל.' },
    { level: 2, words: { text: 'למה כוח הכובד והכוח הנורמלי כאן לא שווים בגודלם?', options: ['כי יש חיכוך.', 'כי גם למשיכה יש רכיב אנכי.', 'כי הם תמיד שונים.'], right: 1 }, hint: 'ציירו את כל הכוחות האנכיים.' },
    { level: 3, change: to('F', { F: n.G }), asks: ['N'], uses: ['0:W'], hint: 'מחשבים מחדש את הרכיב האנכי, F כפול סינוס הזווית.' },
  ],
})

const steadyPush = chained({
  subtopicId: 'newton-3',
  id: 'newton-3-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ m: pick(rng, [10, 20, 30]), k: pick(rng, [0.2, 0.4, 0.5]), v: pick(rng, [2, 4, 5, 6, 8]) }),
  start: (n) => start('force', [crate], 'דוחפים ארגז שכבר נע על משטח אופקי.', { m: n.m, F: n.m * G * n.k, mus: n.k, mu: n.k, v0: n.v }),
  sections: () => [
    { level: 2, end: { id: 'time', value: 2 }, asks: ['f'], hint: 'הארגז נע, ולכן החיכוך קינטי.' },
    { level: 2, uses: ['0:f'], words: { text: 'משווים בין הכוח הדוחף לכוח החיכוך. איך הארגז נע?', options: ['במהירות קבועה, כי הכוח השקול הוא אפס.', 'הוא מאיץ, כי דוחפים אותו.', 'הוא מאט, כי יש חיכוך.'], right: 0 }, hint: 'לפי החוק הראשון, מה קורה לגוף שהכוח השקול עליו הוא אפס?' },
    { level: 3, change: to('F', { F: 0 }), end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], hint: 'עכשיו נשאר רק החיכוך, והוא מאט את הארגז עד לעצירה.' },
  ],
})

const heavier = chained({
  subtopicId: 'newton-4',
  id: 'newton-4-chain',
  difficulty: 'hard',
  numbers: (rng) => ({ m: pick(rng, [4, 5, 8, 10]), F: pick(rng, [20, 30, 40, 60]), B: pick(rng, [10, 15, 20]), t: pick(rng, [2, 3, 4]) }),
  start: (n) => start('force', [crate], 'שני כוחות מנוגדים פועלים על ארגז שנמצא על משטח חלק.', { m: n.m, F: n.F, B: n.B }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t }, asks: ['sum', 'a', 'v'], hint: 'הכוח השקול הוא ההפרש בין הכוחות.' },
    { level: 4, whatif: { how: 'times', key: 'm', value: 2, ask: 'a' }, hint: 'אותו כוח שקול פועל על מסה גדולה פי 2.' },
    { level: 4, change: to('F', { F: 0 }), end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], uses: ['0:v'], hint: 'נשאר רק הכוח הנגדי. הוא מאט את הארגז עד שמהירותו 0.' },
  ],
})

const liftRide = chained({
  subtopicId: 'newton-5',
  id: 'newton-5-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ m: pick(rng, [50, 60, 70, 80]), a: pick(rng, [1, 1.5, 2]), t: pick(rng, [2, 3, 4]), b: pick(rng, [1, 2, 3]) }),
  start: (n) => start('lift', [person, lift], 'אדם עומד על מאזניים בתוך מעלית. הכיוון החיובי הוא כלפי מעלה.', { m: n.m, a: n.a }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t }, asks: ['N'], hint: 'המעלית מאיצה כלפי מעלה, ולכן הנורמל גדול מהמשקל.' },
    { level: 2, change: to('steady'), end: { id: 'time', value: 5 }, words: { text: 'המעלית נעה במהירות קבועה. האם המאזניים מראים יותר ממשקלו של האדם, פחות ממנו, או בדיוק את משקלו?', options: ['יותר.', 'פחות.', 'בדיוק את משקלו.'], right: 2 }, hint: 'מהי התאוצה כשהמהירות קבועה?' },
    { level: 3, change: to('brake', { a: n.b }), end: { id: 'stop', value: 0 }, asks: ['N', 'dt'], hint: 'המעלית עולה ומאטה, ולכן התאוצה כלפי מטה והנורמל קטן מהמשקל.' },
  ],
})

const pairOfForces = chained({
  subtopicId: 'newton-6',
  id: 'newton-6-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ m1: pick(rng, [2, 4, 5]), m2: pick(rng, [6, 8, 10, 15]), F: pick(rng, [20, 30, 40]) }),
  start: (n) => start('stack', [crate, board], 'ארגז מונח על קרש, והקרש מונח על רצפה אופקית חלקה. מושכים את הקרש.', { m1: n.m1, m2: n.m2, mus: 0.6, mu: 0.5, F: n.F }),
  sections: () => [
    { level: 2, end: { id: 'time', value: 1 }, asks: ['1a', 'f'], hint: 'הגופים נעים יחד. רק החיכוך מאיץ את הארגז, ולכן הוא שווה למסה שלו כפול התאוצה.' },
    { level: 3, uses: ['0:f'], words: { text: 'הקרש מפעיל על הארגז את כוח החיכוך שמצאתם. איזה כוח חיכוך מפעיל הארגז על הקרש?', options: ['גדול יותר, באותו כיוון.', 'שווה בגודלו, בכיוון ההפוך.', 'קטן יותר, בכיוון ההפוך.', 'הוא לא מפעיל כוח.'], right: 1 }, hint: 'החוק השלישי: פעולה ותגובה.' },
    { level: 3, end: { id: 'time', value: 2 }, asks: ['2v'], uses: ['0:1a'], hint: 'לשני הגופים אותה תאוצה. הזמן נמדד מתחילת התנועה, ולא רק מהסעיף הזה.' },
  ],
})

const stubborn = chained({
  subtopicId: 'newton-10',
  id: 'newton-10-chain',
  difficulty: 'medium',
  numbers: (rng) => {
    const [m, s] = [pick(rng, [10, 20, 40]), pick(rng, [0.4, 0.5, 0.6])]
    const max = m * s * 10
    return { m, s, F: pick(rng, [0.25, 0.5, 0.75, 0.9]) * max, P: max + pick(rng, [10, 20, 30, 40]) }
  },
  start: (n) => start('force', [crate], 'דוחפים ארגז שנמצא במנוחה על רצפה אופקית.', { m: n.m, F: n.F, mus: n.s, mu: Number((n.s - 0.1).toFixed(1)) }),
  sections: (n) => [
    { level: 2, asks: ['fmax', 'f'], hint: 'משווים את הכוח הדוחף לחיכוך הסטטי המרבי. אם הארגז לא זז, החיכוך שווה בדיוק לכוח הדוחף.' },
    { level: 3, change: to('F', { F: n.P }), asks: ['f', 'a'], uses: ['0:fmax'], hint: 'עכשיו הכוח גדול מהמרבי. הארגז זז, והחיכוך נעשה קינטי.' },
  ],
})

const limitAndSlip = chained({
  subtopicId: 'newton-11',
  id: 'newton-11-chain',
  difficulty: 'hard',
  numbers: (rng) => {
    const n = { m1: pick(rng, [2, 4, 5]), m2: pick(rng, [6, 8, 10]), k: pick(rng, [0.2, 0.3, 0.4]) }
    const max = (n.m1 + n.m2) * (n.k + 0.1) * 10
    return { ...n, F: pick(rng, [12, 15, 18, 20, 24, 30, 36].filter((F) => F < 0.9 * max)), P: pick(rng, [60, 70, 80, 90, 100, 120].filter((F) => F > max)) }
  },
  start: (n) => start('stack', [crate, board], 'ארגז מונח על קרש, והקרש מונח על רצפה אופקית חלקה. מושכים את הקרש.', { m1: n.m1, m2: n.m2, mus: Number((n.k + 0.1).toFixed(1)), mu: n.k, F: n.F }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: 1 }, asks: ['Fmax', '1a'], hint: 'רק החיכוך הסטטי מאיץ את הארגז. הערך המרבי שלו קובע את התאוצה המשותפת המרבית.' },
    { level: 4, change: to('F', { F: n.P }), end: { id: 'time', value: 1 }, asks: ['1a', '2a', 'slid'], uses: ['0:Fmax'], hint: 'הכוח גדול מהמרבי, ולכן יש החלקה והחיכוך קינטי. כותבים את החוק השני לכל גוף לחוד.' },
  ],
})

const letGo = chained({
  subtopicId: 'newton-12',
  id: 'newton-12-chain',
  difficulty: 'hard',
  numbers: (rng) => ({ m: pick(rng, [4, 5, 8, 10]), p: pick(rng, [1, 2, 3, 5]), t: pick(rng, [2, 3, 4]) }),
  start: (n) => start('slope', [crate], 'מושכים ארגז במעלה מדרון חלק. הכיוון החיובי הוא במורד המדרון.', { m: n.m, angle: 30, F: n.m * (5 + n.p) }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t }, asks: ['Wx', 'a', 'v'], hint: 'לאורך המדרון פועלים רק רכיב הכובד והכוח המושך, בכיוונים הפוכים. הארגז מאיץ במעלה, ולכן לפי הכיוון שנבחר התאוצה והמהירות שליליות.' },
    { level: 4, change: to('F', { F: 0 }), end: { id: 'stop', value: 0 }, asks: ['a', 'dt'], uses: ['0:v'], hint: 'נשאר רק רכיב הכובד. הארגז ממשיך לעלות ומאט, עד שמהירותו 0 לרגע.' },
  ],
})

const machine = chained({
  subtopicId: 'newton-7',
  id: 'newton-7-chain',
  difficulty: 'hard',
  numbers: (rng) => {
    const [m1, m2] = pick(rng, [[6, 4], [3, 2], [9, 6], [7, 3], [3, 1], [6, 2]] as const)
    return { m1, m2, h: pick(rng, [1, 1.6, 2.5, 4, 5]) }
  },
  start: (n) => start('atwood', [{ text: 'משקולת הימנית', gender: 'f' }, { text: 'משקולת השמאלית', gender: 'f' }], 'שתי משקולות תלויות משני צידי גלגלת, וקשורות ביניהן בחוט.', { m1: n.m1, m2: n.m2, h1: n.h }),
  sections: () => [
    { level: 3, end: { id: 'floor', value: 0 }, asks: ['1a', 'T', '1v'], hint: 'הפרש המשקלים מניע את שתי המסות. את המתיחות מוצאים ממשקולת אחת לבדה, ואת המהירות מהתאוצה ומהגובה.' },
    { level: 4, end: { id: 'peak', value: 0 }, asks: ['2x'], uses: ['0:1v'], hint: 'החוט רפוי, והמשקולת הקלה ממשיכה לעלות כמו גוף שנזרק כלפי מעלה.' },
  ],
})

const snapped = chained({
  subtopicId: 'newton-13',
  id: 'newton-13-chain',
  difficulty: 'hard',
  numbers: (rng) => ({ m1: pick(rng, [2, 3, 4, 6]), m2: pick(rng, [1, 2, 4]), k: pick(rng, [0.2, 0.25, 0.4, 0.5]), t: pick(rng, [0.5, 1, 2]) }),
  start: (n) => start('pulley', [crate, weight], 'ארגז מונח על שולחן אופקי, וקשור בחוט שעובר על גלגלת למשקולת תלויה.', { m1: n.m1, m2: n.m2, mus: n.k + 0.05, mu: n.k, h: 20 }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t }, asks: ['a', 'T', 'v'], hint: 'משקל המשקולת פחות החיכוך מניע את שתי המסות יחד.' },
    { level: 4, change: to('cut'), end: { id: 'stop', value: 0 }, asks: ['dt', 'dx'], uses: ['0:v'], hint: 'אחרי שהחוט נקרע, רק החיכוך פועל על הארגז לאורך השולחן.' },
  ],
  scene: (_, at, solved) => (at === 1 ? alone('cut', 'weight')(solved) : undefined),
})

export const forceChains = [twoPulls, lifted, steadyPush, heavier, liftRide, pairOfForces, stubborn, limitAndSlip, letGo, machine, snapped]
