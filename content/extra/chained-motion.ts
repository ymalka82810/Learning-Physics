import { moveScene } from '../../src/engine/scenes'
import { pick } from '../../src/questions/random'
import { along } from '../decor'
import { BODY, chained, start, to } from './chained'

/*
 * שאלות מתגלגלות בתנועה ובנפילה. שאלה עם title היא גם שלב במפה, והעלילה כתובה רק ב־event.
 */

const { car, truck, bus, train, motorcycle, runner, ball, stone, sack } = BODY

/* ---------- שלבים במפה ---------- */

const refuel = chained({
  subtopicId: 'velocity-2',
  id: 'velocity-2-refuel',
  difficulty: 'medium',
  title: 'עוצרים לתדלק',
  event: 'לפני העלייה להר ממלאים דלק. בכפר שואלים מתי תגיעו, ואתם צריכים לדעת כמה העצירה עולה לכם.',
  win: 'המכל מלא, ולכפר נמסרה שעת הגעה נכונה.',
  fail: 'שכחתם שהזמן עובר גם בתחנת הדלק. בכפר חיכו לכם מוקדם מדי.',
  numbers: (rng) => ({ v: pick(rng, [12, 15, 20, 24]), t1: pick(rng, [60, 80, 100]), t2: pick(rng, [20, 40, 50, 60]), u: pick(rng, [10, 16, 18, 25]), t3: pick(rng, [40, 50, 60, 80]) }),
  start: (n) => start('line', [truck], 'משאית נוסעת בכביש ישר, ועוצרת בדרך בתחנת דלק.', { v0: n.v }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t1 }, asks: ['dx'], hint: 'במהירות קבועה ההעתק הוא המהירות כפול הזמן.' },
    { level: 2, change: to('setv', { v: 0 }), end: { id: 'time', value: n.t2 }, asks: ['avgAll'], uses: ['0:dx'], hint: 'גם זמן ההמתנה נספר. מחלקים את כל ההעתק בכל הזמן.' },
    { level: 3, change: to('setv', { v: n.u }), end: { id: 'time', value: n.t3 }, asks: ['dxAll', 'avgAll'], uses: ['0:dx'], hint: 'מחברים את ההעתקים של שני קטעי הנסיעה, ומחלקים בזמן של שלושת הקטעים.' },
  ],
  // התחנה בסוף הקטע הראשון, ומשם יוצאים
  place: (_, at) => ({ decor: along(['pump', at === 0 ? 100000 : 0]) }),

})

const escort = chained({
  subtopicId: 'velocity-4',
  id: 'velocity-4-escort',
  difficulty: 'medium',
  title: 'רכב הליווי',
  event: 'המשאית כבר בדרך, ורכב הליווי יצא אחריה עם המפות. צריך לדעת איפה הוא ישיג אתכם.',
  win: 'רכב הליווי השיג אתכם בדיוק במקום שחישבתם, והמפות אצלכם.',
  fail: 'חיכיתם לרכב הליווי במקום הלא נכון, והמשכתם בלי מפות.',
  numbers: (rng) => ({ v1: pick(rng, [22, 24, 25, 28, 30]), v2: pick(rng, [14, 15, 16, 18, 20]), d: pick(rng, [100, 150, 200, 240, 300]), t: pick(rng, [5, 10, 15, 20]) }),
  start: (n) => start('meet', [{ text: 'רכב', gender: 'm' }, truck], 'רכב נוסע בכביש ישר, ולפניו, באותו כיוון, נוסעת משאית.', { v1: n.v1, x2: n.d, v2: n.v2 }),
  sections: (n) => [
    { level: 2, end: { id: 'meet', value: 0 }, asks: ['dt', '1x'], hint: 'במפגש לשניהם אותו מיקום. כתבו את המיקום של כל אחד כתלות בזמן, והשוו.' },
    { level: 3, end: { id: 'time', value: n.t }, asks: ['gap', '2x'], uses: ['0:1x'], hint: 'מהמפגש שניהם ממשיכים מאותו מיקום. בכל שנייה המרחק גדל בהפרש המהירויות.' },
  ],
})

