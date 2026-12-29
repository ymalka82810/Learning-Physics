import { formatNumber as f } from '../src/questions/engine'
import type { Numbers, Step } from '../src/questions/types'
import { G } from '../src/physics/dynamics'

/*
 * שלבים שחסרים בפתרון: מאיפה בא מספר שלא כתוב בשאלה. כל שלב נכנס לבד לפני השורה הראשונה
 * שמשתמשת בתוצאה שלו, ומוצג רק בפתרון המפורט.
 */

type Lead = [text: string, math: string]
/** מרחק עד שמגיעים למהירות המרבית, וזמן ההאצה */
const speedUp = (who: string, a: number, top: number): Lead[] => [
  [`זמן ההאצה של מכונית ${who}, עד המהירות המרבית:`, `t = v / a = ${f(top)} / ${f(a)} = ${f(top / a)} s`],
  [`הדרך של מכונית ${who} בזמן ההאצה:`, `x = v² / (2 · a) = ${f(top)}² / (2 · ${f(a)}) = ${f((top * top) / (2 * a))} m`],
]
const ms = (kmh: number) => f(kmh / 3.6)
const race = (n: Numbers): Lead[] => {
  const t1 = n.top1! / n.a1! + (n.d! - n.top1! ** 2 / (2 * n.a1!)) / n.top1!
  const atB = n.a2! * t1 ** 2 / 2
  const there = t1 <= n.top2! / n.a2! ? atB : n.top2! ** 2 / (2 * n.a2!) + n.top2! * (t1 - n.top2! / n.a2!)
  return [...speedUp('א', n.a1!, n.top1!), ...speedUp('ב', n.a2!, n.top2!), ['המקום של מכונית ב כשמכונית א מגיעה לסיום:', `x = ${f(there)} m`]]
}
const circleParts = (N: number, parts: number): Lead[] => [['חלק מהסיבוב כמספר:', `N = 1 / ${parts} = ${f(N)}`]]

