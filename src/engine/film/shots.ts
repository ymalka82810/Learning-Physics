import type { Around } from '../scenes'
import type { ThingName } from '../things'

/*
 * ״סרטון״: מה שקורה מההתחלה ועד הסוף לפי התשובה של התלמיד.
 * כל שאלה מתארת כאן צילום אחד כפונקציה של התשובה. אותה פונקציה, עם התשובה הנכונה, היא מה שקורה באמת,
 * ולכן שני הסרטונים מחושבים מאותה פיזיקה ומצוירים באותו קנה מידה.
 */

type Decor = (c: CanvasRenderingContext2D, at: Around & { x: (meter: number) => number }) => void

/** מי עוד נמצא בתמונה, חוץ ממי ששואלים עליו */
export interface Extra {
  who: ThingName
  name?: string
  x: (t: number) => number
  /** פונה שמאלה, כמו רכבת שבאה ממול */
  back?: boolean
  /** על אותו כביש, ולא בנתיב שמאחור */
  same?: boolean
}

interface Shared {
  /** מה שקורה באמת, כשזה לא אותו צילום עם התשובה הנכונה. למשל נסיעה אחידה במהירות הממוצעת מול הנסיעה עצמה */
  real?: Shot
  /** משפט הסיום, כשהמשפט הרגיל לא מתאים לשאלה */
  say?: string
  /** say הוא כל המשפט, בלי תוספת */
  only?: boolean
}

/** תנועה לאורך קו. x במטרים (או ביחידה unit), עד הרגע T */
export interface Line extends Shared {
  kind: 'line'
  x: (t: number) => number
  T: number
  who?: ThingName
  name?: string
  /** המקום שכתוב בתשובה */
  flag?: number
  /** דגל שמסמן התחלה של מרחק ולא סוף: מאיפה מודדים */
  since?: number
  /** מקום שהשאלה נותנת, ומגיעים אליו */
  goal?: number
  /** מקום שחייב להיכנס לתמונה, בלי סימון משלו. למשל עץ שבנוף */
  show?: number
  others?: Extra[]
  unit?: string
  /** מדרון. חיובי: עולה ימינה. שלילי: יורד ימינה */
  angle?: number
  decor?: Decor | null
  /** התשובה היא דרך שעוברים, ולא זמן */
  route?: boolean
  back?: boolean
  /** הרגע שבו שני הגופים מתנגשים */
  crash?: number
  /** המהירות שבה הם מתקרבים ברגע הפגיעה, במטר לשנייה. ממנה נקבעת העוצמה */
  impact?: number
  /** בחלל הריק */
  space?: boolean
}

/** תנועה באוויר: [רחוק, גבוה] במטרים, עד הרגע T */
export interface Air extends Shared {
  kind: 'air'
  at: (t: number) => readonly [number, number]
  T: number
  look?: ThingName
  start?: 'cliff' | 'roof' | 'tower' | 'scaffold' | 'well' | 'table' | 'hand' | 'drone' | 'plane' | 'balloon' | 'none'
  /** גובה נקודת היציאה */
  from?: number
  /** מה עומד מתחת לקו האפס, כשהוא לא הקרקע */
  name?: string
  /** המרחק האופקי, או הגובה, שכתוב בתשובה */
  flag?: number
  height?: number
  /** מקום או גובה שהשאלה נותנת */
  goal?: number
  goalHeight?: number
  /** מה כתוב על הדגל או על הקו, כשזה לא המקום עצמו */
  flagText?: string
  heightText?: string
  /** מה שעוד עומד בתמונה, כמו מדרגות או גלגלת */
  draw?: (c: CanvasRenderingContext2D, px: (x: number) => number, py: (y: number) => number) => void
  others?: { look: ThingName; name?: string; at: (t: number) => readonly [number, number] }[]
  route?: boolean
}