const gust = chained({
  subtopicId: 'velocity-5',
  id: 'velocity-5-gust',
  difficulty: 'medium',
  title: 'בין הענפים',
  event: 'הרוח מפילה ענפים על הכביש. המשאית יוצאת מהמחסה, מאטה ליד ענף גדול, ואז ממהרת הלאה.',
  win: 'עברתם בין הענפים בלי שריטה אחת.',
  fail: 'המהירות לא הייתה מה שחשבתם, והמשאית נשרטה מענף.',
  numbers: (rng) => ({ a: pick(rng, [1.5, 2, 2.5, 3]), t1: pick(rng, [6, 8, 10]), b: pick(rng, [2, 3, 4]), t2: pick(rng, [2, 3, 4]), c: pick(rng, [1, 1.5, 2, 2.5]), v: pick(rng, [18, 20, 22, 24, 25]) }),
  start: (n) => start('line', [truck], 'משאית יוצאת לדרך בכביש ישר.', { a: n.a }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t1 }, asks: ['v'], hint: 'התאוצה אומרת בכמה המהירות גדלה בכל שנייה.' },
    { level: 2, change: to('brake', { a: n.b }), end: { id: 'time', value: n.t2 }, asks: ['v'], uses: ['0:v'], hint: 'בתאוטה המהירות קטנה. מתחילים מהמהירות שבסוף הסעיף הקודם.' },
    { level: 3, change: to('accel', { a: n.c }), end: { id: 'speed', value: n.v }, asks: ['dt', 't'], uses: ['1:v'], hint: 'הזמן הוא השינוי במהירות חלקי התאוצה. השינוי נמדד מהמהירות שבתחילת הסעיף הזה.' },
  ],
  place: (_, at) => (at === 1 ? { decor: along(['fallen', 100000]), ahead: true } : {}),

})

const tachograph = chained({
  subtopicId: 'velocity-6',
  id: 'velocity-6-tachograph',
  difficulty: 'medium',
  title: 'הגרף של המשאית',
  event: 'מכשיר במשאית רושם את המהירות. לפי הגרף בודקים אם נהגתם בזהירות בסערה, וכמה כביש כבר עברתם.',
  win: 'קראתם את הגרף נכון, והמוקד יודע איפה אתם.',
  fail: 'הגרף נקרא לא נכון, והמוקד מחפש אתכם בקילומטר אחר.',
  numbers: (rng) => ({ v0: pick(rng, [4, 5, 6, 8]), v: pick(rng, [14, 15, 16, 18, 20]), t1: pick(rng, [4, 5, 8]), t2: pick(rng, [5, 6, 10]), t3: pick(rng, [4, 5]) }),
  start: (n) =>
    start('graph', [truck], 'לפניכם גרף המהירות של משאית כתלות בזמן.', {}, [
      { t: 0, v: n.v0 },
      { t: n.t1, v: n.v },
      { t: n.t1 + n.t2, v: n.v },
      { t: n.t1 + n.t2 + n.t3, v: 0 },
    ]),
  sections: (n) => [
    { level: 2, end: { id: 'atTime', value: n.t1 }, asks: ['a'], hint: 'התאוצה היא שיפוע הגרף: השינוי במהירות חלקי הזמן.' },
    { level: 2, end: { id: 'atTime', value: n.t1 + n.t2 }, words: { text: `בין ${n.t1} s ל־${n.t1 + n.t2} s הגרף אופקי. איך המשאית נעה?`, options: ['היא עומדת במקום.', 'היא נוסעת במהירות קבועה.', 'היא נוסעת בתאוצה קבועה.'], right: 1 }, hint: 'הציר האנכי הוא המהירות, ולא המיקום.' },
    { level: 3, end: { id: 'atTime', value: n.t1 + n.t2 + n.t3 }, asks: ['path', 'avgAll'], hint: 'הדרך היא כל השטח שמתחת לגרף: טרפז, מלבן ומשולש.' },
  ],
})