const leads: Record<string, (n: Numbers) => Lead[]> = {
  'units-1-speed': (n) => [['מוסיפים את מה שהמהירות גדלה, במטר לשנייה:', `v = ${ms(n.v!)} + 5 = ${f(n.v! / 3.6 + 5)} m/s`]],
  'units-1-trip': (n) => [
    ['המהירות החדשה, במטר לשנייה:', `v = ${ms(n.v!)} + 5 = ${f(n.v! / 3.6 + 5)} m/s`],
    ['הזמן בשניות:', `t = ${f(n.minutes!)} · 60 = ${f(n.minutes! * 60)} s`],
  ],
  'velocity-1-corner': (n) => [['הדרך היא שני הקטעים יחד:', `L = ${f(n.east!)} + ${f(n.north!)} = ${f(n.east! + n.north!)} m`]],
  'velocity-2-units': (n) => [
    ['הזמן בשניות:', `t = ${f(n.minutes!)} · 60 = ${f(n.minutes! * 60)} s`],
    ['הדרך במטרים:', `x = ${ms(n.kmh!)} · ${f(n.after!)} · 60 = ${f((n.kmh! / 3.6) * n.after! * 60)} m`],
  ],
  'velocity-2-pace': (n) => [
    ['הדרך במטרים:', `x = ${f(n.d!)} · 1,000 = ${f(n.d! * 1000)} m`],
    ['הזמן בשניות:', `t = ${f(n.m!)} · 60 = ${f(n.m! * 60)} s`],
  ],
  'velocity-2-back': (n) => [
    ['הדרך הלוך, מהירות כפול זמן:', `x₁ = ${f(n.v1!)} · ${f(n.t1!)} = ${f(n.v1! * n.t1!)} m`],
    ['כל הזמן:', `t = ${f(n.t1!)} + ${f(n.t2!)} = ${f(n.t1! + n.t2!)} s`],
  ],
  'velocity-2-equal': (n) => [
    ['הזמן הלוך, דרך חלקי מהירות:', `t₁ = ${f(n.d!)} / ${f(n.v1!)} = ${f(n.d! / n.v1!)} s`],
    ['כל הדרך, הלוך וחזור:', `L = 2 · ${f(n.d!)} = ${f(2 * n.d!)} m`],
  ],
  'velocity-3-return': (n) => [['כמה חזרה:', `L = ${f(n.far!)} − ${f(n.home!)} = ${f(n.far! - n.home!)} m`]],
  'velocity-4-delay': (n) => [['המהירויות מקרבות את הרכבות זו לזו יחד:', `v = ${f(n.speedA!)} + ${f(n.speedB!)} = ${f(n.speedA! + n.speedB!)} m/s`]],
  'velocity-5-stop': (n) => [['המהירות הממוצעת, חצי מההתחלתית:', `v̄ = ${ms(n.kmh!)} / 2 = ${f(n.kmh! / 7.2)} m/s`]],
  'velocity-5-tree': (n) => [['דרך הבלימה:', `x = v² / (2 · a) = ${ms(n.kmh!)}² / (2 · ${f(n.a!)}) = ${f((n.kmh! / 3.6) ** 2 / (2 * n.a!))} m`]],
  'velocity-5-two-stages': (n) => [['המהירות בסוף ההאצה:', `v₁ = ${f(n.a1!)} · ${f(n.t1!)} = ${f(n.a1! * n.t1!)} m/s`]],
  'velocity-6-three': (n) => [
    ['השטח בקטע השני, מלבן:', `x = ${f(n.v!)} · (${f(n.t2! + n.t1!)} − ${f(n.t1!)}) = ${f(n.v! * n.t2!)} m`],
    ['השטח בקטע השלישי, משולש:', `x = (${f(n.v!)} · ${f(n.t3!)}) / 2 = ${f((n.v! * n.t3!) / 2)} m`],
  ],
  'velocity-6-ambulance': (n) => [['משך הבלימה מתוך הגרף:', `t = ${f(n.t1! + n.t2! + n.t3!)} − ${f(n.t1! + n.t2!)} = ${f(n.t3!)} s`]],
  'velocity-7-reaction': (n) => [
    ['כשהמהירות כפולה, דרך התגובה כפולה:', `Δx₁ = ${f(n.v!)} · ${f(n.reaction!)} = ${f(n.v! * n.reaction!)} m`],
    ['דרך הבלימה מתוך הסעיפים הקודמים:', `Δx₂ = v² / (2 · a) = ${f(n.v!)}² / (2 · ${f(n.a!)}) = ${f(n.v! ** 2 / (2 * n.a!))} m`],
  ],
  'velocity-7-third': () => [['אמצע השנייה השישית:', 't = 5 + 0.5 = 5.5 s']],
  'velocity-7-race': race,
  'velocity-7-headstart': race,
  'velocity-7-trains': (n) => [['המהירות במטר לשנייה:', `v = ${f(n.kmh!)} / 3.6 = ${ms(n.kmh!)} m/s`]],
  'velocity-7-roadworks': (n) => {
    const [v1, v2] = [n.kmh1! / 3.6, n.kmh2! / 3.6]
    return [
      ['המהירות לפני העבודות, במטר לשנייה:', `v₁ = ${f(n.kmh1!)} / 3.6 = ${f(v1)} m/s`],
      ['המהירות בקטע העבודות:', `v₂ = ${f(n.kmh2!)} / 3.6 = ${f(v2)} m/s`],
      ['אורך קטע העבודות במטרים:', `d = ${f(n.km!)} · 1,000 = ${f(n.km! * 1000)} m`],
    ]
  },
  'velocity-7-gap': (n) => [['כל זמן התנועה של המכונית:', `t = 2 + ${f(n.hold!)} = ${f(n.hold! + 2)} s`]],
  'fall-3-ledge': (n) => {
    const t = Math.sqrt((2 * n.h!) / G)
    return [['המהירות האנכית בפגיעה:', `vᵧ = g · t = ${f(G)} · ${f(t)} = ${f(G * t)} m/s`]]
  },
  'fall-3-window': (n) => [['המהירות האנכית ליד החלון:', `vᵧ = g · t = ${f(G)} · ${f(n.t!)} = ${f(G * n.t!)} m/s`]],
  'fall-3-plane': (n) => [['מהירות המטוס במטר לשנייה:', `v₀ = ${f(n.kmh!)} / 3.6 = ${ms(n.kmh!)} m/s`]],
  'fall-3-impact': (n) => [['זמן הנפילה:', `t = √((2 · h) / g) = √((2 · ${f(n.h!)}) / ${f(G)}) = ${f(Math.sqrt((2 * n.h!) / G))} s`]],
  'fall-3-stairs': (n) => [['המרחק האופקי עד שהכדור פוגע בקו המדרגות:', `x = (2 · ${f(n.v0!)}²) / ${f(G)} = ${f((2 * n.v0! ** 2) / G)} m`]],
  'fall-4-peak': (n) => [['המהירות האנכית בהתחלה:', `vᵧ = v₀ · sin θ = ${f(n.v0!)} · ${f(n.sin!)} = ${f(n.v0! * n.sin!)} m/s`]],
  'newton-1-corner': (n) => [['שני הכוחות באותו כיוון פשוט מתחברים:', `F = ${f(n.x!)} + ${f(n.y!)} = ${f(n.x! + n.y!)} N`]],
  'newton-2-push-and-lift': (n) => [['המשקל:', `W = m · g = ${f(n.mass!)} · ${f(G)} = ${f(n.mass! * G)} N`]],
  'newton-4-through-wall': (n) => [
    ['עובי הקיר במטרים:', `d = ${f(n.cm!)} / 100 = ${f(n.cm! / 100)} m`],
    ['מסת הקליע בקילוגרמים:', `m = ${f(n.g!)} / 1,000 = ${f(n.g! / 1000)} kg`],
  ],
  'newton-5-up': (n) => [
    ['המשקל:', `W = m · g = ${f(n.mass!)} · ${f(G)} = ${f(n.mass! * G)} N`],
    ['הכוח שמאיץ:', `ΣF = m · a = ${f(n.mass!)} · ${f(n.a!)} = ${f(n.mass! * n.a!)} N`],
  ],
  'newton-5-scale': (n) => [
    ['המשקל:', `W = m · g = ${f(n.mass!)} · ${f(G)} = ${f(n.mass! * G)} N`],
    ['הכוח שמאיץ:', `ΣF = m · a = ${f(n.mass!)} · ${f(n.a!)} = ${f(n.mass! * n.a!)} N`],
  ],
  'newton-5-lift-trip': (n) => [['המהירות בסוף ההאצה:', `v = a · t = ${f(n.a!)} · ${f(n.t1!)} = ${f(n.a! * n.t1!)} m/s`]],
  'newton-14-second': (n) => [
    ['משקל המשקולת הראשונה:', `W = m · g = ${f(n.m1!)} · ${f(G)} = ${f(n.m1! * G)} N`],
    ['ההתארכות במטרים:', `Δℓ = ${f(n.m1! * n.u!)} / 100 = ${f((n.m1! * n.u!) / 100)} m`],
  ],
  'newton-10-below': (n) => [['משקל הארגז, ששווה לנורמל:', `N = m · g = ${f(n.mass!)} · ${f(G)} = ${f(n.mass! * G)} N`], ['החיכוך הסטטי המרבי, הגבול:', `fₛ max = μₛ · m · g = ${f(n.mus!)} · ${f(n.mass!)} · ${f(G)} = ${f(n.mus! * n.mass! * G)} N`]],
  'newton-11-pull': (n) => [['המסה של שניהם יחד:', `m = ${f(n.top!)} + ${f(n.bottom!)} = ${f(n.top! + n.bottom!)} kg`]],
  'newton-9-hold': (n) => [['המשקל:', `W = m · g = ${f(n.mass!)} · ${f(G)} = ${f(n.mass! * G)} N`]],
  'newton-7-tension': (n) => [['המסה של שני הקרונות יחד:', `m = ${f(n.front!)} + ${f(n.back!)} = ${f(n.front! + n.back!)} kg`]],
  'newton-13-rough': (n) => [['המסה של שני הארגזים יחד:', `m = ${f(n.front!)} + ${f(n.back!)} = ${f(n.front! + n.back!)} kg`], ['החיכוך על הארגז האחורי:', `f₂ = ${f(n.mu!)} · ${f(n.back!)} · ${f(G)} = ${f(n.mu! * n.back! * G)} N`]],
  'newton-13-three': (n) => [
    ['המסה של שלושת הקרונות יחד:', `m = ${f(n.first!)} + ${f(n.second!)} + ${f(n.third!)} = ${f(n.first! + n.second! + n.third!)} kg`],
    ['המסה שמאחורי החבל הראשון:', `m = ${f(n.second!)} + ${f(n.third!)} = ${f(n.second! + n.third!)} kg`],
  ],
  'newton-13-hanging': (n) => [
    ['משקל הדלי:', `W = m · g = ${f(n.hanging!)} · ${f(G)} = ${f(n.hanging! * G)} N`],
    ['החיכוך על הארגז:', `fₖ = μₖ · m · g = ${f(n.mu!)} · ${f(n.table!)} · ${f(G)} = ${f(n.mu! * n.table! * G)} N`],
    ['המסה של שניהם יחד:', `m = ${f(n.table!)} + ${f(n.hanging!)} = ${f(n.table! + n.hanging!)} kg`],
  ],
  'newton-15-hoist': (n) => [['המתיחות בחוט היא חצי מהכוח על הגלגלת:', `T = F / 2 = ${f(n.F!)} / 2 = ${f(n.F! / 2)} N`]],
  'circle-1-half-lap': () => circleParts(0.25, 4),
  'circle-1-stopwatch': () => circleParts(0.5, 2),
  'circle-2-tighter': () => circleParts(0.5, 2),
  'circle-1-meet': (n) => {
    const t = (2 * Math.PI * n.R!) / (n.v1! + n.v2!)
    return [
      ['הזמן עד הפגישה:', `t = (2 · π · R) / (v₁ + v₂) = (2 · π · ${f(n.R!)}) / (${f(n.v1!)} + ${f(n.v2!)}) = ${f(t)} s`],
      ['חצי הזווית שהראשון עבר, ברדיאנים:', `γ = (v₁ · t) / (2 · R) = (${f(n.v1!)} · ${f(t)}) / (2 · ${f(n.R!)}) = ${f((n.v1! * t) / (2 * n.R!))} rad`],
    ]
  },
  'circle-3-exit-brake': (n) => [['המהירות בכיכר:', `v = (2 · π · R) / T = (2 · π · ${f(n.R!)}) / ${f(n.T!)} = ${f((2 * Math.PI * n.R!) / n.T!)} m/s`]],
  'circle-3-shoe': () => [['הטנגנס מתוך הסינוס והקוסינוס:', 'tan θ = 0.6 / 0.8 = 0.75']],
}

/** המספרים שבהצבה של שורה, בלי התוצאה */
const used = (math = '') => (math.split(' = ').slice(0, -1).join(' ').replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) ?? []).map(Number)
const resultOf = (math = '') => Number(/\d+(\.\d+)?/.exec(math.split(' = ').at(-1)!.replace(/(\d),(?=\d{3})/g, '$1'))?.[0])

export function withLeads(id: string, n: Numbers, solution: Step[]): Step[] {
  const missing = leads[id]?.(n)
  if (!missing) return solution
  const lines = [...solution]
  const left = missing.map(([text, math]): Step => ({ text, math, extra: true }))
  // שלב יכול להסתמך על שלב אחר, ולכן עוברים עד שאין מה להוסיף
  for (let added = true; added; ) {
    added = false
    for (const [i, lead] of left.entries()) {
      const value = resultOf(lead.math)
      const at = lines.findIndex((line) => used(line.math).includes(value))
      if (at < 0 || lines.slice(0, at).some((line) => resultOf(line.math) === value)) continue
      lines.splice(at, 0, lead)
      left.splice(i, 1)
      added = true
      break
    }
  }
  return lines
}
