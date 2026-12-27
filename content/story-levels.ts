import { graphScene } from '../src/engine/scenes'
import { onRoad } from './decor'
import { toMetersPerSecond, brakingDistance } from '../src/physics/kinematics'
import { G } from '../src/physics/dynamics'
import type { Scene } from '../src/engine/scene'
import { withSecond } from './units/1-units'
import { formatNumber as f } from '../src/questions/engine'
import { regroup, type Group, type Level } from '../src/story/levels'
import type { Mission, Part } from '../src/story/mission'
import { part } from './section'

/*
 * החלוקה של כל שלב לסעיפים לפי רמה. בתוך שאלה הרמה עולה מדרגה אחת בלבד:
 * שאלה קלה מקלה לבינונית, בינונית מבינונית לקשה, וקשה (וגם מאתגרת) מקשה למאתגרת.
 * 1 צעד אחד ישר מהנתונים, 2 שני צעדים או נוסחה עם טוויסט, 3 כמה צעדים שמתחברים, 4 שילוב של כמה רעיונות,
 * גם מתתי נושאים קרובים. כשכמה צעדים כתובים יחד, שואלים רק את האחרון והפתרון עובר על כולם.
 */

type Ask = NonNullable<Group['ask']>
const g = (level: Level, steps: string, ask?: Ask | string): Group => ({
  level,
  steps: steps.split(' '),
  ask: typeof ask === 'string' ? () => ask : ask,
})

/** צעד שנוסף כדי שהסעיף האחרון יגיע לרמה העליונה */
function extra<N>(o: {
  id: string
  ask: (n: N) => string
  unit: string
  sign: string
  answer: (n: N) => number
  hint: string
  how: string
  math: (n: N) => string
  got: string
  scene?: (n: N) => Scene
}): Part {
  return part({ ...o, weight: 4, sym: o.id } as never) as unknown as Part
}

interface Split {
  groups: Group[]
  extra?: Part[]
}
const split = (...groups: Group[]): Split => ({ groups })
const withExtra = (more: Part, ...groups: Group[]): Split => ({ groups, extra: [more] })

type Trip = { v: number; minutes: number }
const ms = (n: Trip) => Math.round(toMetersPerSecond(n.v))
type Sides = { east: number; north: number }
const back = (n: Sides) => n.east + n.north + Math.hypot(n.east, n.north)
type Two = { v1: number; t1: number; v2: number; t2: number }
type Cab = { home: number; far: number }
type Tram = { a1: number; t1: number; a2: number; t2: number }
type Station = { v: number; t1: number; t2: number; t3: number }
type Reaction = { v: number; a: number; reaction: number }
type Rocket = { v0: number; t: number }
type Boats = { x: number; y: number }
type Ratio = { m1: number; m2: number; a1: number }
type Slope = { sin: number; cos: number; mu: number }

const top = (n: Rocket) => n.v0 ** 2 / (2 * G)
const at = (n: Rocket) => n.v0 * n.t - (G * n.t ** 2) / 2
const toGround = (n: Rocket) => (n.t * G < n.v0 ? 2 * top(n) - at(n) : at(n))