const beforeBridge = chained({
  subtopicId: 'velocity-7',
  id: 'velocity-7-bridge',
  difficulty: 'hard',
  title: 'לעצור לפני הגשר',
  event: 'הגשם חזק, ואי אפשר לדעת אם הגשר יציב. המשאית צריכה להתקרב אליו ולעצור בזמן.',
  win: 'המשאית נעצרה לפני הגשר, ואפשר לבדוק אותו ברגל.',
  fail: 'המשאית נעצרה במקום אחר מזה שחישבתם. ליד גשר רעוע זה מסוכן.',
  numbers: (rng) => ({ a: pick(rng, [1.5, 2, 2.5, 3]), t1: pick(rng, [4, 6, 8, 10]), t2: pick(rng, [5, 10, 12]), b: pick(rng, [2, 2.5, 4, 5]) }),
  start: (n) => start('line', [truck], 'משאית נוסעת לעבר גשר בכביש ישר.', { a: n.a }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t1 }, asks: ['v', 'dx'], hint: 'המשאית יוצאת ממנוחה. בנוסחת ההעתק יש זמן בריבוע, חלקי 2.' },
    { level: 3, change: to('steady'), end: { id: 'time', value: n.t2 }, asks: ['x'], uses: ['0:v', '0:dx'], hint: 'במהירות קבועה מוסיפים למיקום את המהירות כפול הזמן.' },
    { level: 4, change: to('brake', { a: n.b }), end: { id: 'stop', value: 0 }, asks: ['dt', 'x', 'avgAll'], uses: ['0:v', '1:x'], hint: 'בעצירה המהירות היא 0. מוצאים את זמן הבלימה, ואז את ההעתק ואת כל הזמן מתחילת התנועה.' },
  ],
  place: (_, at) => (at === 2 ? { decor: along(['bridge', 100000]), ahead: true } : {}),

})

const watchtower = chained({
  subtopicId: 'fall-1',
  id: 'fall-1-lookout',
  difficulty: 'medium',
  title: 'אבן מהמגדל',
  event: 'ממגדל התצפית רואים את הדרך להר. לפני שמורידים ממנו ציוד, מפילים אבן ובודקים כמה מהר נופל מה שנשמט מלמעלה.',
  win: 'עכשיו ברור לכולם למה את הציוד מורידים בחבל, ולא זורקים.',
  fail: 'האבן לא הגיעה כשחישבתם. הציוד נשאר בינתיים למעלה.',
  numbers: (rng) => {
    const [h, t1, t2] = pick(rng, [[45, 1, 2], [80, 1, 2], [80, 1, 3], [80, 2, 3], [125, 1, 2], [125, 1, 3], [125, 1, 4], [125, 2, 3], [125, 2, 4], [125, 3, 4]] as const)
    return { h, t1, t2 }
  },
  start: (n) => start('vertical', [stone], 'אבן ומגדל. התנגדות האוויר זניחה.', { h0: n.h }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t2 }, asks: ['list:v'], times: [n.t1, n.t2], hint: 'בנפילה חופשית המהירות גדלה בכל שנייה באותו מספר.' },
    { level: 3, end: { id: 'ground', value: 0 }, asks: ['t', 'v'], hint: 'מהגובה מוצאים את כל זמן הנפילה, וממנו את המהירות בפגיעה.' },
  ],
  place: () => ({ from: 'tower' }),

})

