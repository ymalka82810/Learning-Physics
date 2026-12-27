import { braking, phases, run, rush, steady, via, walk, type Line } from '../../src/engine/film/shots'
import { HEAVY, LIGHT, strength } from '../../src/engine/film/impact'
import type { Clip, Clips } from './types'

/* מהירות ותאוצה. בכל סרטון: מה שנתון בשאלה נשאר כמו שהוא, ורק מה שהתלמיד ענה משתנה. */

/** ק״מ לשעה למטר לשנייה */
const ms = (kmh: number) => kmh / 3.6
const UNROLLED = 'כל הדרך פרוסה כאן בקו ישר.'

/** נוסעים בזמן אמיתי עד הרגע שכתבו, ורואים אם זה כבר קרה */
const at = (x: (t: number) => number, a: number, more: Partial<Line> = {}) => run(x, a, more)
/** לאן מגיעים בזמן T, ודגל במקום שכתבו */
const reach = (x: (t: number) => number, T: number, a: number, more: Partial<Line> = {}) => run(x, T, { flag: a, ...more })
/** מרחק שכתבו, כקו שמתחיל ב־from */
const span = (x: (t: number) => number, T: number, from: number, a: number, more: Partial<Line> = {}) => run(x, T, { since: from, flag: from + a, ...more })
/** מהירות קבועה שכתבו, מול מה שקורה באמת באותו זמן */
const average = (a: number, real: (t: number) => number, T: number, more: Partial<Line> = {}) => run(steady(a), T, { ...more, real: run(real, T, more) })

// שתי רכבות זו לקראת זו. אחרי שנפגשו הן עומדות
function trains(n: { distance: number; speedA: number; speedB: number; delayB?: number }, T: number, speeds = 1, more: Partial<Line> = {}) {
  const [va, vb, wait] = [n.speedA * speeds, n.speedB * speeds, n.delayB ?? 0]
  const meet = (n.distance + vb * wait) / (va + vb)
  const red = (t: number) => va * Math.min(t, meet)
  const blue = (t: number) => n.distance - vb * Math.max(0, Math.min(t, meet) - wait)
  return run(red, T, { who: 'train', name: 'האדומה', others: [{ who: 'bluetrain', name: 'הכחולה', x: blue, back: true, same: true }], ...more })
}
const closing = (n: { speedA: number; speedB: number }) => n.speedA + n.speedB

const meetAt: Clip = (n, a) => trains(n, a / n.speedA, 1, { flag: a })

/** בלימה לפני העץ, מהמהירות שכתבו ובתאוטה הנתונה. מי שלא מספיק לעצור מתנגש בו */
function beforeTree(n: { kmh: number; a: number; d: number }, a: number) {
  const [v, real] = [Math.max(0, a), ms(n.kmh)]
  const way = braking(v, n.a)
  const more = { who: 'car', show: n.d } as const
  if ((v * v) / (2 * n.a) <= n.d) {
    const say =
      Math.abs(v - real) <= 0.01 * real ? undefined
      : `לפי התשובה שלכם המכונית נעצרת ${v > real ? 'קרוב יותר לעץ' : 'רחוק יותר מהעץ'} ממה שקורה באמת.`
    return run(way, v / n.a, { ...more, ...(say && { say, only: true }) })
  }
  const impact = Math.sqrt(v * v - 2 * n.a * n.d)
  const crash = (v - impact) / n.a
  return run((t) => (t < crash ? way(t) : n.d), crash + Math.max(2.5, 0.6 * crash), {
    ...more, crash, impact, only: true,
    say: `לפי התשובה שלכם המכונית לא מספיקה לעצור, ומתנגשת בעץ במהירות של כ־${Math.round(impact * 3.6)} קמ״ש.`,
  })
}

const path = (there: number) => (t: number) => (t <= there ? t : 2 * there - t)