export interface Pull {
  to: 'right' | 'left' | 'up' | 'down'
  /** בניוטון */
  N: number
  text: string
  /** מעל כיוון החץ, במעלות */
  tip?: number
  /** זה הכוח שכתוב בתשובה */
  mine?: boolean
  /** אופקי גם על מדרון */
  flat?: boolean
}

/** גוף וכל הכוחות עליו. התאוצה לא נכתבת: היא מחושבת מהכוחות ומהמסה */
export interface Push extends Shared {
  kind: 'push'
  m: number
  forces: Pull[]
  look?: ThingName
  /** מה כתוב על הגוף */
  text?: string
  /** מהירות שכבר יש לגוף, ימינה */
  v?: number
  /** מדרון שיורד ימינה, במעלות. המשקל (down) מתחלק לשני הכיוונים */
  angle?: number
  /** הגוף בתוך משהו שמאיץ בעצמו: מעלית (up) או משאית (along) */
  inside?: { along?: number; up?: number }
  /** גוף תלוי, ולא עומד */
  hanging?: boolean
  floor?: 'ice' | 'water'
  /** התאוצה כשהיא לא סכום הכוחות המצוירים, למשל כשהחיכוך הסטטי מתאים את עצמו */
  a?: number
  /** וכך גם בניצב למשטח */
  rise?: number
}

/** משולש ישר זווית שנבנה מהאורכים האמיתיים. צלע לא נכונה לא סוגרת אותו */
export interface Triangle extends Shared {
  kind: 'triangle'
  what: 'ladder' | 'ramp' | 'sight'
  angle: number
  long: number
  across: number
  up: number
  mine: 'long' | 'across' | 'up'
}

/** חצים בזה אחר זה, מראש לזנב, ומולם החץ sum שמחבר את ההתחלה לסוף */
export interface Vectors extends Shared {
  kind: 'vectors'
  parts: { x: number; y: number; text: string; mine?: boolean }[]
  sum: { x: number; y: number; text: string; mine?: boolean }
}

/** קפיץ. stretch היא ההתארכות לפי התשובה, ו־given מה שנמדד או נדרש, באותה יחידה */
export interface Spring extends Shared {
  kind: 'spring'
  stretch: number
  given: number
  load: string
  hand?: boolean
}

/** אותו אירוע כמו בהדגמה, כשהתשובה היא מספר שאי אפשר להראות מה היה קורה לפיו */
export interface Plain {
  kind: 'plain'
  real?: undefined
  say?: string
}

/**
 * תנועה מעגלית. s היא הדרך לאורך המסלול. r הוא רדיוס המסלול שיוצא לפי התשובה:
 * כוח חלש מדי נותן מסלול רחב יותר, כוח חזק מדי צר יותר, ובלי כוח בכלל ממשיכים ישר.
 */
export interface Round extends Shared {
  kind: 'circle'
  R: number
  s: (t: number) => number
  T: number
  r?: number
  /** הרגע שבו מפסיקים להחזיק (החוט נקרע, מחליקים), ומשם ממשיכים ישר */
  off?: number
  /** דגל על המסלול, לפי הדרך עד אליו */
  mark?: number
  vertical?: boolean
  from?: number
  who?: ThingName
  link?: 'rope' | 'arm' | 'road'
}

export type Shot = Round | Line | Air | Push | Triangle | Vectors | Spring | Plain