const cliffToss = chained({
  subtopicId: 'fall-3',
  id: 'fall-3-cliff-sack',
  difficulty: 'hard',
  title: 'השק מהמצוק',
  event: 'הסערה סחפה את השביל אל המחסן שעל המצוק. במקום לרדת, השומר זורק אליכם משם שק עם חבלים.',
  win: 'השק נחת לידכם, והחבלים יבשים.',
  fail: 'עמדתם במקום הלא נכון, והשק נחת בשלולית.',
  numbers: (rng) => {
    const [v, h] = pick(rng, [[15, 20], [21, 20], [16, 45], [40, 45], [30, 80], [9, 80], [42, 80]] as const)
    return { v, h, t: pick(rng, h === 20 ? [1] : h === 45 ? [1, 2] : [1, 2, 3]) }
  },
  start: (n) => start('throw', [sack], 'משליכים שק מראש מצוק. התנגדות האוויר זניחה.', { h0: n.h, v0: n.v }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t }, asks: ['x', 'y'], hint: 'מפרידים בין הצירים: אופקית המהירות קבועה, ואנכית זו נפילה חופשית ממנוחה.' },
    { level: 4, end: { id: 'ground', value: 0 }, asks: ['t', 'x', 'v'], hint: 'זמן הנפילה נקבע רק מהגובה. את גודל המהירות מוצאים משני הרכיבים, לפי פיתגורס.' },
  ],
  place: () => ({ from: 'cliff' }),

})

export const motionStages = [refuel, escort, gust, tachograph, beforeBridge, watchtower, cliffToss]

/* ---------- לתרגול בלבד ---------- */

const convert = chained({
  subtopicId: 'units-1',
  id: 'units-1-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ d: pick(rng, [3, 6, 9, 12, 18, 27]), T: pick(rng, [5, 10, 15, 20]) }),
  start: (n) => start('units', [bus], 'אוטובוס עובר דרך ישרה במהירות קבועה.', { d: n.d, du: 1, T: n.T, tu: 1 }),
  sections: () => [
    { level: 2, asks: ['d-m', 'T-s'], hint: 'בקילומטר יש 1000 מטרים, ובדקה 60 שניות.' },
    { level: 3, asks: ['v', 'vh'], uses: ['0:d-m', '0:T-s'], hint: 'המהירות היא המרחק במטרים חלקי הזמן בשניות. כדי לעבור לקילומטרים בשעה כופלים ב־3.6.' },
  ],
  scene: (n) => moveScene({ who: 'bus', label: 'הדגמה: אוטובוס נוסע במהירות קבועה', duration: 6, meters: n.d * 1000, position: (t) => (n.d * 1000 * t) / 6, marks: false }),
})

const jog = chained({
  subtopicId: 'velocity-1',
  id: 'velocity-1-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ v: pick(rng, [4, 5, 6]), t1: pick(rng, [20, 30, 40]), u: pick(rng, [2, 3]), t2: pick(rng, [10, 15, 20]) }),
  start: (n) => start('line', [runner], 'רץ נע לאורך שביל ישר, ואז חוזר חלק מהדרך.', { v0: n.v }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: n.t1 }, asks: ['path'], hint: 'במהירות קבועה הדרך היא המהירות כפול הזמן.' },
    { level: 3, change: to('setv', { v: -n.u }), end: { id: 'time', value: n.t2 }, asks: ['path', 'dxAll'], uses: ['0:path'], hint: 'הדרך סופרת גם את החזרה. ההעתק הוא רק ההפרש בין הסוף להתחלה.' },
  ],
})

const twoSpeeds = chained({
  subtopicId: 'velocity-2',
  id: 'velocity-2-chain',
  difficulty: 'easy',
  numbers: (rng) => ({ v: pick(rng, [10, 15, 20]), t: pick(rng, [6, 8, 10, 20]), u: pick(rng, [5, 12, 25]), d: pick(rng, [100, 150, 300]) }),
  start: (n) => start('line', [motorcycle], 'אופנוע נוסע בכביש ישר.', { v0: n.v }),
  sections: (n) => [
    { level: 1, end: { id: 'time', value: n.t }, asks: ['dx'], hint: 'כופלים את המהירות בזמן.' },
    { level: 2, change: to('setv', { v: n.u }), end: { id: 'dist', value: n.d }, asks: ['dt', 'avgAll'], uses: ['0:dx'], hint: 'הזמן הוא המרחק חלקי המהירות החדשה. מהירות ממוצעת היא כל ההעתק חלקי כל הזמן.' },
  ],
})

