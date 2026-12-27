import { pick } from '../../src/questions/random'
import { BODY, chained, start, to } from './chained'

/*
 * שאלות מתגלגלות בתנועה מעגלית, שמשלבות נושאים קודמים: דרך, העתק, מהירות ממוצעת, בלימה וכוחות.
 * תשובות עם π אינן עגולות, ולכן rounded.
 */

const { car, bus, motorcycle, runner, ball } = BODY
const scooter = { text: 'קטנוע', gender: 'm' } as const
const wagon = { text: 'קרון', gender: 'm' } as const

const lap = chained({
  subtopicId: 'circle-1',
  id: 'circle-1-half-lap',
  difficulty: 'medium',
  rounded: true,
  title: 'רבע מסלול',
  event: 'ביריד עורכים מרוץ סביב מסלול עגול. השופט רוצה לדעת כמה הרץ באמת התרחק מנקודת הזינוק.',
  win: 'ידעתם להבדיל בין הדרך להעתק, והשופט רשם תוצאה נכונה.',
  fail: 'רשמתם דרך במקום העתק, והשופט חיפש את הרץ במקום הלא נכון.',
  numbers: (rng) => ({ R: pick(rng, [10, 20, 30]), v: pick(rng, [4, 5, 6]) }),
  start: (n) => start('circle', [runner], 'רץ רץ במסלול עגול במהירות קבועה.', { R: n.R, v0: n.v }),
  sections: () => [
    { level: 2, end: { id: 'turns', value: 0.25 }, asks: ['s', 'disp'], hint: 'הדרך היא רבע מההיקף. ההעתק הוא הקו הישר מנקודת ההתחלה לנקודת הסוף.' },
    { level: 2, end: { id: 'turns', value: 0.25 }, asks: ['sAll', 'dispAll'], uses: ['0:s'], hint: 'אחרי חצי סיבוב הרץ נמצא בצד הנגדי, במרחק של קוטר.' },
    { level: 3, end: { id: 'turns', value: 0.5 }, words: { text: 'הרץ השלים סיבוב שלם מתחילת התנועה. מהו ההעתק שלו?', options: ['היקף המעגל', 'אפס', 'פעמיים הרדיוס'], right: 1 }, hint: 'איפה הוא נמצא ביחס לנקודה שממנה יצא?' },
  ],
})

const watch = chained({
  subtopicId: 'circle-1',
  id: 'circle-1-stopwatch',
  difficulty: 'hard',
  rounded: true,
  title: 'עם שעון עצר',
  event: 'מכונית צעצוע חשמלית מסיעה ילדים סביב המזרקה. אמא שלהם מודדת זמן ושואלת איפה הם.',
  win: 'אמרתם לה בדיוק כמה הם עברו וכמה התרחקו.',
  fail: 'אמא חיפשה את הילדים בצד הלא נכון של המזרקה.',
  numbers: (rng) => ({ R: pick(rng, [10, 20]), v: pick(rng, [2, 4, 5]), t: pick(rng, [3, 6, 8]), u: pick(rng, [6, 8, 10]) }),
  start: (n) => start('circle', [car], 'מכונית נוסעת במסלול עגול במהירות קבועה.', { R: n.R, v0: n.v }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t }, asks: ['s', 'angle'], hint: 'הדרך היא מהירות כפול זמן, והזווית ברדיאנים היא הדרך חלקי הרדיוס.' },
    { level: 3, end: { id: 'time', value: n.t }, asks: ['dispAll'], uses: ['0:s'], hint: 'חשבו את הזווית מתחילת התנועה, ואז את המיתר: 2R כפול סינוס חצי הזווית.' },
    { level: 4, change: to('setv', { v: n.u }), end: { id: 'turns', value: 0.5 }, asks: ['dt', 'avgVel'], hint: 'בחצי סיבוב ההעתק הוא קוטר, והדרך חצי היקף. מהירות ממוצעת לפי ההעתק היא ההעתק חלקי הזמן.' },
  ],
})