export const velocity: Clips = {
  'units-1-distance': {
    m: (n, a) => reach((t) => t, n.km, a / 1000, { who: 'truck', unit: 'km' }),
    left: (n, a) => span((t) => t, 0.6, 0.6, a, { who: 'truck', unit: 'km', goal: n.km }),
  },
  'units-1-speed': {
    'Δx': (n, a) => reach(steady(ms(n.v)), 10, a, { who: 'car' }),
    'v₂': (n, a) => run(steady(ms(a)), 6, { who: 'car', name: 'העוקפת', others: [{ who: 'car', name: 'אתם', x: steady(ms(n.v)) }] }),
  },
  'units-1-trip': {
    km: (n, a) => reach((t) => (ms(n.v) * t * 60) / 1000, n.minutes, a, { who: 'truck', unit: 'km' }),
    other: (n, a) => reach((t) => ((ms(n.v) + 5) * t * 60) / 1000, n.minutes, a, { who: 'truck', unit: 'km', others: [{ who: 'truck', name: 'הראשונה', x: (t) => (ms(n.v) * t * 60) / 1000 }] }),
  },
  'velocity-1-path': {
    s: (n, a) => walk(path(n.there), n.there + n.back, a, { who: 'person' }),
    'Δx': (n, a) => span(path(n.there), n.there + n.back, 0, a, { who: 'person' }),
  },
  'velocity-1-displacement': {
    x: (n, a) => span(steady(-1, n.there - n.back), a, n.there - n.back, -a, { who: 'person', goal: -20 }),
    's₂': (n, a) => {
      const here = n.there - n.back
      const end = n.there + n.back + here + 20
      return walk(via([0, 0], [n.there, n.there], [n.there + n.back, here], [end, -20]), end, a, { who: 'person' })
    },
  },
  'velocity-1-corner': {
    d: (n, a) => {
      const length = n.east + n.north - a
      const k = length / Math.hypot(n.east, n.north)
      return {
        kind: 'vectors',
        parts: [{ x: n.east, y: 0, text: `${n.east} m` }, { x: 0, y: n.north, text: `${n.north} m` }],
        sum: { x: n.east * k, y: n.north * k, text: `${Number(length.toFixed(1))} m`, mine: true },
      }
    },
    speed: (n, a) => {
      const whole = n.east + n.north + Math.hypot(n.east, n.north)
      return run(steady(a), 40, { who: 'bike', goal: whole, route: true, decor: null, say: UNROLLED })
    },
  },
  'velocity-2-constant': {
    v: (n, a) => run(steady(a), n.time, { who: 'car', goal: n.speed * n.time }),
    'Δx': (n, a) => reach(steady(n.speed), 60, a, { who: 'car' }),
  },
  'velocity-2-two-parts': {
    v: (n, a) => average(a, (t) => n.v1 * Math.min(t, n.t1) + n.v2 * Math.max(0, t - n.t1), n.t1 + n.t2, { who: 'truck' }),
    more: (n, a) => {
      const real = (t: number) => n.v1 * Math.min(t, n.t1) + n.v2 * Math.max(0, t - n.t1)
      return span(steady(n.v1), n.t1 + n.t2, real(n.t1 + n.t2), a, { who: 'truck', others: [{ who: 'truck', name: 'הנסיעה בפועל', x: real }] })
    },
  },
  'velocity-2-pace': {
    u: (n, a) => run(steady(a / 3.6), 60, { who: 'bike', goal: n.v * 60 }),
    t: (n, a) => at(steady(n.v), a * 60, { who: 'bike', goal: n.d * 1000 }),
    x: (n, a) => run((t) => (n.v * t) / 1000, n.m * 60, { who: 'bike', unit: 'km', since: n.d - a, flag: n.d }),
  },
  'velocity-2-halves': {
    'Δt': (n, a) => {
      const first = n.half / n.v1
      return run(via([0, 0], [first, n.half], [2 * first + a, 2 * n.half]), 2 * first + a, { who: 'truck', unit: 'km', others: [{ who: 'truck', name: 'בלי פקק', x: steady(n.v1) }] })
    },
    v: (n, a) => {
      const [first, second] = [n.half / n.v1, n.half / n.v2]
      return average(a, via([0, 0], [first, n.half], [first + second, 2 * n.half]), first + second, { who: 'truck', unit: 'km' })
    },
  },
  'velocity-2-equal': {
    t: (n, a) => at(via([0, 0], [n.d / n.v1, n.d], [n.d / n.v1 + n.d / n.v2, 0]), a, { who: 'person' }),
    u: (n, a) => run(steady(a), n.d / n.v1 + n.d / n.v2, { who: 'person', goal: 2 * n.d, decor: null, route: true, say: UNROLLED }),
  },
  'velocity-3-slope': {
    v: (n, a) => run(steady(a, n.x0), n.time, { goal: n.x0 + n.speed * n.time }),
    t: (n, a) => at(steady(n.speed, n.x0), a, { goal: n.x0 + n.speed * (n.time + 5) }),
  },
  'velocity-3-later': {
    v: (n, a) => run(steady(a, n.x0), n.time, { goal: n.x0 + n.speed * n.time }),
    x: (n, a) => reach(steady(n.speed, n.x0), n.later, a),
  },
  'velocity-3-return': {
    v: (n, a) => run((t) => (t <= n.t2 ? via([0, 0], [n.t1, n.far], [n.t2, n.far])(t) : n.far - a * (t - n.t2)), n.t3, { who: 'taxi', goal: n.home }),
    diff: (n, a) => {
      // מד הדרך של המונית: כל מה שנסעה, גם אחורה
      const way = via([0, 0], [n.t1, n.far], [n.t2, n.far], [n.t3, 2 * n.far - n.home])
      return span(way, n.t3, n.home, a, { who: 'taxi', route: true, say: 'כל מה שהמונית נסעה פרוס כאן בקו ישר. הקו מתחיל בגודל ההעתק.' })
    },
  },
  'velocity-4-when': {
    u: (n, a) => trains(n, n.distance / Math.max(a, 1e-9), a / closing(n)),
    t: (n, a) => trains(n, a),
  },
  'velocity-4-where': { t: (n, a) => trains(n, a), x: meetAt },
  'velocity-4-delay': { 't₁': (n, a) => trains(n, n.delayB + a), x: meetAt },
  'velocity-5-from-rest': {
    a: (n, a) => run(rush(a), n.t, { who: 'car' }),
    v: (n, a) => run(phases([[n.t, n.a], [2, (a - n.a * n.t) / 2]]), n.t + 2, { who: 'car' }),
  },
  'velocity-5-overtake': {
    a: (n, a) => run(rush(a, n.v0), n.t, { who: 'car' }),
    'Δx': (n, a) => reach(rush(n.a, n.v0), n.t, a, { who: 'car' }),
  },
  'velocity-5-tree': {
    v: (n, a) => beforeTree(n, a),
    t: (n, a) => at(braking(ms(n.kmh), n.a), a, { who: 'car', show: n.d }),
    x: (n, a) => run(braking(ms(n.kmh), n.a), ms(n.kmh) / n.a, { who: 'car', since: n.d - a, flag: n.d, say: 'הקו האדום הוא המרחק שכתבתם, עד העץ.' }),
  },
  'velocity-5-two-stages': {
    'v₂': (n, a) => run(phases([[n.t1, n.a1], [n.t2, (a - n.a1 * n.t1) / n.t2]]), n.t1 + n.t2, { who: 'train' }),
    all: (n, a) => reach(phases([[n.t1, n.a1], [n.t2, -n.a2]]), n.t1 + n.t2, a, { who: 'train' }),
  },
  'velocity-6-rectangle': {
    'Δx': (n, a) => reach(steady(n.v), n.t, a, { who: 'truck' }),
    s: (n, a) => reach(steady(n.v), n.t + 5, a, { who: 'truck' }),
  },
  'velocity-6-rise': {
    'Δx₁': (n, a) => reach(phases([[n.t1, n.v / n.t1]]), n.t1, a, { who: 'motorcycle' }),
    'Δx': (n, a) => reach(phases([[n.t1, n.v / n.t1]]), n.t1 + n.t2, a, { who: 'motorcycle' }),
  },
  'velocity-6-station': {
    'Δx': (n, a) => reach(phases([[n.t1, n.v / n.t1], [n.t2, 0], [n.t3, -n.v / n.t3]]), n.t1 + n.t2 + n.t3, a, { who: 'train' }),
    saved: (n, a) => {
      const whole = n.t1 + n.t2 + n.t3
      const stops = phases([[n.t1, n.v / n.t1], [n.t2, 0], [n.t3, -n.v / n.t3]])
      return run(steady(n.v), Math.max(0, whole - a), { who: 'train', name: 'בלי לעצור', goal: stops(whole), others: [{ who: 'train', name: 'הראשונה', x: stops }] })
    },
  },
  'velocity-6-ambulance': {
    a: (n, a) => run(phases([[n.t1, n.v / n.t1], [n.t2 - n.t1, 0], [n.v / Math.max(a, 1e-9), -a]]), n.t2 + n.v / Math.max(a, 1e-9), { who: 'ambulance' }),
    'Δx': (n, a) => reach(phases([[n.t1, n.v / n.t1], [n.t2 - n.t1, 0], [n.t3, -n.v / n.t3]]), n.t2 + n.t3, a, { who: 'ambulance' }),
    'v̄': (n, a) => average(a, phases([[n.t1, n.v / n.t1], [n.t2 - n.t1, 0], [n.t3, -n.v / n.t3]]), n.t2 + n.t3, { who: 'ambulance' }),
  },
  'velocity-7-start': {
    v: (n, a) => run(rush(a / n.t), n.t, { who: 'car' }),
    'Δx': (n, a) => reach(rush(n.a), n.t, a, { who: 'car' }),
    'Δx₂': (n, a) => reach(rush(n.a), 2 * n.t, a, { who: 'car' }),
  },
  'velocity-7-brake': {
    u: (n, a) => average(a, braking(n.v, n.a), n.v / n.a, { who: 'truck' }),
    'Δx': (n, a) => {
      const wall = (n.v * n.v) / (2 * n.a)
      return run(braking(n.v, n.a, wall - a), n.v / n.a, { who: 'truck', since: wall - a, flag: wall, say: 'הנהג מתחיל לבלום במרחק שכתבתם מהמחסום.' })
    },
  },
  'velocity-7-reaction': Object.fromEntries(
    (['x', 'slow'] as const).map((part, i) => [
      part,
      ((n, a) => {
        const wait = n.reaction * (i + 1)
        const brake = braking(n.v, n.a, n.v * wait)
        return reach((t) => (t <= wait ? n.v * t : brake(t - wait)), wait + n.v / n.a, a, { who: 'truck' })
      }) satisfies Clip,
    ]),
  ),
  'velocity-7-cover': {
    'x₁': (n, a) => reach(rush(n.a), n.t1, a, { who: 'car' }),
    'v₁': (n, a) => run(rush(a / n.t1), n.t1, { who: 'car' }),
    t: (n, a) => at(rush(n.a), a, { who: 'car' }),
    'x₂': (n, a) => reach(rush(n.a), n.t2, a, { who: 'car' }),
  },
  'velocity-7-third': {
    a: (n, a) => run(rush(a, n.v0), 3, { who: 'car' }),
    x: (n, a) => span(rush(n.a, n.v0), 6, rush(n.a, n.v0)(5), a, { who: 'car' }),
  },
  'velocity-7-must': {
    'x₀': (n, a) => reach(steady(n.v), n.r, a, { who: 'truck' }),
    x: (n, a) => reach(steady(n.v), n.r + n.t, a, { who: 'truck' }),
    a: (n, a) => run((t) => rush(a)(Math.max(0, t - n.r)), n.r + n.t, { who: 'car', name: 'המכונית', others: [{ who: 'truck', name: 'המשאית', x: steady(n.v) }] }),
  },
  'velocity-7-ramp': {
    t: (n, a) => at(rush(n.a, n.v0), a, { who: 'car', goal: (n.v * n.v - n.v0 * n.v0) / (2 * n.a) }),
    d: (n, a) => {
      const T = (n.v - n.v0) / n.a
      const end = rush(n.a, n.v0)(T)
      return run(rush(n.a, n.v0), T, { who: 'car', since: end - a, flag: end, others: [{ who: 'truck', name: 'המשאית', x: steady(n.v0) }] })
    },
  },
  'velocity-7-headstart': {
    't₁': (n, a) => at(phases([[n.top1 / n.a1, n.a1]]), a, { who: 'car', goal: n.d }),
    't₂': (n, a) => at(phases([[n.top2 / n.a2, n.a2]]), a, { who: 'car', goal: n.d }),
    t: (n, a) => {
      const [first, second] = [phases([[n.top1 / n.a1, n.a1]]), phases([[n.top2 / n.a2, n.a2]])]
      const T = n.top2 / n.a2 / 2 + n.d / n.top2
      return run(second, T, { who: 'car', name: 'מכונית ב', goal: n.d, others: [{ who: 'car', name: 'מכונית א', x: (t) => first(Math.max(0, t - a)) }] })
    },
  },
  'velocity-7-two-cars': {
    d: (n, a) => {
      const second = rush(n.a2)
      return reach(rush(n.a1), n.t, second(n.t) + a, { who: 'car', since: second(n.t), others: [{ who: 'car', name: 'ב', x: second }] })
    },
    T: (n, a) => run(rush(n.a1), a, { who: 'car', others: [{ who: 'car', name: 'ב', x: rush(n.a2) }] }),
  },
  'velocity-7-late-start': {
    'x₀': (n, a) => reach(rush(n.a1), n.delay, a, { who: 'truck' }),
    t: (n, a) => run(rush(n.a1), a, { who: 'truck', others: [{ who: 'motorcycle', x: (t) => (t <= n.delay ? 0 : rush(n.a2)(t - n.delay)) }] }),
    'Δv': (n, a) => {
      const T = n.delay / (1 - Math.sqrt(n.a1 / n.a2))
      // המשאית בתאוצה שלה, והאופנוע מגיע באותו רגע למהירות שיוצאת מההפרש שכתבתם
      return run(rush(n.a1), T, { who: 'truck', others: [{ who: 'motorcycle', x: (t) => (t <= n.delay ? 0 : rush((n.a1 * T + a) / (T - n.delay))(t - n.delay)) }] })
    },
  },
  'velocity-7-trains': {
    'x₁': (n, a) => reach(steady(2 * ms(n.kmh)), n.r, a, { who: 'train', route: true, say: 'כאן רואים בכמה התקצר המרחק: הדרך של שתי הרכבות יחד.' }),
    'x₂': (n, a) => reach(braking(ms(n.kmh), n.a1), ms(n.kmh) / n.a1, a, { who: 'train' }),
    a: (n, a) => {
      const v = ms(n.kmh)
      // המרחק ביניהן כשהבחינו בסכנה, כמו בשאלה: שתי דרכי התגובה ושתי דרכי הבלימה
      const gap = 2 * v * n.r + (v * v) / (2 * n.a1) + (v * v) / (2 * n.a2)
      const way = (decel: number) => (t: number) => (t <= n.r ? v * t : braking(v, decel, v * n.r)(t - n.r))
      const [red, other] = [way(n.a1), way(a)]
      const T = n.r + v / Math.max(1e-9, Math.min(n.a1, a))
      // מתנגשות כשהדרכים יחד מגיעות למרחק שהיה ביניהן
      let hit = 0
      while (hit < T && red(hit) + other(hit) < gap - 0.01) hit += T / 2000
      const until = (t: number) => Math.min(t, hit)
      // המהירות שבה הן מתקרבות ברגע הנגיעה. כשהן רק נעצרות זו מול זו אין התנגשות
      const speed = (way: (t: number) => number) => (way(hit) - way(hit - 0.01)) / 0.01
      const impact = speed(red) + speed(other)
      const crash = hit < T && impact > 1 ? hit : undefined
      const how = strength(impact) < LIGHT ? 'התנגשות קלה' : strength(impact) < HEAVY ? 'התנגשות' : 'התנגשות חזקה מאוד'
      // אחרי הפגיעה נשאר זמן לראות אותה
      const end = crash === undefined ? T : crash + Math.max(2.5, 0.6 * crash)
      const say =
        crash !== undefined ? `${how}! עם הבלימה שכתבתם הרכבות לא מספיקות לעצור, ופוגעות זו בזו במהירות של כ־${Math.round(impact * 3.6)} קמ״ש.`
        : a > n.a2 * 1.01 ? 'הן נעצרו עם רווח ביניהן. בלמתם חזק מהנדרש, ושואלים על התאוטה הקטנה ביותר.'
        : undefined
      return run((t) => red(until(t)), end, { who: 'train', name: 'רכבת א', others: [{ who: 'bluetrain', name: 'רכבת ב', x: (t) => gap - other(until(t)), back: true, same: true }], ...(crash !== undefined && { crash, impact }), ...(say && { say, only: true }) })
    },
  },
  'velocity-7-police': {
    'x₀': (n, a) => reach(steady(n.v), n.r, a, { who: 'truck' }),
    t: (n, a) => at(phases([[n.top / n.a, n.a]]), a, { who: 'police' }),
    x: (n, a) => {
      const chase = phases([[n.r, 0], [n.top / n.a, n.a]])
      const rising = (n.top * n.top) / (2 * n.a)
      const T = n.r + (a <= rising ? Math.sqrt((2 * Math.max(0, a)) / n.a) : n.top / n.a + (a - rising) / n.top)
      return run(chase, T, { who: 'police', flag: a, others: [{ who: 'truck', name: 'המשאית', x: steady(n.v) }] })
    },
  },
  'velocity-7-roadworks': {
    t: (n, a) => at(phases([[(ms(n.kmh1) - ms(n.kmh2)) / n.a, -n.a]], ms(n.kmh1)), a, { who: 'car' }),
    T: (n, a) => at(roadworks(n).x, a, { who: 'car', goal: roadworks(n).whole }),
    'Δt': (n, a) => {
      const { x, whole, T } = roadworks(n)
      return run(steady(ms(n.kmh1)), Math.max(0, T - a), { who: 'car', name: 'בלי להאט', goal: whole, others: [{ who: 'car', name: 'הנהג', x }] })
    },
  },
  'velocity-7-gap': {
    'x₁': (n, a) => reach(dash(n.va), 2 + n.hold, a, { who: 'car' }),
    'x₂': (n, a) => reach((t) => dash(n.vb)(t - n.r), 2 + n.hold, a, { who: 'truck' }),
    d: (n, a) => {
      const T = 2 + n.hold
      const [car, truck] = [dash(n.va), (t: number) => a + dash(n.vb)(t - n.r)]
      let hit = 0
      while (hit < T && car(hit) < truck(hit) - 0.01) hit += T / 2000
      return run((t) => car(Math.min(t, hit)), T, { who: 'car', others: [{ who: 'truck', name: 'המשאית', x: (t) => truck(Math.min(t, hit)), same: true }] })
    },
  },

  // שאלות מהתרגול
  'velocity-2-units': {
    v: (_, a) => run(steady(a), 10, { who: 'person' }),
    'Δx': (n, a) => reach(steady(ms(n.kmh)), n.minutes * 60, a, { who: 'person' }),
    t: (n, a) => at(steady(ms(n.kmh)), a * 60, { who: 'person', goal: ms(n.kmh) * n.after * 60 }),
  },
  'velocity-5-stop': {
    // הזמן עד העצירה נתון, ולכן רק המהירות משתנה לפי התשובה
    v: (n, a) => run(braking(Math.max(0, a), Math.max(0, a) / n.t), n.t, { who: 'motorcycle' }),
    a: (n, a) => run(braking(ms(n.kmh), a), ms(n.kmh) / Math.max(a, 1e-9), { who: 'motorcycle' }),
    'Δx': (n, a) => reach(braking(ms(n.kmh), ms(n.kmh) / n.t), n.t, a, { who: 'motorcycle' }),
  },
  'velocity-7-onward': {
    a: (n, a) => run(rush(a), n.t1, { who: 'car' }),
    'v₁': (n, a) => run(phases([[n.t1, n.a], [n.later - n.t1, (a - n.a * n.t1) / (n.later - n.t1)]]), n.later, { who: 'car' }),
    t: (n, a) => at(rush(n.a), a, { who: 'car', goal: rush(n.a)(n.t2) }),
    'v₂': (n, a) => run(rush((a * a) / (2 * rush(n.a)(n.t3))), Math.sqrt((2 * rush(n.a)(n.t3)) / Math.max(1e-9, (a * a) / (2 * rush(n.a)(n.t3)))), { who: 'car', goal: rush(n.a)(n.t3) }),
  },
  'velocity-7-seconds': {
    a: (n, a) => run(rush(a, n.v0), 5, { who: 'car' }),
    'v₀': (n, a) => run(rush(n.a, a), 5, { who: 'car' }),
  },
  'velocity-6-three': {
    a: (n, a) => run(phases([[n.t1, a]], n.v0), n.t1, { who: 'car' }),
    x: (n, a) => reach(phases([[n.t1, (n.v - n.v0) / n.t1]], n.v0), n.t1 + 2, a, { who: 'car' }),
    'v̄': (n, a) => {
      const whole = n.t1 + n.t2 + n.t3
      return average(a, phases([[n.t1, (n.v - n.v0) / n.t1], [n.t2, 0], [n.t3, -n.v / n.t3]], n.v0), whole, { who: 'car' })
    },
  },
  'velocity-7-chase': {
    v: (_, a) => run(steady(a), 5, { who: 'bus' }),
    t: (n, a) => at(rush(n.a), a, { who: 'car', others: [{ who: 'bus', name: 'האוטובוס', x: steady(ms(n.kmh)) }] }),
    x: (n, a) => run(rush(n.a), Math.sqrt((2 * Math.max(0, a)) / n.a), { who: 'car', flag: a, others: [{ who: 'bus', name: 'האוטובוס', x: steady(ms(n.kmh)) }] }),
    u: (n, a) => {
      const T = (2 * ms(n.kmh)) / n.a
      return run(rush(a / T), T, { who: 'car', others: [{ who: 'bus', name: 'האוטובוס', x: steady(ms(n.kmh)) }] })
    },
  },
  'velocity-2-back': {
    L: (n, a) => walk(via([0, 0], [n.t1, n.v1 * n.t1], [n.t1 + n.t2, n.v1 * n.t1 - n.v2 * n.t2]), n.t1 + n.t2, a, { who: 'person' }),
    u: (n, a) => run(steady(a), n.t1 + n.t2, { who: 'person', goal: n.v1 * n.t1 + n.v2 * n.t2, route: true, say: UNROLLED }),
    'v̄': (n, a) => average(a, via([0, 0], [n.t1, n.v1 * n.t1], [n.t1 + n.t2, n.v1 * n.t1 - n.v2 * n.t2]), n.t1 + n.t2, { who: 'person' }),
  },
  'velocity-7-race': {
    't₁': (n, a) => at(phases([[n.top1 / n.a1, n.a1]]), a, { who: 'car', goal: n.d }),
    't₂': (n, a) => at(phases([[n.top2 / n.a2, n.a2]]), a, { who: 'car', goal: n.d }),
    d: (n, a) => {
      const [first, second] = [phases([[n.top1 / n.a1, n.a1]]), phases([[n.top2 / n.a2, n.a2]])]
      const T = n.top1 / n.a1 / 2 + n.d / n.top1
      return run(second, T, { who: 'car', name: 'מכונית ב', since: n.d - a, flag: n.d, others: [{ who: 'car', name: 'מכונית א', x: first }] })
    },
  },
}

/** ניסוח אחד לקטע העבודות: האטה, מהירות קבועה לאורך הקטע, והאצה בחזרה */
function roadworks(n: { kmh1: number; kmh2: number; a: number; km: number }) {
  const [fast, slow] = [ms(n.kmh1), ms(n.kmh2)]
  const change = (fast - slow) / n.a
  const cruise = (n.km * 1000) / slow
  const x = phases([[change, -n.a], [cruise, 0], [change, n.a]], fast)
  const T = 2 * change + cruise
  return { x, T, whole: x(T) }
}

/** מגיעים למהירות v תוך 2 שניות ושומרים עליה */
function dash(v: number) {
  const x = phases([[2, v / 2]])
  return (t: number) => (t <= 0 ? 0 : x(t))
}