const table = chained({
  subtopicId: 'velocity-3',
  id: 'velocity-3-chain',
  difficulty: 'medium',
  numbers: (rng) => {
    const v = pick(rng, [3, 4, 5, 6])
    return { x0: pick(rng, [5, 10, 15, 20]), v, x: pick(rng, [60, 80, 100, 110]) }
  },
  start: (n) => start('line', [runner], 'רץ נע לאורך מסלול ישר. מציירים את גרף המקום כתלות בזמן שלו.', { x0: n.x0, v0: n.v }),
  sections: (n) => [
    { level: 2, end: { id: 'time', value: 6 }, asks: ['list:x'], times: [2, 4, 6], hint: 'מתחילים מהמיקום ההתחלתי, ובכל שנייה מוסיפים את המהירות.' },
    { level: 2, words: { text: 'איך נראה גרף המקום כתלות בזמן של התנועה הזאת?', options: ['קו ישר עולה, שמתחיל בראשית הצירים.', 'קו ישר אופקי.', 'קו ישר עולה, שמתחיל מעל הראשית.'], right: 2 }, hint: 'הנקודה שבה הגרף מתחיל היא המיקום ברגע 0, והשיפוע הוא המהירות.' },
    { level: 3, end: { id: 'atPos', value: n.x }, asks: ['t'], hint: 'כמה מטרים הוא צריך לעבור מהמיקום ההתחלתי? מחלקים במהירות.' },
  ],
})

const meetHalf = chained({
  subtopicId: 'velocity-4',
  id: 'velocity-4-chain',
  difficulty: 'hard',
  numbers: (rng) => ({ v1: pick(rng, [15, 20, 25]), v2: pick(rng, [10, 15, 20]), d: pick(rng, [400, 500, 600, 700]), t: pick(rng, [5, 8, 10]) }),
  start: (n) => start('meet', [car, motorcycle], 'מכונית ואופנוע נוסעים זה לקראת זה בכביש ישר.', { v1: n.v1, x2: n.d, v2: -n.v2 }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t }, asks: ['1x', '2x', 'gap'], hint: 'האופנוע נע בכיוון השלילי, ולכן המיקום שלו קטן.' },
    { level: 4, change: to('1setv', { v: 0 }), end: { id: 'meet', value: 0 }, asks: ['dt', 't'], uses: ['0:gap'], hint: 'עכשיו רק האופנוע נע. הוא צריך לעבור את כל המרחק שנשאר ביניהם.' },
  ],
})

const pullAway = chained({
  subtopicId: 'velocity-5',
  id: 'velocity-5-chain',
  difficulty: 'easy',
  numbers: (rng) => ({ v0: pick(rng, [0, 4, 5, 6]), a: pick(rng, [2, 3, 4]), t: pick(rng, [3, 4, 5]), v: pick(rng, [24, 25, 28, 30]) }),
  start: (n) => start('line', [car], 'מכונית נוסעת בכביש ישר ומאיצה.', { v0: n.v0, a: n.a }),
  sections: (n) => [
    { level: 1, end: { id: 'time', value: n.t }, asks: ['v'], hint: 'כופלים את התאוצה בזמן, ומוסיפים את המהירות ההתחלתית.' },
    { level: 2, end: { id: 'speed', value: n.v }, asks: ['dt'], uses: ['0:v'], hint: 'כמה חסר למהירות? מחלקים בתאוצה.' },
  ],
})