export const stageLevels: Record<string, Split> = {
  'circle-1-turns': split(g(1, 'T'), g(2, 'f')),
  'circle-1-speed': split(g(2, 's'), g(3, 'v')),
  'circle-1-horses': split(g(3, 'ω'), g(4, 'Δv')),
  'circle-1-disc': split(g(3, 'ω'), g(4, 't')),
  'circle-2-accel': split(g(1, 'aᵣ'), g(2, 'aᵣ₂')),
  'circle-2-force': split(g(2, 'aᵣ'), g(3, 'T')),
  'circle-2-period': split(g(3, 'ω'), g(4, 'T')),
  'circle-2-snap': split(g(3, 'v'), g(4, 'f')),
  'circle-3-curve': split(g(1, 'aᵣ'), g(2, 'f')),
  'circle-3-grip': split(g(2, 'aₘₐₓ'), g(3, 'v')),
  'circle-3-swing': split(g(3, 'R'), g(3, 'v'), g(4, 'T')),
  'circle-3-bank': split(g(3, 'aᵣ'), g(4, 'v')),
  'circle-4-alpha': split(g(1, 'α'), g(2, 'ω')),
  'circle-4-angle': split(g(2, 'ω'), g(3, 'θ')),
  'circle-4-total': split(g(3, 'aᵣ'), g(4, 'a')),
  'circle-4-limit': split(g(3, 'aᵣ'), g(4, 'v'), g(4, 't')),
  'circle-5-dip': split(g(1, 'aᵣ'), g(2, 'N')),
  'circle-5-crest': split(g(2, 'aᵣ'), g(3, 'N')),
  'circle-5-bucket': split(g(3, 'aᵣ'), g(4, 'T')),
  'circle-5-loop': split(g(3, 'N₁'), g(4, 'N₂'), g(4, 'ΔN')),
  'units-1-distance': split(g(1, 'm'), g(2, 'left')),
  'units-1-speed': split(g(2, 'v Δx'), g(3, 'v₂')),
  'units-1-trip': withExtra(
    extra<Trip>({
      id: 'other', unit: 'ק״מ', sign: 'km', got: 'הדרך של המשאית השנייה:',
      ask: () => 'משאית שנייה נסעה את אותו זמן, ובכל שנייה עברה 5 מטרים יותר. כמה קילומטרים היא עברה?',
      answer: (n) => ((ms(n) + 5) * n.minutes * 60) / 1000,
      hint: 'מצאו את המהירות שלה במטר לשנייה ואת הזמן בשניות, ובסוף עברו לקילומטרים.',
      how: 'מהירות כפול זמן, וחלקי 1000.', math: (n) => `d = (${ms(n)} + 5) · ${n.minutes * 60} / 1000`,
      scene: (n) => withSecond('truck', n.v, n.minutes, ['המשאית הראשונה', 'המשאית השנייה']),
    }),
    g(3, 'v t Δx km', 'כמה קילומטרים עברתם מתחילת הנסיעה?'), g(4, 'other'),
  ),

  'velocity-1-path': split(g(1, 's'), g(2, 'Δx')),
  'velocity-1-displacement': split(g(2, 'Δx x'), g(3, 's s₂')),
  'velocity-1-corner': withExtra(
    extra<Sides>({
      id: 'speed', unit: 'מטר לשנייה', sign: 'm/s', got: 'המהירות הממוצעת:',
      ask: () => 'הרוכב חוזר להתחלה בקו הישר, וכל ההלוך וחזור נמשך 40 שניות. מה המהירות הממוצעת שלו (כל הדרך חלקי הזמן)?',
      answer: (n) => back(n) / 40,
      hint: 'כל הדרך כוללת את שני הקטעים של ההלוך ואת הקו הישר בחזור.',
      how: 'כל הדרך חלקי הזמן.', math: (n) => `v = (${n.east + n.north} + ${f(Math.hypot(n.east, n.north))}) / 40`,
    }),
    g(3, 's Δr d', 'בכמה מטרים הקו הישר, מההתחלה עד למקום שאליו הגיע, קצר מהדרך שרכב?'), g(4, 'speed'),
  ),
  'velocity-2-constant': split(g(1, 'v'), g(2, 'Δx')),
  'velocity-2-two-parts': withExtra(
    extra<Two>({
      id: 'more', unit: 'מטר', sign: 'm', got: 'התוספת בדרך:',
      ask: () => 'אילו נסעה את כל הזמן במהירות של הכביש הפתוח, בכמה מטרים הייתה עוברת יותר?',
      answer: (n) => (n.v1 - n.v2) * n.t2,
      hint: 'ההבדל נוצר רק בזמן שבו נסעה לאט.',
      how: 'הפרש המהירויות כפול הזמן בעיר.', math: (n) => `d = (${n.v1} − ${n.v2}) · ${n.t2}`,
    }),
    g(2, 'Δx₁ Δx₂ v'), g(3, 'more'),
  ),
  'velocity-2-halves': split(g(3, 't₁ t₂ Δt'), g(4, 'v')),
  'velocity-3-slope': split(g(1, 'Δx v'), g(2, 't')),
  'velocity-3-later': split(g(2, 'Δx v'), g(3, 'x')),
  'velocity-3-return': withExtra(
    extra<Cab>({
      id: 'diff', unit: 'מטר', sign: 'm', got: 'ההפרש בין הדרך להעתק:',
      ask: () => 'בכמה מטרים כל הדרך שהמונית נסעה גדולה מגודל ההעתק שלה מההתחלה ועד הסוף?',
      answer: (n) => n.far + (n.far - n.home) - n.home,
      hint: 'הדרך סופרת את ההלוך ואת החזור. ההעתק מסתכל רק על ההתחלה ועל הסוף.',
      how: 'דרך פחות העתק.', math: (n) => `d = ${n.far + (n.far - n.home)} − ${n.home}`,
    }),
    g(3, 'Δx v'), g(4, 's diff'),
  ),
  'velocity-4-when': split(g(1, 'u'), g(2, 't')),
  'velocity-4-where': split(g(2, 'u t'), g(3, 'x')),
  'velocity-4-delay': split(g(3, 'x₁ d t₁'), g(4, 't x', 'באיזה מרחק מנקודת היציאה של האדומה הן ייפגשו?')),
  'velocity-5-from-rest': split(g(1, 'a'), g(2, 'v')),
  'velocity-5-overtake': split(g(2, 'Δv a'), g(3, 'u Δx')),
  'velocity-5-two-stages': withExtra(
    extra<Tram>({
      id: 'all', unit: 'מטר', sign: 'm', got: 'הדרך עד הסיבוב:',
      ask: () => 'איזו דרך עברה הרכבת מהתחנה ועד הכניסה לסיבוב?',
      answer: (n) => (n.a1 * n.t1 ** 2) / 2 + ((2 * n.a1 * n.t1 - n.a2 * n.t2) / 2) * n.t2,
      hint: 'בבלימה המהירות יורדת בקצב קבוע, ולכן כופלים את המהירות הממוצעת בזמן.',
      how: 'דרך ההאצה ועוד דרך הבלימה.',
      math: (n) => `s = ${f((n.a1 * n.t1 ** 2) / 2)} + ${f((2 * n.a1 * n.t1 - n.a2 * n.t2) / 2)} · ${n.t2}`,
    }),
    g(3, 'v₁ Δv v₂'), g(4, 'Δx all'),
  ),
  'velocity-6-rectangle': split(g(1, 'Δx'), g(2, 's')),
  'velocity-6-rise': split(g(2, 'Δx₁'), g(3, 'Δx₂ Δx')),
  'velocity-6-station': withExtra(
    extra<Station>({
      id: 'saved', unit: 'שניות', sign: 's', got: 'הזמן שנחסך:',
      scene: (n) =>
        graphScene({ label: 'שתי רכבות בין שתי תחנות, והגרף של הרכבת הראשונה', value: 'v [m/s]', area: true,
          points: [[0, 0], [n.t1, n.v], [n.t1 + n.t2, n.v], [n.t1 + n.t2 + n.t3, 0]],
          rider: 'train', decor: onRoad(['station', 0, -24], ['station', 1, 6], ['train', 0, -34]) }),
      ask: (n) => `רכבת אחרת עוברת את אותה דרך כשכל הזמן מהירותה ${n.v} מטר לשנייה, בלי להאיץ ובלי לבלום. כמה שניות פחות זה ייקח לה?`,
      answer: (n) => (n.t1 + n.t3) / 2,
      hint: 'מצאו כמה זמן לוקח לה לעבור את המרחק בין התחנות, והשוו לזמן של הרכבת הראשונה.',
      how: 'בהאצה ובבלימה המהירות הממוצעת היא חצי, ולכן חצי מהזמן שלהן נחסך.',
      math: (n) => `Δt = (${n.t1} + ${n.t3}) / 2`,
    }),
    g(3, 'Δx₁ Δx₂ Δx₃ Δx'), g(4, 'saved'),
  ),
  'velocity-7-start': split(g(1, 'v'), g(2, 'Δx'), g(2, 'Δx₂')),
  'velocity-7-brake': split(g(2, 'u'), g(3, 't Δx')),
  'velocity-7-reaction': withExtra(
    extra<Reaction>({
      id: 'slow', unit: 'מטר', sign: 'm', got: 'דרך העצירה עם תגובה כפולה:',
      ask: () => 'הנהגת הציצה בטלפון, וזמן התגובה שלה היה כפול. מה כל הדרך עד העצירה עכשיו?',
      answer: (n) => 2 * n.v * n.reaction + brakingDistance(n.v, n.a),
      hint: 'רק אחד משני הקטעים משתנה.',
      how: 'דרך התגובה מוכפלת, ודרך הבלימה לא משתנה.',
      math: (n) => `Δx = 2 · ${f(n.v * n.reaction)} + ${f(brakingDistance(n.v, n.a))}`,
    }),
    g(3, 'x₁ t x₂ x'), g(4, 'slow'),
  ),
  'velocity-7-ramp': split(g(3, 'v Δv t'), g(4, 'x₀ d', 'משאית נכנסה לנתיב יחד עם המכונית ובאותה מהירות, אבל היא לא מאיצה. כמה מטרים מאחורי המכונית היא כשהמכונית משתלבת?')),

  'velocity-2-pace': split(g(2, 'u'), g(2, 't'), g(3, 'x')),
  'velocity-2-equal': split(g(3, 't'), g(4, 'u')),
  'velocity-5-tree': split(g(2, 'v'), g(2, 't'), g(3, 'x')),
  'velocity-6-ambulance': split(g(3, 'a'), g(3, 'Δx'), g(4, 'v̄')),
  'velocity-7-cover': split(g(3, 'x₁'), g(3, 'v₁'), g(4, 't'), g(4, 'x₂')),
  'velocity-7-third': split(g(3, 'a'), g(4, 'x')),
  'velocity-7-must': split(g(3, 'x₀'), g(4, 'x'), g(4, 'a')),
  'velocity-7-headstart': split(g(3, 't₁'), g(3, 't₂'), g(4, 't')),
  'velocity-7-trains': split(g(3, 'x₁'), g(4, 'x₂'), g(4, 'a')),
  'velocity-7-police': split(g(3, 'x₀'), g(4, 't'), g(4, 'x')),
  'velocity-7-roadworks': split(g(3, 't'), g(4, 'T'), g(4, 'Δt')),
  'velocity-7-gap': split(g(3, 'x₁'), g(4, 'x₂'), g(4, 'd')),

  'fall-1-speed': split(g(1, 'v'), g(2, 'u')),
  'fall-1-height': split(g(2, 'v u'), g(3, 'h')),
  'fall-1-impact': split(g(3, 't v'), g(4, 'h₁ h₂', 'כמה מטרים הוא נופל בחצי השני של זמן הנפילה?')),
  'fall-2-top': split(g(1, 't'), g(2, 'T')),
  'fall-2-height': split(g(2, 't h'), g(3, 's')),
  'fall-2-later': withExtra(
    extra<Rocket>({
      id: 'rest', unit: 'מטר', sign: 'm', got: 'הדרך עד הקרקע:',
      ask: (n) => `מהי הדרך שיעבור הזיקוק מהרגע \u2066t = ${n.t} s\u2069 לאחר הירי ועד לפגיעתו בקרקע?`,
      answer: toGround,
      hint: 'בדקו אם ברגע הזה הוא עוד עולה או כבר יורד.',
      how: 'אם הוא עוד עולה: עד השיא, ואז כל הגובה בחזרה. אם הוא כבר יורד: רק הגובה שנשאר.',
      math: (n) => (n.t * G < n.v0 ? `s = (${f(top(n))} − ${f(at(n))}) + ${f(top(n))}` : `s = ${f(at(n))}`),
    }),
    g(3, 'y₀ d y', 'באיזה גובה נמצא הזיקוק ברגע שמסתכלים עליו?'), g(4, 'h rest'),
  ),
  'fall-3-time': split(g(1, 't'), g(2, 'x')),
  'fall-3-range': split(g(2, 't x'), g(2, 'v_y'), g(3, 'u')),
  'fall-3-aim': split(g(3, 't v₀'), g(4, 't₂ u', (asks) => asks['t₂']!.replace(/כמה זמן[^.?]*\?$/, 'באיזו מהירות צריך לזרוק אותו כדי שינחת על המזרן?'))),
  'fall-3-impact': split(g(3, 't x'), g(4, 'v_y v', 'מה גודל המהירות של החבילה ברגע הפגיעה?')),

  'math-1-ladder': split(g(1, 'y'), g(2, 'x')),
  'math-1-ramp': split(g(2, 'r'), g(3, 'x')),
  'math-1-tree': split(g(3, 'h'), g(4, 'r')),
  'math-2-rope': split(g(1, 'Fₓ'), g(2, 'Fᵧ')),
  'math-2-wind': split(g(2, 'v'), g(3, 'r')),
  'math-2-two': split(g(3, 'Fₓ'), g(3, 'Fᵧ'), g(4, 'F')),
  'fall-4-components': split(g(1, 'vₓ'), g(2, 'vᵧ')),
  'fall-4-peak': split(g(2, 't₁'), g(3, 'h')),
  'fall-4-range': split(g(3, 't₂'), g(4, 'Δx')),
  'fall-4-wall': split(g(3, 't'), g(4, 'h')),
  'newton-14-force': split(g(1, 'F'), g(2, 'F₂')),
  'newton-14-constant': split(g(2, 'F'), g(3, 'k')),
  'newton-14-second': split(g(3, 'k'), g(4, 'Δℓ')),
  'newton-14-lift': split(g(3, 'F'), g(4, 'Δℓ')),
  'newton-15-board': split(g(1, 'a₁'), g(2, 'a₂')),
  'newton-15-hoist': split(g(2, 'T a₁'), g(3, 'a₂')),
  'newton-15-mover': split(g(3, 'x'), g(3, 'a₂'), g(4, 'a₁')),
  'newton-15-climb': split(g(3, 'aₘᵢₙ'), g(3, 'T'), g(4, 'a')),
  'circle-2-cut': split(g(3, 'v'), g(3, 't'), g(4, 'd'), g(4, 'u')),
  'circle-3-exit-brake': split(g(3, 'v'), g(3, 'a'), g(4, 'd')),
  'circle-3-enter-bend': split(g(3, 'v'), g(4, 'R'), g(4, 'disp')),
  'circle-5-drop': split(g(3, 'N'), g(3, 't'), g(4, 'd'), g(4, 'u')),
  'circle-5-scale': split(g(3, 'aᵣ'), g(3, 'N'), g(4, 'M')),
  'circle-1-meet': split(g(3, 't'), g(3, 'Δs₁'), g(4, 'disp')),
  'circle-3-shoe': split(g(3, 'T'), g(4, 'v'), g(4, 'd')),
  'velocity-7-two-cars': split(g(3, 'd'), g(4, 'T')),
  'velocity-7-late-start': split(g(3, 'x₀'), g(4, 't'), g(4, 'Δv')),
  'newton-1-opposite': split(g(1, 'ΣF'), g(2, 'ΣF₂')),
  'newton-1-three': split(g(2, 'F ΣF'), g(3, 'ΣF₂')),
  'newton-1-corner': withExtra(
    extra<Boats>({
      id: 'less', unit: 'ניוטון', sign: 'N', got: 'ההפרש בין השקולים:',
      ask: () => 'בכמה ניוטון השקול כשהן מושכות בניצב קטן מהשקול כשהן מושכות לאותו כיוון?',
      answer: (n) => n.x + n.y - Math.hypot(n.x, n.y),
      hint: 'חשבו את שני השקולים והשוו.',
      how: 'מחסרים.', math: (n) => `d = ${n.x + n.y} − ${f(Math.hypot(n.x, n.y))}`,
    }),
    g(3, 'F₂', 'בהתחלה שתיהן מושכות מזרחה, ואז השנייה מסתובבת ומושכת מערבה. מה גודל השקול אחרי הסיבוב?'),
    g(4, 'ΣF less', (asks) => `${asks['ΣF']!.replace(/מה גודל השקול\?$/, '')}בכמה ניוטון השקול עכשיו קטן מהשקול כששתיהן משכו מזרחה?`),
  ),
  'newton-2-count': split(g(1, 'n'), g(2, 'W F')),
  'newton-2-lift': split(g(2, 'W N'), g(3, 'F')),
  'newton-2-push-and-lift': split(g(3, 'W F↓ N'), g(4, 'N₂')),
  'newton-3-glide': split(g(1, 'v'), g(2, 'Δx')),
  'newton-3-balance': split(g(2, 'f F'), g(3, 'F₂')),
  'newton-3-launch': split(g(3, 'v Δx₂', 'איזו דרך עברה אחרי שהמנוע נכבה?'), g(4, 'Δx₁ Δx', 'איזו דרך עברה בסך הכול, מתחילת התנועה?')),
  'newton-4-acceleration': split(g(1, 'a'), g(2, 'v')),
  'newton-4-net-force': split(g(2, 'ΣF a'), g(2, 'v'), g(3, 'F₂')),
  'newton-4-pull': split(g(3, 'a ΣF F'), g(4, 'Δx')),
  'newton-5-weight': split(g(1, 'W'), g(2, 'N')),
  'newton-5-up': split(g(2, 'W ΣF N'), g(3, 'N₂')),
  'newton-5-scale': split(g(3, 'W ΣF a'), g(4, 'N₂')),
  'newton-6-crash': split(g(1, 'F'), g(2, 'F₂')),
  'newton-6-skaters': split(g(2, 'F₁ a₂'), g(3, 'v₂')),
  'newton-6-ratio': withExtra(
    extra<Ratio>({
      id: 'gap', unit: 'מטר לשנייה', sign: 'm/s', got: 'ההפרש בין המהירויות:',
      ask: () => 'הדחיפה נמשכת 2 שניות. בכמה מטרים לשנייה מהירות השנייה גדולה ממהירות הראשונה בסופה?',
      answer: (n) => Math.round((200 * (n.m1 * n.a1)) / n.m2 - 200 * n.a1) / 100,
      hint: 'מצאו את המהירות של כל אחת אחרי 2 שניות, והשוו.',
      how: 'מחסרים.', math: (n) => `d = ${f((2 * n.m1 * n.a1) / n.m2)} − ${2 * n.a1}`,
    }),
    g(3, 'F a₂'), g(4, 'v₁ v₂ gap'),
  ),
  'newton-8-force': split(g(1, 'N f'), g(2, 'F')),
  'newton-8-acceleration': split(g(2, 'f ΣF a'), g(3, 'F')),
  'newton-8-skid': split(g(3, 'a t'), g(4, 'u Δx')),
  'newton-10-max': split(g(1, 'N F'), g(2, 'fₛ')),
  'newton-10-below': split(g(2, 'F fₛ'), g(3, 'F₂')),
  'newton-10-start': split(g(3, 'F fₖ', 'דוחפים את הארגז. מה כוח החיכוך עכשיו?'), g(4, 'a')),
  'newton-11-limit': split(g(1, 'a'), g(2, 'u')),
  'newton-11-ride': split(g(2, 'fₛ'), g(3, 'F a')),
  'newton-11-pull': split(g(3, 'fₛ a'), g(4, 'F')),
  'newton-9-smooth': split(g(1, 'a'), g(2, 'v')),
  'newton-9-hold': split(g(2, 'W F'), g(3, 'N')),
  'newton-9-rough': withExtra(
    extra<Slope>({
      id: 'far', unit: 'מטר', sign: 'm', got: 'הדרך ב־3 שניות:',
      ask: () => 'איזו דרך הוא עובר ב־3 השניות הראשונות?',
      answer: (n) => Math.round(G * (n.sin - n.mu * n.cos) * 450) / 100,
      hint: 'יוצאים ממנוחה בתאוצה קבועה.',
      how: 'חצי מהתאוצה כפול הזמן בריבוע.', math: (n) => `Δx = (${f(G * (n.sin - n.mu * n.cos))} · 3²) / 2`,
    }),
    g(3, 'F N f a'), g(4, 'far'),
  ),
  'newton-12-climb': split(g(1, 'F₁ F₂'), g(2, 'a')),
  'newton-12-drag': split(g(2, 'N fₖ'), g(3, 'F₁ F')),
  'newton-12-horizontal': split(g(3, 'F₁ F'), g(4, 'N')),
  'newton-7-together': split(g(1, 'M a'), g(2, 'T')),
  'newton-7-tension': split(g(2, 'a T'), g(3, 'ΣF')),
  'newton-7-rope-limit': split(g(3, 'a M F'), g(4, 'T')),
  'newton-13-rough': split(g(1, 'fₖ a'), g(2, 'T')),
  'newton-13-three': split(g(2, 'a T₂', 'מה המתיחות בחבל שבין הקרון השני לשלישי?'), g(3, 'T₁')),
  'newton-13-hanging': split(g(3, 'fₖ a'), g(4, 'T')),
  'fall-1-lake': split(g(2, 'v'), g(2, 'air'), g(3, 'd')),
  'fall-2-down': split(g(2, 'u'), g(2, 'y'), g(3, 'd')),
  'fall-2-balloon': split(g(3, 'H'), g(3, 'v'), g(4, 't')),
  'fall-2-meet': split(g(3, 't'), g(3, 'y'), g(4, 'v')),
  'fall-3-table': split(g(2, 'v'), g(2, 't'), g(3, 'x')),
  'fall-3-plane': split(g(3, 't'), g(3, 'x'), g(4, 'd')),
  'fall-2-together': split(g(3, 'first'), g(3, 'second'), g(4, 'v₀')),
  'fall-2-rocket': split(g(3, 'v'), g(4, 'H'), g(4, 'T')),
  'fall-3-stairs': split(g(3, 't'), g(3, 'x'), g(4, 'n')),
  'newton-4-two-pulls': split(g(3, 'v₁'), g(3, 'v₂'), g(4, 'x')),
  'newton-5-scales': split(g(3, 'm'), g(4, 'N')),
  'newton-5-cable': split(g(3, 'M₁'), g(3, 'M₂'), g(4, 'k')),
  'newton-4-clay': split(g(2, 'v'), g(2, 'a'), g(3, 'N')),
  'newton-4-toss': split(g(3, 'a'), g(3, 'v'), g(4, 'h')),
  'newton-1-ropes': split(g(3, 'T₁'), g(3, 'T₂'), g(4, 'mₘₐₓ')),
  'newton-3-belt': split(g(3, 'a'), g(4, 't'), g(4, 'u')),
  'newton-4-bounce': split(g(3, 'v'), g(4, 'a'), g(4, 'N')),
  'newton-1-hanging-in-truck': split(g(3, 'a'), g(4, 'T')),
  'newton-9-ramp': split(g(2, 'L'), g(2, 'a'), g(3, 'v')),
  'newton-11-not-to-slide': split(g(3, 'aₘₐₓ'), g(3, 'F₁'), g(4, 'F₂')),
  'newton-7-atwood': split(g(2, 'a'), g(2, 'T'), g(3, 'x')),
  'newton-8-measure-friction': split(g(3, 'a'), g(3, 'μ'), g(4, 'T')),
  'newton-8-push-and-let-go': split(g(3, 'v'), g(3, 'x₁'), g(4, 'x')),
  'newton-12-hold-and-release': split(g(3, 'F'), g(3, 'N'), g(4, 'x')),
  'newton-7-detach': split(g(3, 'a'), g(4, 'v'), g(4, 'x')),
  'newton-11-stuck-on-cart': split(g(3, 'a'), g(4, 'N'), g(4, 'F')),
  'newton-12-pushing-down': split(g(3, 'a₁'), g(4, 'a'), g(4, 'N')),
}

export function levelled(mission: Mission): Mission {
  // בשאלה מתגלגלת הרמה כתובה בכל סעיף
  if (mission.chain) return mission
  const stage = stageLevels[mission.templateId]
  if (!stage) throw new Error(`${mission.templateId}: אין חלוקה לרמות`)
  return regroup(mission, stage.groups, stage.extra)
}