const spinUp = chained({
  subtopicId: 'circle-4',
  id: 'circle-4-spin-up',
  difficulty: 'hard',
  rounded: true,
  title: 'מתחילים להאיץ',
  event: 'אופנוען מופיע ביריד בתוך גדר עגולה. המנחה שואל את הקהל כמה מהר הוא יגיע.',
  win: 'הקהל מחא כפיים, גם לכם.',
  fail: 'האופנוען כבר עבר, ואתם עדיין מחשבים.',
  numbers: (rng) => ({ R: pick(rng, [16, 25, 36]), a: pick(rng, [1, 2, 3]), t1: pick(rng, [4, 5, 6]), t2: pick(rng, [2, 3]) }),
  start: (n) => start('circle', [motorcycle], 'אופנוע מתחיל לנוע ממנוחה במסלול עגול, בתאוצה משיקית קבועה.', { R: n.R, a: n.a }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t1 }, asks: ['v', 's'], hint: 'כמו בקו ישר ממנוחה: v = at, והדרך at²/2.' },
    { level: 3, end: { id: 'time', value: n.t2 }, asks: ['ar', 'total'], uses: ['0:v'], hint: 'התאוצה הצנטריפטלית היא v² חלקי R, והמשיקית מאונכת לה.' },
    { level: 4, end: { id: 'time', value: n.t2 }, asks: ['dispAll'], uses: ['0:s'], hint: 'מצאו את כל הדרך מתחילת התנועה, את הזווית, ואז את המיתר.' },
  ],
})

const stopRide = chained({
  subtopicId: 'circle-4',
  id: 'circle-4-full-ride',
  difficulty: 'challenge',
  rounded: true,
  title: 'כל הסיבוב',
  event: 'קרון קטן יוצא לסיבוב הדגמה סביב היריד: מאיץ, נוסע, ובולם. המפעיל צריך לדעת איפה הוא ייעצר.',
  win: 'הקרון נעצר בדיוק ליד התחנה שהכנתם.',
  fail: 'הנוסעים ירדו באמצע הדשא.',
  numbers: (rng) => ({ R: pick(rng, [20, 25, 30]), a: pick(rng, [1, 2]), t1: pick(rng, [4, 5, 6]), t2: pick(rng, [5, 8, 10]), b: pick(rng, [2, 4]) }),
  start: (n) => start('circle', [wagon], 'קרון מתחיל לנוע ממנוחה במסלול עגול.', { R: n.R, a: n.a }),
  sections: (n) => [
    { level: 3, end: { id: 'time', value: n.t1 }, asks: ['v', 's'], hint: 'תנועה ממנוחה בתאוצה קבועה.' },
    { level: 3, change: to('steady'), end: { id: 'time', value: n.t2 }, asks: ['sAll'], uses: ['0:v', '0:s'], hint: 'לדרך הקודמת מוסיפים מהירות כפול זמן.' },
    { level: 4, change: to('brake', { a: n.b }), end: { id: 'stop', value: 0 }, asks: ['dt', 'sAll', 'dispAll'], uses: ['0:v', '1:sAll'], hint: 'זמן הבלימה הוא v חלקי התאוטה. ההעתק הוא המיתר לפי כל הזווית מתחילת התנועה.' },
  ],
})

/** מקדם, רדיוס והמהירות המרבית שיוצאת מהם עגולה */
const GRIPS = [[0.5, 45, 15], [0.4, 100, 20], [0.5, 80, 20], [0.25, 90, 15]] as const

const limit = chained({
  subtopicId: 'circle-3',
  id: 'circle-3-speed-limit',
  difficulty: 'hard',
  rounded: true,
  title: 'עד איפה הצמיגים מחזיקים',
  event: 'בחניון היריד יש כיכר, ונהג ההסעות נוסע בה מהר יותר ויותר.',
  win: 'הזהרתם אותו בזמן, והנוסעים נשארו במקומות.',
  fail: 'הצמיגים צרחו, והאוטובוס סטה מהמסלול.',
  numbers: (rng) => {
    const [mu, R, top] = pick(rng, GRIPS)
    return { mu, R, top, v: pick(rng, [5, 10]), a: pick(rng, [1, 2, 2.5]) }
  },
  start: (n) => start('circle', [bus], 'אוטובוס נוסע בכיכר אופקית ומגביר את מהירותו בקצב קבוע.', { R: n.R, v0: n.v, a: n.a, mu: n.mu, m: 5000 }),
  sections: (n) => [
    { level: 3, asks: ['vmax'], hint: 'החיכוך הסטטי הוא שמפנה אל המרכז. המסה מצטמצמת.' },
    { level: 3, end: { id: 'speed', value: n.top }, asks: ['dt', 's'], uses: ['0:vmax'], hint: 'הזמן הוא השינוי במהירות חלקי התאוצה, והדרך לפי נוסחת ההעתק.' },
    { level: 4, end: { id: 'time', value: 0.5 }, asks: ['total'], hint: 'יש שתי תאוצות מאונכות: צנטריפטלית ומשיקית.' },
  ],
})