const trainGraph = chained({
  subtopicId: 'velocity-6',
  id: 'velocity-6-chain',
  difficulty: 'easy',
  numbers: (rng) => ({ v: pick(rng, [10, 15, 20, 30]), t1: pick(rng, [5, 10]), t2: pick(rng, [10, 20]) }),
  start: (n) => start('graph', [train], 'לפניכם גרף המהירות של רכבת כתלות בזמן.', {}, [{ t: 0, v: 0 }, { t: n.t1, v: n.v }, { t: n.t1 + n.t2, v: n.v }]),
  sections: (n) => [
    { level: 1, end: { id: 'atTime', value: n.t1 }, asks: ['a'], hint: 'התאוצה היא שיפוע הגרף.' },
    { level: 2, end: { id: 'atTime', value: n.t1 + n.t2 }, asks: ['dx', 'dxAll'], hint: 'ההעתק הוא השטח שמתחת לגרף: משולש בקטע הראשון ומלבן בשני.' },
  ],
})

const start7 = chained({
  subtopicId: 'velocity-7',
  id: 'velocity-7-chain-easy',
  difficulty: 'easy',
  numbers: (rng) => ({ a: pick(rng, [1, 2, 3, 4]), t: pick(rng, [4, 5, 6]), t2: pick(rng, [5, 10]) }),
  start: (n) => start('line', [bus], 'אוטובוס יוצא מתחנה בכביש ישר.', { a: n.a }),
  sections: (n) => [
    { level: 1, end: { id: 'time', value: n.t }, asks: ['v'], hint: 'האוטובוס יוצא ממנוחה, ולכן המהירות היא התאוצה כפול הזמן.' },
    { level: 2, change: to('steady'), end: { id: 'time', value: n.t2 }, asks: ['dx'], uses: ['0:v'], hint: 'המהירות כבר לא משתנה, ולכן כופלים אותה בזמן.' },
  ],
  place: (_, at) => (at === 0 ? { decor: along(['station', 0]) } : {}),

})

const turnBack = chained({
  subtopicId: 'velocity-7',
  id: 'velocity-7-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ v: pick(rng, [12, 16, 20, 24]), b: pick(rng, [2, 4]), t: pick(rng, [1, 2, 3]) }),
  start: (n) => start('line', [train], 'רכבת מתקרבת לתחנה במסילה ישרה.', { v0: n.v }),
  sections: (n) => [
    { level: 2, change: to('brake', { a: n.b }), end: { id: 'time', value: n.t }, asks: ['v', 'dx'], mode: 'choice', other: true, hint: 'התאוטה מקטינה את המהירות. בנוסחת ההעתק התאוצה שלילית.' },
    { level: 3, end: { id: 'stop', value: 0 }, asks: ['t', 'path'], uses: ['0:v', '0:dx'], hint: 'הרכבת נעצרת כשמהירותה 0. חשבו מהמהירות שבתחילת הסעיף הזה.' },
  ],
  place: (_, at) => (at === 1 ? { decor: along(['station', 100000]) } : {}),

})

const drop = chained({
  subtopicId: 'fall-1',
  id: 'fall-1-chain',
  difficulty: 'easy',
  numbers: (rng) => ({ h: pick(rng, [50, 60, 80, 100]), t: pick(rng, [1, 2, 3]) }),
  start: (n) => start('vertical', [ball], 'עומדים במרפסת עם כדור. התנגדות האוויר זניחה.', { h0: n.h }),
  sections: (n) => [
    { level: 1, end: { id: 'time', value: n.t }, asks: ['v'], mode: 'choice', other: true, hint: 'הכדור נשמט ממנוחה, ובכל שנייה המהירות גדלה ב־g.' },
    { level: 2, words: { text: 'משמיטים במקומו כדור כבד פי 2, מאותו גובה. מה נכון, כשהתנגדות האוויר זניחה?', options: ['הוא מגיע לקרקע באותו זמן.', 'הוא מגיע לקרקע במחצית הזמן.', 'הוא מגיע לקרקע מאוחר יותר.'], right: 0 }, hint: 'האם המסה מופיעה בנוסחאות של נפילה חופשית?' },
    { level: 2, end: { id: 'time', value: 1 }, asks: ['y'], hint: 'מחשבים כמה ירד בכל הזמן מתחילת הנפילה, ומחסירים מהגובה ההתחלתי.' },
  ],
  place: () => ({ from: 'roof' }),

})

