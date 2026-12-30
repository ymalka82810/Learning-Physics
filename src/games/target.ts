import { ANGLES, qty, trig, type Angle } from '../../content/quantity'
import { G } from '../physics/dynamics'
import { fallDistance, fallTime } from '../physics/flight'
import { formatNumber as f, isClose } from '../questions/engine'
import { pick, type Rng } from '../questions/random'
import type { SubtopicProgress } from '../shared/types'

/* כל החוקים של ״פגיעה במטרה״. אין כאן מסך ואין שמירה. */

/** ההתקדמות נשמרת בתוך progress, במפתח שאינו תת נושא. answered נשאר 0, ולכן היא לא נספרת כשאלות */
export const TARGET_KEY = 'target'

/** points: הנקודות על רמה מושלמת, חמישית משלב באותו קושי בסיפור. needs: מה צריך שיהיה פתוח לכיתה */
export const LEVELS = [
  { id: 'speed', title: 'מהירות', points: 200, needs: ['fall-3'] },
  { id: 'height', title: 'גובה', points: 500, needs: ['fall-3'] },
  { id: 'moving', title: 'מטרה זזה', points: 1000, needs: ['fall-3', 'velocity-2'] },
  { id: 'slant', title: 'זריקה משופעת', points: 2000, needs: ['fall-4'] },
] as const

export type LevelId = (typeof LEVELS)[number]['id']
export const levelOf = (id: LevelId) => LEVELS.find((l) => l.id === id)!

/** דף ההסבר שלומדים ממנו כל רמה */
export const LEARN: Record<LevelId, string> = { speed: 'level-range', height: 'level-time', moving: 'level-range', slant: 'slant-range-direct' }

/** כמה זריקות נספרות ברמה */
export const THROWS = 5
/** איזה חלק מהנקודות צריך כדי לעבור רמה */
export const PASS = 0.6
/** טבעות המטרה, מהמרכז החוצה: הרדיוס במטרים, ואיזה חלק מנקודות הזריקה הוא נותן */
export const RINGS = [
  { radius: 0.3, share: 1 },
  { radius: 1, share: 0.7 },
  { radius: 2, share: 0.4 },
] as const

/** זריקה אחת. בכל רמה אחד מהגדלים הוא התשובה, והשאר נתונים */
export interface Round {
  level: LevelId
  /** גובה הזריקה. 0 בזריקה מהקרקע */
  h: number
  /** המרחק האופקי עד מרכז המטרה ברגע הזריקה */
  d: number
  v0: number
  /** המהירות שבה המטרה מתרחקת */
  u: number
  angle: Angle | null
}

const near = (value: number) => Math.round(value * 100) / 100

/** זמני נפילה, מהנוחים לקשים */
const TIMES = [[1, 2, 3], [1.5, 2.5], [1.2, 1.4, 1.6, 1.8, 2.2, 2.4]] as const
const SPEEDS = [[8, 10, 12, 15], [6, 9, 11, 14], [7.5, 8.5, 9.5, 12.5]] as const
/** עד 24, כדי שהמטרה לא תהיה רחוקה מכדי לראות אותה */
const SLANT_SPEEDS = [[10, 15, 20], [12, 18], [14, 16, 22, 24]] as const

function make(level: LevelId, step: 0 | 1 | 2, rng: Rng): Round {
  if (level === 'slant') {
    const angle = pick(rng, ANGLES)
    const v0 = pick(rng, SLANT_SPEEDS[step])
    return { level, h: 0, d: near((2 * v0 ** 2 * angle.sin * angle.cos) / G), v0, u: 0, angle }
  }
  const time = pick(rng, TIMES[step])
  const v0 = pick(rng, SPEEDS[step])
  const u = level === 'moving' ? pick(rng, [2, 3, 4]) : 0
  return { level, h: near(fallDistance(time)), d: near((v0 - u) * time), v0, u, angle: null }
}