/** מהירות קבועה */
export const steady = (v: number, x0 = 0) => (t: number) => x0 + v * t
/** תאוצה קבועה. עם stop גוף שבולם נשאר במקום שבו נעצר */
export const rush = (a: number, v0 = 0, x0 = 0) => (t: number) => x0 + v0 * t + (a * t * t) / 2
export const braking = (v: number, a: number, x0 = 0) => (t: number) => {
  if (!(a > 0)) return x0 + v * t + (-a * t * t) / 2
  const time = Math.min(t, v / a)
  return x0 + v * time - (a * time * time) / 2
}
/** קטעים בזה אחר זה, [כמה זמן, איזו תאוצה], ואחריהם מהירות קבועה */
export const phases = (list: readonly (readonly [T: number, a: number])[], v0 = 0, x0 = 0) => (t: number) => {
  let [x, v, left] = [x0, v0, t]
  for (const [T, a] of list) {
    const time = Math.min(left, T)
    x += v * time + (a * time * time) / 2
    v += a * time
    left -= time
    if (left <= 0) return x
  }
  return x + v * left
}
/** מקום לפי נקודות [זמן, מקום], בקווים ישרים. אחרי האחרונה ממשיכים באותו קצב */
export const via = (...points: (readonly [number, number])[]) => (t: number) => {
  const i = Math.max(1, points.findIndex(([time]) => time >= t))
  const at = points.findIndex(([time]) => time >= t) < 0 ? points.length - 1 : i
  const [t0, x0] = points[at - 1]!
  const [t1, x1] = points[at]!
  return x0 + ((x1 - x0) * (t - t0)) / (t1 - t0)
}

/** הזמן שבו הולך שהתחיל ב־0 גמר דרך באורך way, לפי x. מעבר לסוף ממשיכים בקצב האחרון */
export function timeOfWay(x: (t: number) => number, T: number, way: number) {
  if (!(way > 0)) return 0
  const steps = 2000
  let walked = 0
  for (let i = 1; i <= steps; i++) {
    const part = Math.abs(x((T * i) / steps) - x((T * (i - 1)) / steps))
    if (walked + part >= way) return (T * (i - 1 + (way - walked) / part)) / steps
    walked += part
  }
  const last = Math.abs(x(T) - x(T * 0.99)) / (T * 0.01)
  return last > 0 ? T + (way - walked) / last : T
}

type With<K> = Partial<Omit<K, 'kind'>>
export const run = (x: (t: number) => number, T: number, more: With<Line> = {}): Line => ({ kind: 'line', x, T, ...more })
/** הולכים בדרך x, ועוצרים כשעברו way מטרים */
export const walk = (x: (t: number) => number, T: number, way: number, more: With<Line> = {}): Line => run(x, timeOfWay(x, T, way), { route: true, ...more })
export const fly = (at: Air['at'], T: number, more: With<Air> = {}): Air => ({ kind: 'air', at, T, ...more })
export const round = (R: number, s: Round['s'], T: number, more: With<Round> = {}): Round => ({ kind: 'circle', R, s, T, ...more })
export const push = (m: number, forces: Pull[], more: With<Push> = {}): Push => ({ kind: 'push', m, forces, ...more })
export const plain = (say?: string): Plain => ({ kind: 'plain', ...(say && { say }) })

/** התאוצה של הגוף, לאורך המשטח ובניצב לו, מתוך הכוחות */
export function pushed({ m, forces, angle = 0, inside, a, rise }: Push): { along: number; up: number } {
  const tilt = (angle * Math.PI) / 180
  let [along, up] = [0, 0]
  for (const f of forces) {
    const tip = ((f.tip ?? 0) * Math.PI) / 180
    if (f.to === 'down') {
      along += f.N * Math.sin(tilt)
      up -= f.N * Math.cos(tilt)
    } else if (f.to === 'up') up += f.N
    else {
      const side = f.to === 'right' ? 1 : -1
      // כוח אופקי על מדרון שיורד ימינה. ימינה הוא גם קצת החוצה מהמשטח, ושמאלה קצת אל תוכו
      const turn = f.flat ? side * tilt : tip
      along += side * f.N * Math.cos(turn)
      up += f.N * Math.sin(turn)
    }
  }
  // שאריות של עיגול בנתונים כמו sin37° = 0.6 אינן תנועה
  const clean = (value: number) => (Math.abs(value) < 0.02 * Math.max(...forces.map((f) => Math.abs(f.N)), 1e-9) ? 0 : value / Math.max(m, 1e-3))
  return { along: (a ?? clean(along)) - (inside?.along ?? 0), up: (rise ?? clean(up)) - (inside?.up ?? 0) }
}