const upDown = chained({
  subtopicId: 'fall-2',
  id: 'fall-2-chain',
  difficulty: 'medium',
  numbers: (rng) => {
    const [h, v] = pick(rng, [[15, 10], [40, 10], [25, 20], [60, 20], [35, 30], [80, 30]] as const)
    return { h, v }
  },
  start: (n) => start('vertical', [ball], 'עומדים על גג בניין עם כדור. התנגדות האוויר זניחה.', { h0: n.h, v0: n.v }),
  sections: () => [
    { level: 2, end: { id: 'peak', value: 0 }, asks: ['dt', 'y'], hint: 'בשיא הגובה המהירות היא 0. את הגובה מוסיפים לגובה של הגג.' },
    { level: 3, end: { id: 'ground', value: 0 }, asks: ['dt', 'v'], uses: ['0:y'], hint: 'מהשיא זו נפילה חופשית ממנוחה.' },
  ],
  place: () => ({ from: 'roof' }),

})

const heights = chained({
  subtopicId: 'fall-2',
  id: 'fall-2-chain-hard',
  difficulty: 'hard',
  numbers: (rng) => ({ h: pick(rng, [15, 20, 25, 30, 35, 40, 50, 60, 70, 75, 80]), v: pick(rng, [5, 10, 15, 20, 25, 30]) }),
  start: (n) => start('vertical', [stone], 'עומדים בראש מגדל עם אבן. התנגדות האוויר זניחה.', { h0: n.h, v0: n.v }),
  sections: () => [
    { level: 3, end: { id: 'time', value: 2 }, asks: ['list:y'], times: [1, 2], hint: 'בנוסחת הגובה מציבים בכל פעם את הזמן מתחילת התנועה.' },
    { level: 4, words: { text: 'מהי תאוצת האבן ברגע שבו היא נמצאת בשיא הגובה?', options: ['אפס, כי היא לא זזה לרגע.', 'g, כלפי מטה.', 'g, כלפי מעלה.'], right: 1 }, hint: 'איזה כוח פועל על האבן בשיא הגובה? האם הוא נעלם שם?' },
    { level: 4, end: { id: 'ground', value: 0 }, asks: ['t', 'v'], hint: 'בפגיעה הגובה הוא 0. מתקבלת משוואה ריבועית בזמן, ולוקחים את הפתרון החיובי.' },
  ],
  place: () => ({ from: 'tower' }),

})

const doubled = chained({
  subtopicId: 'fall-3',
  id: 'fall-3-chain',
  difficulty: 'medium',
  numbers: (rng) => ({ h: pick(rng, [5, 20, 45, 80]), v: pick(rng, [4, 6, 8, 10, 12]) }),
  start: (n) => start('throw', [ball], 'עומדים בראש צוק עם כדור. התנגדות האוויר זניחה.', { h0: n.h, v0: n.v }),
  sections: () => [
    { level: 2, end: { id: 'ground', value: 0 }, asks: ['dt', 'x'], hint: 'זמן הנפילה נקבע מהגובה. את המרחק האופקי מוצאים במהירות קבועה.' },
    { level: 3, whatif: { how: 'times', key: 'speed', value: 2, ask: 'dt' }, hint: 'האם המהירות האופקית משפיעה על הנפילה?' },
    { level: 3, whatif: { how: 'times', key: 'speed', value: 2, ask: 'x' }, hint: 'זמן הנפילה לא משתנה. מה קורה למרחק כשהמהירות האופקית גדלה?' },
  ],
  place: () => ({ from: 'cliff' }),

})

export const motionPractice = [convert, jog, twoSpeeds, table, meetHalf, pullAway, trainGraph, start7, turnBack, drop, upDown, heights, doubled]