/** הזריקות של רמה אחת: שתיים במספרים נוחים, שתיים קשות יותר, ואחת קשה. אין שתיים זהות */
export function makeRounds(level: LevelId, rng: Rng, trial: boolean): Round[] {
  const steps = [...(trial ? [0] : []), 0, 0, 1, 1, 2] as (0 | 1 | 2)[]
  const rounds: Round[] = []
  for (const step of steps) {
    let next = make(level, step, rng)
    // פיגום גבוה מול מרחק קטן מקטין את כל הציור, ואז לא רואים את המטרה
    while (next.d < 5 || next.h > next.d * 1.5 || rounds.some((r) => r.d === next.d && r.h === next.h)) next = make(level, step, rng)
    rounds.push(next)
  }
  return rounds
}

/** כמה זמן הכדור באוויר, לפי הזריקה שבחרו */
const airTime = ({ angle }: Round, h: number, v0: number) => (angle ? (2 * v0 * angle.sin) / G : fallTime(h))

/** מחושב מהנתונים כמו שהם כתובים, אחרי העיגול */
export function answerOf(r: Round): number {
  if (r.level === 'slant') return Math.sqrt((r.d * G) / (2 * r.angle!.sin * r.angle!.cos))
  if (r.level === 'height') return fallDistance(r.d / r.v0)
  return r.d / fallTime(r.h) + r.u
}
export const unitOf = (r: Round) => (r.level === 'height' ? 'm' : 'm/s')
export const symbolOf = (r: Round) => (r.level === 'height' ? 'h' : 'v₀')

export interface Shot {
  /** מה שהקלידו */
  value: number
  h: number
  v0: number
  time: number
  /** איפה הכדור נחת, ואיפה היה אז מרכז המטרה */
  landing: number
  target: number
  /** חלק מנקודות הזריקה, לפי הטבעת */
  share: number
}

export function shoot(round: Round, value: number): Shot {
  const h = round.level === 'height' ? value : round.h
  const v0 = round.level === 'height' ? round.v0 : value
  const time = airTime(round, h, v0)
  const landing = v0 * (round.angle?.cos ?? 1) * time
  const target = round.d + round.u * time
  const miss = Math.abs(landing - target)
  return { value, h, v0, time, landing, target, share: RINGS.find((ring) => miss <= ring.radius + 1e-9)?.share ?? 0 }
}

/** המיקום של הכדור והמטרה, זמן נתון אחרי הזריקה */
export function positionAt(round: Round, shot: Shot, time: number) {
  const { cos, sin } = round.angle ?? { cos: 1, sin: 0 }
  return { x: shot.v0 * cos * time, y: shot.h + shot.v0 * sin * time - (G * time ** 2) / 2, target: round.d + round.u * time }
}
export const peakOf = (round: Round, shot: Shot) => shot.h + (shot.v0 * (round.angle?.sin ?? 0)) ** 2 / (2 * G)

/** השאלה, בניסוח של שאלות פיזיקה */
export function askOf(r: Round): string {
  const air = `התנגדות האוויר זניחה. (g = ${G})`
  const there = `מרכז המטרה נמצא על הקרקע, במרחק אופקי של ${qty(r.d, 'm')} מנקודת הזריקה.`
  const speed = 'באיזו מהירות צריך לזרוק את הכדור כדי שיפגע במרכז המטרה?'
  switch (r.level) {
    case 'speed':
      return `כדור נזרק אופקית מראש פיגום, מגובה של ${qty(r.h, 'm')}. ${there} ${speed} ${air}`
    case 'height':
      return `כדור נזרק אופקית מראש פיגום, במהירות של ${qty(r.v0, 'm/s')}. ${there} מאיזה גובה צריך לזרוק את הכדור כדי שיפגע במרכז המטרה? ${air}`
    case 'moving':
      return `כדור נזרק אופקית מראש פיגום, מגובה של ${qty(r.h, 'm')}. ברגע הזריקה מרכז המטרה נמצא במרחק אופקי של ${qty(r.d, 'm')}, והמטרה מתרחקת במהירות קבועה של ${qty(r.u, 'm/s')}. ${speed} ${air}`
    case 'slant':
      return `כדור נזרק מהקרקע בזווית של ${r.angle!.angle}° מעל האופק. ${trig(r.angle!)}. ${there} ${speed} ${air}`
  }
}