const tighter = chained({
  subtopicId: 'circle-2',
  id: 'circle-2-tighter',
  difficulty: 'medium',
  rounded: true,
  title: 'הסיבוב מתהדק',
  event: 'קו ההסעות ליריד משנה מסלול: הסיבוב החדש חד יותר. צריך לדעת אם הנוסעים ירגישו.',
  win: 'הנהג האט לפני הסיבוב, ואף תיק לא נפל.',
  fail: 'כל התיקים עברו לצד השני של האוטובוס.',
  numbers: (rng) => ({ R: pick(rng, [40, 50]), v: pick(rng, [12, 20]), m: pick(rng, [50, 60, 80]), r: pick(rng, [20, 25]) }),
  start: (n) => start('circle', [scooter], 'קטנוע נוסע בסיבוב אופקי במהירות קבועה.', { R: n.R, v0: n.v, m: n.m }),
  sections: (n) => [
    { level: 2, asks: ['ar', 'F'], hint: 'התאוצה היא v² חלקי R, והכוח הוא מסה כפול תאוצה.' },
    { level: 2, change: to('radius', { R: n.r }), asks: ['F'], hint: 'אותה מהירות, רדיוס קטן יותר.' },
    { level: 3, end: { id: 'turns', value: 0.5 }, asks: ['s', 'disp'], hint: 'בחצי סיבוב ההעתק הוא קוטר והדרך חצי היקף.' },
  ],
})

const shorter = chained({
  subtopicId: 'circle-2',
  id: 'circle-2-short-rope',
  difficulty: 'hard',
  rounded: true,
  title: 'מקצרים את החוט',
  event: 'בדוכן המשחקים מסובבים כדור קשור לחוט, ואז מקצרים את החוט.',
  win: 'ניחשתם נכון כמה מהר יסתובב, וזכיתם בפרס.',
  fail: 'הכדור פגע בכוסות לפני שהספקתם לחשב.',
  numbers: (rng) => ({ R: pick(rng, [1, 2]), v: pick(rng, [3, 4, 6]), m: pick(rng, [0.5, 1, 2]), t: pick(rng, [2, 3]) }),
  start: (n) => start('circle', [ball], 'כדור קשור בחוט ומסתובב על שולחן אופקי חלק במהירות קבועה.', { R: n.R, v0: n.v, m: n.m }),
  sections: (n) => [
    { level: 3, asks: ['w', 'F'], hint: 'המהירות הזוויתית היא v חלקי R. המתיחות היא m כפול v² חלקי R.' },
    { level: 3, change: to('radius', { R: n.R / 2 }), asks: ['T', 'F'], hint: 'המהירות לא משתנה, הרדיוס קטן בחצי.' },
    { level: 4, end: { id: 'time', value: n.t }, asks: ['s', 'disp'], hint: 'דרך היא מהירות כפול זמן. להעתק מחשבים את הזווית ואז את המיתר.' },
  ],
})

const coaster = chained({
  subtopicId: 'circle-5',
  id: 'circle-5-coaster',
  difficulty: 'hard',
  title: 'כל נקודה ברכבת ההרים',
  event: 'לפני שפותחים את רכבת ההרים בודקים את הכוח על הקרון בתחתית, בראש גבעה ובראש הלולאה.',
  win: 'הרכבת אושרה לנסיעה, ואתם ראשונים בתור.',
  fail: 'המפעיל לא חתם על האישור.',
  numbers: (rng) => ({ R: pick(rng, [10, 20]), m: pick(rng, [200, 300, 400]), u: pick(rng, [20, 30]), w: pick(rng, [5, 10]), t: pick(rng, [20, 30]) }),
  start: (n) => start('circle-vertical', [wagon], 'קרון נוסע במסלול של רכבת הרים, שכל קטעיו העגולים באותו רדיוס.', { R: n.R, v: n.u, m: n.m }),
  sections: (n) => [
    { level: 3, asks: ['Nbottom'], hint: 'בתחתית הנורמלי גדול מהמשקל.' },
    { level: 3, change: to('v', { v: n.w }), asks: ['Ncrest'], hint: 'בראש גבעה המשקל פונה אל המרכז, והנורמלי נגדו.' },
    { level: 4, change: to('v', { v: n.t }), asks: ['Ntop', 'vc'], hint: 'בראש לולאה גם המשקל וגם המסלול פונים אל המרכז.' },
  ],
})

export const circleChains = [lap, watch, spinUp, stopRide, limit, tighter, shorter, coaster]