export interface Step {
  text: string
  math: string
}

/** הפתרון המלא. כל שלב בשורה, ובכל הצבה רואים מאיפה בא כל מספר */
export function solutionOf(r: Round): Step[] {
  const answer = answerOf(r)
  if (r.level === 'slant') {
    const { sin, cos } = r.angle!
    return [
      { text: 'המרחק האופקי של כדור שנזרק מהקרקע וחוזר אליה, לפי מהירות הזריקה והזווית.', math: 'Δx = (2 · v₀² · sinθ · cosθ) / g' },
      { text: 'מבודדים את המהירות: כופלים ב־g, מחלקים ב־2, בסינוס ובקוסינוס, ומוציאים שורש.', math: 'v₀ = √((g · Δx) / (2 · sinθ · cosθ))' },
      { text: 'מציבים את המרחק ואת הזווית.', math: `v₀ = √((${G} · ${f(r.d)}) / (2 · ${sin} · ${cos})) = ${f(answer)} m/s` },
    ]
  }
  if (r.level === 'height') {
    const time = r.d / r.v0
    return [
      { text: 'קדימה המהירות קבועה. מהמרחק ומהמהירות מוצאים כמה זמן הכדור צריך להיות באוויר.', math: `t = Δx / v₀ = ${f(r.d)} / ${f(r.v0)} = ${f(time)} s` },
      { text: 'למטה זו נפילה חופשית. הגובה הוא הדרך שהכדור נופל בזמן הזה.', math: `h = (g · t²) / 2 = (${G} · ${f(time)}²) / 2 = ${f(answer)} m` },
    ]
  }
  const time = fallTime(r.h)
  const fall: Step = { text: 'למטה זו נפילה חופשית. מהגובה מוצאים כמה זמן הכדור באוויר.', math: `t = √(2 · h / g) = √(2 · ${f(r.h)} / ${G}) = ${f(time)} s` }
  if (r.level === 'speed') return [fall, { text: 'קדימה המהירות קבועה. בזמן הזה הכדור צריך לעבור את כל המרחק.', math: `v₀ = Δx / t = ${f(r.d)} / ${f(time)} = ${f(answer)} m/s` }]
  const moved = r.u * time
  return [
    fall,
    { text: 'בזמן הזה גם המטרה מתקדמת.', math: `${f(r.u)} · ${f(time)} = ${f(moved)} m` },
    { text: 'הכדור צריך לעבור את המרחק ההתחלתי, ועוד מה שהמטרה התקדמה.', math: `Δx = ${f(r.d)} + ${f(moved)} = ${f(r.d + moved)} m` },
    { text: 'קדימה המהירות קבועה. מחלקים את כל המרחק בזמן.', math: `v₀ = Δx / t = ${f(r.d + moved)} / ${f(time)} = ${f(answer)} m/s` },
  ]
}

/** טעויות מוכרות: מה היה יוצא, ומה ההסבר */
function mistakesOf(r: Round): [number, string][] {
  if (r.level === 'slant') {
    const both = r.angle!.sin * r.angle!.cos
    return [
      [Math.sqrt(r.d * G), 'חישבתם בלי הזווית. רק חלק מהמהירות מקדם את הכדור, ורק חלק מרים אותו.'],
      [Math.sqrt((r.d * G) / both), 'נשכח ה־2 במכנה. הכדור גם עולה וגם יורד, ולכן הזמן באוויר כפול מהזמן עד השיא.'],
      [(r.d * G) / (2 * both), 'זו המהירות בריבוע. נשאר להוציא שורש.'],
    ]
  }
  if (r.level === 'height') {
    const time = r.d / r.v0
    return [
      [(G * time) / 2, 'הזמן צריך להיות בריבוע: בנפילה הדרך גדלה לפי ריבוע הזמן.'],
      [G * time ** 2, 'נשכחה החלוקה ב־2.'],
      [time, 'זה הזמן באוויר. נשאר לחשב כמה הכדור נופל בו.'],
    ]
  }
  const time = fallTime(r.h)
  const squared: [number, string] = [r.d / time ** 2 + r.u, 'זמן הנפילה יצא בלי שורש. קודם מוציאים שורש, ואז מחלקים.']
  if (r.level === 'speed') return [squared, [r.d * time, 'כפלתם את המרחק בזמן. מהירות היא מרחק חלקי זמן.'], [r.d / r.h, 'חילקתם את המרחק בגובה. מחלקים אותו בזמן הנפילה.']]
  return [
    [r.d / time, 'המהירות הזאת מתאימה למטרה שעומדת במקום. בזמן שהכדור באוויר המטרה ממשיכה להתרחק.'],
    [r.d / time - r.u, 'חיסרתם את מהירות המטרה. היא מתרחקת, ולכן צריך להוסיף.'],
    squared,
  ]
}

/** למה הזריקה החטיאה, כשמזהים טעות מוכרת */
export const whyMissed = (r: Round, shot: Shot) => (shot.share === 1 ? null : (mistakesOf(r).find(([value]) => isClose(shot.value, value))?.[1] ?? null))

export interface Game {
  level: LevelId
  /** הזריקה הראשונה היא ניסיון שלא נספר */
  trial: boolean
  rounds: Round[]
  shots: Shot[]
  /** ה־g שלפיו נבנו המספרים */
  g: number
}

export const newGame = (level: LevelId, trial: boolean, rng: Rng): Game => ({ level, trial, rounds: makeRounds(level, rng, trial), shots: [], g: G })
export const throwBall = (game: Game, value: number): Game =>
  game.shots.length === game.rounds.length ? game : { ...game, shots: [...game.shots, shoot(game.rounds[game.shots.length]!, value)] }
export const isOver = (game: Game) => game.shots.length === game.rounds.length

/** הנקודות של זריקה אחת */
export const shotPoints = (level: LevelId, share: number) => Math.round((levelOf(level).points * share) / THROWS)
export const scoreOf = (game: Game) => game.shots.slice(game.trial ? 1 : 0).reduce((sum, shot) => sum + shotPoints(game.level, shot.share), 0)
export const passed = (level: LevelId, score = 0) => score >= levelOf(level).points * PASS

/** הרמות שמותר לשחק, לפי מה שפתוח לכיתה */
export const levelsToPlay = (open: (subtopicId: string) => boolean) => LEVELS.filter((l) => l.needs.every(open)).map((l) => l.id)
/** רמה נפתחת אחרי שעוברים את זו שלפניה, ומה שכבר עברו נשאר פתוח */
export function isUnlocked(levels: readonly LevelId[], level: LevelId, records: Record<string, number> = {}) {
  const before = levels[levels.indexOf(level) - 1]
  return !before || passed(before, records[before]) || records[level] !== undefined
}
/** הרמה הראשונה שעוד לא עברו. null כשעברו את כולן */
export const nextLevel = (levels: readonly LevelId[], records: Record<string, number> = {}) => levels.find((l) => !passed(l, records[l])) ?? null

/** ההתקדמות אחרי משחק. נשמר רק השיא, ולכן משחק חוזר מוסיף רק את השיפור */
export const afterGame = (progress: SubtopicProgress, game: Game): SubtopicProgress => ({
  ...progress,
  records: { ...progress.records, [game.level]: Math.max(scoreOf(game), progress.records?.[game.level] ?? 0) },
})
