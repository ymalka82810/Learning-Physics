import { braking, fly, phases, push, run, rush, steady, type Line, type Pull, type Push } from '../../src/engine/film/shots'
import { G } from '../../src/physics/dynamics'
import type { Clips } from './types'

/*
 * כוחות. מציירים את כל הכוחות, ואת הכוח שהתלמיד ענה במקום הכוח האמיתי. התאוצה מחושבת מהם (F = ma),
 * ולכן כוח לא נכון מזיז את הגוף בדיוק כמו שהיה מזיז אותו.
 */

const n2 = (value: number) => Number(value.toFixed(2))
const right = (N: number, text = `${n2(N)} N`, more: Partial<Pull> = {}): Pull => ({ to: 'right', N, text, ...more })
const left = (N: number, text = `${n2(N)} N`, more: Partial<Pull> = {}): Pull => ({ to: 'left', N, text, ...more })
const up = (N: number, text = `${n2(N)} N`, more: Partial<Pull> = {}): Pull => ({ to: 'up', N, text, ...more })
const down = (N: number, text = `${n2(N)} N`): Pull => ({ to: 'down', N, text })
const weight = (m: number) => down(m * G, 'mg')
const mine = { mine: true }

/** התאוצה (או השקול) נתונים בתשובה, והכוחות המצוירים הם מה שנתון בשאלה */
const goes = (m: number, forces: Pull[], a: number, more: Partial<Push> = {}) => push(m, forces, { a, ...more })
/** שקול הכוחות שכתבו, כחץ נוסף */
const total = (m: number, forces: Pull[], F: number, more: Partial<Push> = {}) => goes(m, [...forces, right(F, `ΣF = ${n2(F)} N`, mine)], F / m, more)

/** מגיעים למהירות v בזמן T, מול התאוצה האמיתית */
const speeds = (v: number, T: number, more: Partial<Line> = {}) => run(rush(v / T), T, more)
const reach = (x: (t: number) => number, T: number, a: number, more: Partial<Line> = {}) => run(x, T, { flag: a, ...more })
/** זמן שכתבו: רואים את מה שקורה עד אליו */
const at = (x: (t: number) => number, a: number, more: Partial<Line> = {}) => run(x, a, more)

/** ארגז על משטח אופקי: נדחף ב־F, והחיכוך f. בלי f הוא הגדול ביותר שיש, לפי הנורמל */
const floor = (m: number, F: number, f: number, more: Partial<Push> = {}, mineOf: 'F' | 'f' | null = null) =>
  push(m, [right(F, `F = ${n2(F)} N`, mineOf === 'F' ? mine : {}), left(f, `f = ${n2(f)} N`, mineOf === 'f' ? mine : {}), up(m * G, 'N'), weight(m)], more)

/** גוף במעלית: משקל, והכוח מלמטה (או מהחבל) */
const lift = (m: number, N: number, a: number, more: Partial<Push> = {}, text = `N = ${n2(N)} N`) => push(m, [up(N, text, mine), weight(m)], { inside: { up: a }, ...more })

/** מדרון שיורד ימינה (angle חיובי) */
const incline = (m: number, angle: number, forces: Pull[], more: Partial<Push> = {}) => push(m, [weight(m), ...forces], { angle, ...more })

/** גוף תלוי: משקל, ומה שמחזיק אותו */
const hung = (m: number, T: number, text = `T = ${n2(T)} N`, more: Partial<Push> = {}) => push(m, [up(T, text, mine), weight(m)], { hanging: true, ...more })

const G_MOON = 1.6

export const newton: Clips = {
  'newton-1-opposite': {
    'ΣF': (n, a) => total(40, [right(n.right), left(n.left)], a, { look: 'sofa' }),
    'ΣF₂': (n, a) => total(40, [right(n.right), right(n.left)], a, { look: 'sofa' }),
  },
  'newton-1-three': {
    'ΣF': (n, a) => total(900, [right(n.a), right(n.b), left(n.left)], a, { look: 'car' }),
    'ΣF₂': (n, a) => total(900, [right(n.a), right(n.b), right(n.a), left(n.left)], a, { look: 'car' }),
  },
  'newton-1-corner': {
    'F₂': (n, a) => total(200, [right(n.x), left(n.y)], a, { look: 'raft', floor: 'water' }),
    less: (n, a) => {
      const length = n.x + n.y - a
      const k = length / Math.hypot(n.x, n.y)
      return { kind: 'vectors', parts: [{ x: n.x, y: 0, text: `${n.x} N` }, { x: 0, y: n.y, text: `${n.y} N` }], sum: { x: n.x * k, y: n.y * k, text: `${n2(length)} N`, mine: true } }
    },
  },
  'newton-1-ropes': {
    'T₁': (n, a) => ropes(n, n.m, a, (n.m * G * n.cos) / n.sin, 1),
    'T₂': (n, a) => ropes(n, n.m, (n.m * G) / n.sin, a, 2),
    'mₘₐₓ': (n, a) => {
      const need = (a * G) / n.sin
      return ropes(n, a, Math.min(n.max, need), Math.min(n.max, need) * n.cos, null, {
        say: need > n.max * 1.001 ? 'המסה שכתבתם גדולה מדי: החבל לא מחזיק אותה.' : 'החבל מחזיק, אבל אפשר לתלות עוד.',
      })
    },
  },
  'newton-1-hanging-in-truck': {
    a: (n, a) => plumb(n.m, (n.m * G) / 0.8, a, 'T'),
    T: (n, a) => plumb(n.m, a, G * 0.75, `T = ${n2(a)} N`),
  },
  'newton-2-count': {
    n: () => ({ kind: 'plain', say: 'כאן רואים את כל הכוחות שפועלים על הגוף. ספרו אותם.' }),
    F: (n, a) => push(n.mass, [right(30, 'T'), left(30, 'f'), up(a, `N = ${n2(a)} N`, mine), weight(n.mass)]),
  },
  'newton-2-lift': {
    N: (n, a) => push(n.mass, [up(n.up), up(a, `N = ${n2(a)} N`, mine), weight(n.mass)], { look: 'suitcase' }),
    F: (n, a) => {
      const floorPush = Math.max(0, n.mass * G - a)
      return push(n.mass, [up(a, `F = ${n2(a)} N`, mine), up(floorPush, 'N'), weight(n.mass)], { look: 'suitcase', say: a < n.mass * G * 0.99 ? 'עם הכוח הזה המזוודה עוד נשארת על הרצפה.' : undefined })
    },
  },
  'newton-2-push-and-lift': {
    N: (n, a) => push(n.mass, [down(n.down), up(n.up), up(a, `N = ${n2(a)} N`, mine), weight(n.mass)]),
    'N₂': (n, a) => push(n.mass, [up(n.up), up(a, `N = ${n2(a)} N`, mine), weight(n.mass)]),
  },
  'newton-3-glide': {
    v: (n, a) => run(steady(a), n.time, { who: 'sled' }),
    'Δx': (n, a) => reach(steady(n.speed), n.time, a, { who: 'sled' }),
  },
  'newton-3-balance': {
    F: (n, a) => push(4000, [right(n.engine), left(n.road), left(a, `${n2(a)} N`, mine)], { look: 'truck', v: n.speed }),
    'F₂': (n, a) => push(4000, [right(a, `${n2(a)} N`, mine), left(n.road), left(2 * (n.engine - n.road), 'אוויר ×2')], { look: 'truck', v: n.speed }),
  },
  'newton-3-launch': {
    'Δx₂': (n, a) => {
      const x = phases([[n.t1, n.a], [n.t2, 0]])
      return run(x, n.t1 + n.t2, { who: 'rocket', space: true, since: x(n.t1), flag: x(n.t1) + a })
    },
    'Δx': (n, a) => reach(phases([[n.t1, n.a], [n.t2, 0]]), n.t1 + n.t2, a, { who: 'rocket', space: true }),
  },
  'newton-3-belt': {
    a: (_, a) => run(braking(12, a), 12 / Math.max(a, 1e-9), { who: 'car' }),
    // בתוך המכונית: הנוסע מתקרב ללוח בתאוצה של המכונית
    t: (n, a) => at(rush(n.a), a, { who: 'person', goal: n.d }),
    u: (n, a) => run(rush((a * a) / (2 * n.d)), (2 * n.d) / Math.max(a, 1e-9), { who: 'person', goal: n.d }),
  },
  'newton-4-acceleration': {
    a: (n, a) => goes(n.mass, [right(n.force)], a, { look: 'sled', floor: 'ice' }),
    v: (_, a) => speeds(a, 3, { who: 'sled' }),
  },
  'newton-4-net-force': {
    a: (n, a) => goes(n.mass, [right(n.force), left(n.resistance)], a, { look: 'sled' }),
    v: (_, a) => speeds(a, 4, { who: 'sled' }),
    'F₂': (n, a) => push(n.mass, [right(a, `F = ${n2(a)} N`, mine), left(n.resistance)], { look: 'sled', v: 3 }),
  },
  'newton-4-clay': {
    v: (n, a) => dropped(n.h, a, 'crate'),
    a: (n, a) => push(n.m, [up(n.m * (G + a), 'N', mine), weight(n.m)]),
    N: (n, a) => push(n.m, [up(a, `N = ${n2(a)} N`, mine), weight(n.m)]),
  },
  'newton-4-pull': {
    F: (n, a) => push(n.mass, [right(a, `F = ${n2(a)} N`, mine), left(n.resistance)], { look: 'sled' }),
    'Δx': (n, a) => reach(rush(n.speed / n.time), n.time, a, { who: 'sled' }),
  },
  'newton-4-two-pulls': {
    'v₁': (n, a) => speeds(a, n.t1, { who: 'sled' }),
    'v₂': (n, a) => run(phases([[n.t1, n.F1 / n.m], [n.t2, (a - (n.F1 / n.m) * n.t1) / n.t2]]), n.t1 + n.t2, { who: 'sled' }),
    x: (n, a) => reach(phases([[n.t1, n.F1 / n.m], [n.t2, n.F2 / n.m]]), n.t1 + n.t2, a, { who: 'sled' }),
  },
  'newton-4-toss': {
    a: (n, a) => push(n.m, [up(n.m * (G + a), 'F', mine), weight(n.m)], { look: 'weight', hanging: true }),
    v: (n, a) => {
      const rise = (a * n.dt) / 2
      return fly((t) => [0, t <= n.dt ? (a * t * t) / (2 * n.dt) : Math.max(0, rise + a * (t - n.dt) - (G * (t - n.dt) ** 2) / 2)], n.dt + (a + Math.sqrt(a * a + 2 * G * rise)) / G, { look: 'weight', start: 'none', from: 0 })
    },
    h: (n, a) => {
      const acc = n.F / n.m - G
      const [v, start] = [acc * n.dt, (acc * n.dt * n.dt) / 2]
      return fly((t) => [0, t <= n.dt ? (acc * t * t) / 2 : Math.max(0, start + v * (t - n.dt) - (G * (t - n.dt) ** 2) / 2)], n.dt + (2 * v) / G, { look: 'weight', start: 'none', from: 0, height: start + a, heightText: `${a} m מעל העזיבה` })
    },
  },
  'newton-4-bounce': {
    v: (n, a) => dropped(n.h, a, 'ball'),
    a: (n, a) => push(n.m, [up(n.m * (G + a), 'N', mine), weight(n.m)], { look: 'ball' }),
    N: (n, a) => push(n.m, [up(a, `N = ${n2(a)} N`, mine), weight(n.m)], { look: 'ball' }),
  },
  'newton-5-weight': {
    // על הרצפה הדוחפת בכוח mg: משקל אחר לא מתאזן איתה
    W: (n, a) => push(n.mass, [up(n.mass * G, 'N'), down(a, `W = ${n2(a)} N`)], { look: 'sack' }),
    N: (n, a) => push(n.mass, [up(a, `N = ${n2(a)} N`, mine), weight(n.mass)], { look: 'sack' }),
  },
  'newton-5-up': {
    N: (n, a) => lift(n.mass, a, n.a),
    'N₂': (n, a) => lift(n.mass, a, -n.a),
  },
  'newton-5-scale': {
    a: (n, a) => lift(n.mass, n.mass * (G + n.a), a, { look: 'person' }),
    'N₂': (n, a) => lift(n.mass, a, -n.a, { look: 'person' }),
  },
  'newton-5-scales': {
    m: (n, a) => lift(a, n.m * (G + n.up), n.up, { look: 'person' }, 'N'),
    N: (n, a) => lift(n.m, a, n.up, { look: 'person' }),
  },
  'newton-5-cable': {
    'M₁': (n, a) => cable(n, a),
    'M₂': (n, a) => cable(n, n.M + a),
    k: (n, a) => cable(n, n.M + 70 * a),
  },
  'newton-6-crash': {
    F: (n, a) => push(n.truck, [left(a, `${n2(a)} N`, mine)], { look: 'truck' }),
    'F₂': (n, a) => push(n.truck, [left(a, `${n2(a)} N`, mine)], { look: 'truck' }),
  },
  'newton-6-skaters': {
    'a₂': (n, a) => goes(n.m2, [right(n.force)], a, { look: 'person', floor: 'ice' }),
    'v₂': (_, a) => speeds(a, 2, { who: 'person' }),
  },
  'newton-6-ratio': {
    'a₂': (n, a) => goes(n.m2, [right(n.m1 * n.a1, 'F')], a, { look: 'boat', floor: 'water' }),
    gap: (n, a) => {
      const first = n.a1 * 2
      return run(rush((first + a) / 2), 2, { who: 'boat', name: 'השנייה', others: [{ who: 'boat', name: 'הראשונה', x: rush(-n.a1), back: true }] })
    },
  },
  'newton-7-together': {
    a: (n, a) => goes(n.front + n.back, [right((n.front + n.back) * n.a)], a, { look: 'cart' }),
    T: (n, a) => push(n.back, [right(a, `T = ${n2(a)} N`, mine)], { look: 'cart' }),
  },
  'newton-7-tension': {
    T: (n, a) => push(n.back, [right(a, `T = ${n2(a)} N`, mine)], { look: 'wagon' }),
    'ΣF': (n, a) => goes(n.front, [right((n.front + n.back) * n.a), left(n.back * n.a, 'T'), right(a, `ΣF = ${n2(a)} N`, mine)], a / n.front, { look: 'wagon' }),
  },
  'newton-7-atwood': {
    a: (n, a) => atwood(n, a),
    T: (n, a) => hung(n.a, a),
    x: (n, a) => {
      const acc = ((n.b - n.a) * G) / (n.a + n.b)
      const h = 1.5 * (acc * n.t * n.t) / 2
      return { ...atwood(n, acc), height: h - a, heightText: `${a} m מתחת להתחלה` }
    },
  },
  'newton-7-rope-limit': {
    F: (n, a) => {
      const acc = a / (n.front + n.back)
      const torn = n.back * acc > n.back * n.a * 1.001
      return run(rush(acc), 4, {
        who: 'car',
        name: 'המכונית',
        // כבל שנקרע משאיר את הנגרר מאחור
        others: [{ who: 'trailer', name: torn ? 'הכבל נקרע' : 'הנגרר', x: torn ? () => -6 : (t) => rush(acc)(t) - 6, same: true }],
        say: torn ? 'בכוח שכתבתם הכבל נקרע.' : 'הכבל מחזיק, אבל מותר למשוך חזק יותר.',
      })
    },
    T: (n, a) => push(n.back, [right(a, `T = ${n2(a)} N`, mine)], { look: 'trailer' }),
  },
  'newton-7-detach': {
    a: (n, a) => atwood({ a: n.M, b: n.M + n.d }, a),
    v: (n, a) => atwood({ a: n.M, b: n.M + n.d }, a / n.t),
    x: (n, a) => {
      const v = ((n.d * G) / (2 * n.M + n.d)) * n.t
      const h = v * n.T * 1.5
      return fly((t) => [1, Math.max(0, h - v * t)], n.T, { look: 'weight', start: 'none', from: h, height: h - a, heightText: `${a} m מתחת` })
    },
  },
  'newton-8-force': {
    f: (n, a) => push(n.mass, [right(n.mu * n.mass * G, 'F'), left(a, `f = ${n2(a)} N`, mine), up(n.mass * G, 'N'), weight(n.mass)], { look: 'cupboard', v: 1 }),
    F: (n, a) => goes(n.mass, [right(a, `F = ${n2(a)} N`, mine), left(n.mu * n.mass * G, 'f')], (a - n.mu * n.mass * G) / n.mass, { look: 'cupboard', v: 1 }),
  },
  'newton-8-acceleration': {
    a: (n, a) => goes(n.mass, [right(100), left(n.mu * n.mass * G, 'f')], a, { v: 2 }),
    F: (n, a) => floor(n.mass, a, n.mu * n.mass * G, { v: 3 }, 'F'),
  },
  'newton-8-skid': {
    t: (n, a) => at(braking(n.v, n.mu * G), a, { who: 'car' }),
    'Δx': (n, a) => reach(braking(n.v, n.mu * G), n.v / (n.mu * G), a, { who: 'car' }),
  },
  'newton-8-measure-friction': {
    a: (n, a) => run(rush(a), n.t, { who: 'box', goal: n.h }),
    'μ': (n, a) => {
      const acc = (2 * n.h) / n.t ** 2
      return push(n.M, [right(n.m * (G - acc), 'T'), left(a * n.M * G, `μ = ${a}`, mine), up(n.M * G, 'N'), weight(n.M)], { a: (n.m * (G - acc) - a * n.M * G) / n.M })
    },
    T: (n, a) => hung(n.m, a),
  },
  'newton-8-push-and-let-go': {
    v: (n, a) => speeds(a, n.t, { who: 'crate' }),
    'x₁': (n, a) => reach(rush(n.F / n.m - n.mu * G), n.t, a, { who: 'crate' }),
    x: (n, a) => {
      const acc = n.F / n.m - n.mu * G
      return reach(phases([[n.t, acc], [(acc * n.t) / (n.mu * G), -n.mu * G], [1, 0]]), n.t + (acc * n.t) / (n.mu * G), a, { who: 'crate' })
    },
  },
  'newton-10-max': {
    F: (n, a) => floor(n.mass, a, Math.min(a, n.mus * n.mass * G), { look: 'cupboard', say: a < n.mus * n.mass * G * 0.99 ? 'בדחיפה הזאת הארון עוד לא זז, ואפשר לדחוף חזק יותר.' : undefined }, 'F'),
    'fₛ': (n, a) => floor(n.mass, (n.mus * n.mass * G) / 2, a, { look: 'cupboard' }, 'f'),
  },
  'newton-10-below': {
    'fₛ': (n, a) => floor(n.mass, (n.mus * n.mass * G * n.part) / 10, a, {}, 'f'),
    'F₂': (n, a) => {
      const limit = n.mus * n.mass * G
      const F = (limit * n.part) / 10 + a
      return floor(n.mass, F, Math.min(F, limit), { say: F < limit * 0.99 ? 'עם התוספת הזאת הארגז עוד לא הגיע לגבול.' : undefined }, 'F')
    },
  },
  'newton-10-push-harder': {
    'Fₘᵢₙ': (n, a) => {
      const limit = n.s * n.m * G
      return floor(n.m, a, a > limit ? n.k * n.m * G : a, { say: a < limit * 0.99 ? 'בכוח הזה הארגז עוד לא זז.' : undefined }, 'F')
    },
    'fₛ': (n, a) => floor(n.m, n.F1, a, {}, 'f'),
    a: (n, a) => goes(n.m, [right(n.F2), left(n.k * n.m * G, 'f')], a),
  },
  'newton-10-start': {
    'fₖ': (n, a) => floor(n.mass, 120, a, { v: 1 }, 'f'),
    a: (n, a) => goes(n.mass, [right(120), left(n.muk * n.mass * G, 'f')], a),
  },
  'newton-10-wall': {
    'fₛ': (n, a) => wallBook(n.m, (n.m * G) / n.mu, a),
    'Fₘᵢₙ': (n, a) => wallBook(n.m, a, Math.min(n.m * G, n.mu * a), a > (n.m * G) / n.mu * 1.01 ? 'הספר נשאר, אבל מספיק ללחוץ פחות.' : undefined),
    a: (n, a) => wallBook(n.m, n.F2, n.m * (G - a)),
  },
  'newton-11-limit': {
    a: (n, a) => aboard(n.mu, a, 'אפשר להאיץ יותר, והארגז עדיין לא יחליק.'),
    u: (_, a) => speeds(a, 2, { who: 'truck' }),
  },
  'newton-11-ride': {
    'fₛ': (n, a) => push(n.mass, [right(a, `f = ${n2(a)} N`, mine), up(n.mass * G, 'N'), weight(n.mass)], { inside: { along: n.a } }),
    a: (n, a) => aboard(n.mu, a, 'בתאוצה הזאת הארגז עוד לא מחליק.'),
  },
  'newton-11-pull': {
    a: (n, a) => aboard(n.mu, a, 'בתאוצה הזאת עוד נשארים יחד, ואפשר יותר.'),
    F: (n, a) => aboard(n.mu, a / (n.top + n.bottom), 'בכוח הזה עוד נשארים יחד, ואפשר יותר.'),
  },
  'newton-11-not-to-slide': {
    'aₘₐₓ': (n, a) => aboard(n.mu, a, 'בתאוצה הזאת המזוודה עוד לא מחליקה, ואפשר יותר.', 'suitcase'),
    'F₁': (n, a) => aboard(n.mu, a / (n.top + n.bottom), 'בכוח הזה המזוודה עוד לא מחליקה, ואפשר יותר.', 'suitcase'),
    'F₂': (n, a) => {
      // דוחפים את המזוודה, והעגלה נגררת רק בחיכוך
      const limit = n.mu * n.top * G
      const needed = (a * n.bottom) / (n.top + n.bottom)
      const f = Math.min(needed, limit)
      return push(n.top, [right(a, `F = ${n2(a)} N`, mine), left(f, 'f'), up(n.top * G, 'N'), weight(n.top)], {
        look: 'suitcase',
        inside: { along: f / n.bottom },
        say: needed < limit * 0.99 ? 'בכוח הזה המזוודה עוד לא מחליקה, ואפשר יותר.' : undefined,
      })
    },
  },
  'newton-11-stuck-on-cart': {
    a: (n, a) => onDoor(n.m, n.mu, n.m * a, a, 'בתאוצה הזאת הארגז לא נופל, אבל מספיקה פחות.'),
    N: (n, a) => onDoor(n.m, n.mu, a, a / n.m, 'בכוח הזה הארגז לא נופל, אבל מספיק פחות.'),
    F: (n, a) => onDoor(n.m, n.mu, (n.m * a) / (n.M + n.m), a / (n.M + n.m), 'בכוח הזה הארגז לא נופל, אבל מספיק פחות.'),
  },
  'newton-9-smooth': {
    a: (n, a) => incline(n.mass, n.angle, [up(n.mass * G * n.cos, 'N')], { a, look: 'sledder' }),
    v: (n, a) => run(rush(a / 2), 2, { who: 'sledder', angle: -n.angle }),
  },
  'newton-9-hold': {
    F: (n, a) => incline(n.mass, n.angle, [left(a, `F = ${n2(a)} N`, mine), up(n.mass * G * n.cos, 'N')], { look: 'fridge' }),
    N: (n, a) => incline(n.mass, n.angle, [left(n.mass * G * n.sin, 'F'), up(a, `N = ${n2(a)} N`, mine)], { look: 'fridge' }),
  },
  'newton-9-ramp': {
    L: (n, a) => {
      const acc = G * (0.6 - 0.8 * n.mu)
      return reach(rush(acc), Math.sqrt((2 * n.h) / 0.6 / acc), a, { who: 'crate', angle: -37 })
    },
    a: (n, a) => run(rush(a), Math.sqrt((2 * n.h) / 0.6 / (G * (0.6 - 0.8 * n.mu))), { who: 'crate', angle: -37 }),
    v: (n, a) => {
      const L = n.h / 0.6
      return run(rush((a * a) / (2 * L)), (2 * L) / Math.max(a, 1e-9), { who: 'crate', angle: -37, goal: L })
    },
  },
  'newton-9-rough': {
    a: (n, a) => run(rush(a), 3, { who: 'crate', angle: -n.angle }),
    far: (n, a) => reach(rush(G * (n.sin - n.mu * n.cos)), 3, a, { who: 'crate', angle: -n.angle }),
  },
  'newton-9-up-and-back': {
    x: (n, a) => {
      const acc = G * (0.6 + 0.8 * 0.45)
      return reach(braking(n.v, acc), n.v / acc, a, { who: 'box', angle: 37 })
    },
    a: (n, a) => {
      const [upA, downA] = [G * (0.6 + 0.8 * 0.45), G * (0.6 - 0.8 * 0.45)]
      const d = n.v ** 2 / (2 * upA)
      return run(rush(a), Math.sqrt((2 * d) / downA), { who: 'box', angle: -37 })
    },
    u: (n, a) => {
      const d = n.v ** 2 / (2 * G * (0.6 + 0.8 * 0.45))
      return run(rush((a * a) / (2 * d)), (2 * d) / Math.max(a, 1e-9), { who: 'box', angle: -37, goal: d })
    },
  },
  'newton-12-climb': {
    'F₂': (n, a) => incline(n.mass, -n.angle, [right(a, `F = ${n2(a)} N`, mine), up(n.mass * G * n.cos, 'N')], { v: 1 }),
    a: (n, a) => incline(n.mass, -n.angle, [right(160), up(n.mass * G * n.cos, 'N')], { a }),
  },
  'newton-12-drag': {
    'fₖ': (n, a) => {
      const N = n.mass * G * n.cos
      return incline(n.mass, -n.angle, [right(n.mass * G * n.sin + n.mu * N, 'F'), left(a, `f = ${n2(a)} N`, mine), up(N, 'N')], { v: 1 })
    },
    F: (n, a) => {
      const N = n.mass * G * n.cos
      return incline(n.mass, -n.angle, [right(a, `F = ${n2(a)} N`, mine), left(n.mu * N, 'f'), up(N, 'N')], { v: 1 })
    },
  },
  'newton-12-horizontal': {
    F: (n, a) => level(n, a, (n.mass * G) / n.cos, 'F'),
    N: (n, a) => level(n, (n.mass * G * n.sin) / n.cos, a, 'N'),
  },
  'newton-12-hold-and-release': {
    F: (n, a) => level({ mass: n.m, sin: 0.6, cos: 0.8, angle: 37 }, a, (n.m * G) / 0.8, 'F'),
    N: (n, a) => level({ mass: n.m, sin: 0.6, cos: 0.8, angle: 37 }, n.m * G * 0.75, a, 'N'),
    x: (n, a) => reach(rush(G * 0.6), n.t, a, { who: 'barrel', angle: -37 }),
  },
  'newton-12-pushing-down': {
    'a₁': (_, a) => run(rush(a), 1.5, { who: 'crate', angle: -37 }),
    a: (_, a) => run(rush(a), 1.5, { who: 'crate', angle: -37 }),
    N: (n, a) => incline(n.m2, 37, [up(n.m2 * G * 0.8, 'N'), left(n.mu2 * n.m2 * G * 0.8, 'f'), right(a, `${n2(a)} N`, mine)]),
  },
  'newton-13-touching': {
    a: (n, a) => goes(n.a + n.b, [right(n.F)], a),
    'N₁': (n, a) => push(n.b, [right(a, `N = ${n2(a)} N`, mine)]),
    'N₂': (n, a) => push(n.a, [left(a, `N = ${n2(a)} N`, mine)]),
  },
  'newton-13-rough': {
    a: (n, a) => goes(n.front + n.back, [right(60), left(n.mu * (n.front + n.back) * G, 'f')], a),
    T: (n, a) => push(n.back, [right(a, `T = ${n2(a)} N`, mine), left(n.mu * n.back * G, 'f')]),
  },
  'newton-13-three': {
    'T₂': (n, a) => push(n.third, [right(a, `T = ${n2(a)} N`, mine)], { look: 'wagon' }),
    'T₁': (n, a) => push(n.second + n.third, [right(a, `T = ${n2(a)} N`, mine)], { look: 'wagon' }),
  },
  'newton-13-hanging': {
    a: (_, a) => run(rush(a), 2, { who: 'box' }),
    T: (n, a) => hung(n.hanging, a, `T = ${n2(a)} N`, { look: 'bucket' }),
  },
  'newton-14-force': {
    F: (n, a) => ({ kind: 'spring', stretch: a / n.k, given: n.x, load: `F = ${n2(a)} N`, hand: true }),
    'F₂': (n, a) => ({ kind: 'spring', stretch: a / n.k, given: 2 * n.x, load: `F = ${n2(a)} N`, hand: true }),
  },
  'newton-14-constant': {
    F: (n, a) => ({ kind: 'spring', stretch: (a / (n.m * G)) * n.x, given: n.x, load: `F = ${n2(a)} N` }),
    k: (n, a) => ({ kind: 'spring', stretch: (n.m * G) / Math.max(a, 1e-9), given: n.x, load: `k = ${n2(a)} N/m` }),
  },
  'newton-14-second': {
    k: (n, a) => ({ kind: 'spring', stretch: (100 * n.m1 * G) / Math.max(a, 1e-9), given: n.m1 * n.u, load: `k = ${n2(a)} N/m` }),
    'Δℓ': (n, a) => ({ kind: 'spring', stretch: a, given: n.m2 * n.u, load: `${n.m2} kg` }),
  },
  'newton-14-lift': {
    F: (n, a) => ({ kind: 'spring', stretch: (a / n.k) * 100, given: ((n.m * (G + n.a)) / n.k) * 100, load: `F = ${n2(a)} N` }),
    'Δℓ': (n, a) => ({ kind: 'spring', stretch: a, given: ((n.m * (G + n.a)) / n.k) * 100, load: `${n.m} kg` }),
  },

  'newton-15-board': {
    'a₁': (n, a) => push(n.m, [right(n.mu * n.m * G, 'f'), up(n.m * G, 'N'), weight(n.m)], { a }),
    'a₂': (n, a) => push(n.M, [right(n.F, `F = ${n2(n.F)} N`), left(n.mu * n.m * G, 'f')], { a }),
  },
  'newton-15-hoist': {
    'a₁': (n, a) => hung(n.m1, n.F / 2, 'T', { look: 'sack', a }),
    'a₂': (n, a) => hung(n.m2, n.F / 2, 'T', { look: 'sack', a }),
  },
  'newton-15-mover': {
    x: (n, a) => reach(rush(2 * n.d), Math.SQRT2, a, { who: 'box' }),
    'a₂': (n, a) => hung(n.M, n.M * G - n.M * a, '2T', { a: -a }),
    'a₁': (n, a) => push(n.m, [right(n.m * a, `T = ${n2(n.m * a)} N`, mine), up(n.m * G, 'N'), weight(n.m)], { look: 'box' }),
  },
  'newton-15-climb': {
    'aₘᵢₙ': (n, a) => {
      const T = n.m * (G + a)
      return push(n.M, [up(T, `T = ${n2(T)} N`, mine), up(Math.max(0, n.M * G - T), 'N'), weight(n.M)], { say: T < n.M * G * 0.99 ? 'בתאוצה הזאת המשא עוד לא מתרומם.' : undefined })
    },
    T: (n, a) => hung(n.m, a, `T = ${n2(a)} N`, { look: 'worker' }),
    a: (n, a) => hung(n.M, n.m * (G + n.a), 'T', { a }),
  },

  // שאלות מהתרגול
  'newton-4-push-and-run': {
    a: (n, a) => goes(n.m, [right(n.F)], a),
    v: (n, a) => speeds(a, n.T, { who: 'crate' }),
    x: (n, a) => reach(rush(n.F / n.m), n.T, a, { who: 'crate' }),
  },
  'newton-4-release': {
    a: (n, a) => goes(n.m, [right(n.F), left(n.k)], a),
    v: (n, a) => speeds(a, n.T, { who: 'crate' }),
    t: (n, a) => {
      const v = ((n.F - n.k) / n.m) * n.T
      return at(braking(v, n.k / n.m), a, { who: 'crate' })
    },
  },
  'newton-4-turn-back': {
    a: (n, a) => goes(n.m, [right(n.F)], a, { v: -1 }),
    t: (n, a) => at(rush(n.F / n.m, -n.v), a, { who: 'box', back: false }),
    T: (n, a) => at(rush(n.F / n.m, -n.v), a, { who: 'box', goal: 0 }),
  },
  'newton-5-planets': {
    W: (n, a) => push(n.m, [up(n.m * G, 'N'), down(a, `W = ${n2(a)} N`)]),
    'Wₘ': (n, a) => push(n.m, [up(n.m * G_MOON, 'N'), down(a, `W = ${n2(a)} N`)]),
    'gₓ': (n, a) => push(n.m, [up(n.m * n.x, 'N'), down(n.m * a, `g = ${n2(a)}`)]),
  },
  'newton-4-through-wall': {
    a: (n, a) => bullet(n, a),
    F: (n, a) => bullet(n, a / (n.g / 1000)),
  },
  'newton-5-lift-trip': {
    'N₁': (n, a) => lift(n.m, a, n.a, { look: 'sack' }),
    'N₂': (n, a) => lift(n.m, a, -(n.a * n.t1) / n.t3, { look: 'sack' }),
    H: (n, a) => {
      const y = phases([[n.t1, n.a], [n.t2, 0], [n.t3, -(n.a * n.t1) / n.t3]])
      const T = n.t1 + n.t2 + n.t3
      return fly((t) => [0, y(Math.min(t, T))], T, { look: 'sack', start: 'none', from: 0, height: a })
    },
  },
  'newton-8-slide-to-stop': {
    a: (n, a) => run(braking(n.v, a), n.v / Math.max(a, 1e-9), { who: 'crate' }),
    t: (n, a) => at(braking(n.v, n.k * G), a, { who: 'crate' }),
    x: (n, a) => reach(braking(n.v, n.k * G), n.v / (n.k * G), a, { who: 'crate' }),
  },
  'newton-8-angled-pull': {
    N: (n, a) => angled(n, a, n.k * (n.m * G - 0.6 * n.F), 'N'),
    f: (n, a) => angled(n, n.m * G - 0.6 * n.F, a, 'f'),
    a: (n, a) => ({ ...angled(n, n.m * G - 0.6 * n.F, n.k * (n.m * G - 0.6 * n.F), null), a }),
  },
}

/** asked: איזה חבל שאלו עליו. רק עליו כתוב מספר */
function ropes(n: { sin: number; angle: number }, m: number, slanted: number, level: number, asked: 1 | 2 | null, more: Partial<Push> = {}) {
  return push(m, [right(slanted, asked === 1 ? `T₁ = ${n2(slanted)} N` : 'T₁', { tip: n.angle, mine: asked === 1 }), left(level, asked === 2 ? `T₂ = ${n2(level)} N` : 'T₂', { mine: asked === 2 }), weight(m)], { look: 'lantern', hanging: true, ...more })
}

/** משקולת בחוט שנוטה 37° מהאנך, בתוך משאית שמאיצה */
function plumb(m: number, T: number, a: number, text: string) {
  return push(m, [right(T, text, { tip: 53 }), weight(m)], { look: 'weight', hanging: true, inside: { along: a } })
}

/** נופלים מגובה h ופוגעים במהירות v */
function dropped(h: number, v: number, look: 'crate' | 'ball') {
  const g = Math.max(0.5, (v * v) / (2 * h))
  const T = Math.min(v / g, 4 * Math.sqrt((2 * h) / G))
  return fly((t) => [0, Math.max(0, h - (g * t * t) / 2)], T, { from: h, look })
}

function cable(n: { M: number; L: number; a: number }, mass: number) {
  const most = n.L * (G + n.a)
  const need = mass * (G + n.a)
  const T = Math.min(need, most)
  return push(mass, [up(T, `T = ${n2(T)} N`), weight(mass)], {
    hanging: true,
    look: 'box',
    inside: { up: n.a },
    text: `${n2(mass)} kg`,
    say: need > most * 1.001 ? 'עם המסה הזאת הכבל כבר לא מצליח להאיץ את המעלית.' : need < most * 0.99 ? 'הכבל מחזיק, אבל אפשר להעמיס עוד.' : undefined,
  })
}

function atwood(n: { a: number; b: number }, acc: number) {
  const T = 2
  const h = Math.max(1, Math.abs((((n.b - n.a) * G) / (n.a + n.b)) * T * T) * 0.75)
  return fly((t) => [0, Math.max(0, h - (acc * t * t) / 2)], T, {
    look: 'weight',
    start: 'none' as const,
    from: h,
    others: [{ look: 'weight' as const, at: (t: number) => [1, h + (acc * t * t) / 2] as const }],
  })
}

/** משטח של משאית או לוח שמאיץ ב־a, והגוף שעליו מקבל חיכוך של לכל היותר μmg */
function aboard(mu: number, a: number, under: string, look: 'crate' | 'suitcase' = 'crate') {
  const m = 10
  const f = m * Math.min(a, mu * G)
  return push(m, [right(f, 'f'), up(m * G, 'N'), weight(m)], { look, inside: { along: a }, say: a < mu * G * 0.99 ? under : undefined })
}

/** ארגז צמוד לדופן של עגלה: הדופן לוחצת ב־N, והחיכוך מחזיק לכל היותר μN */
function onDoor(m: number, mu: number, N: number, a: number, over: string) {
  return push(m, [right(N, `N = ${n2(N)} N`, mine), up(Math.min(m * G, mu * N), 'f'), weight(m)], { inside: { along: a }, hanging: true, say: mu * N > m * G * 1.01 ? over : undefined })
}

function wallBook(m: number, F: number, f: number, say?: string) {
  return push(m, [up(f, `f = ${n2(f)} N`), right(F, 'F'), left(F, 'N'), weight(m)], { look: 'book', hanging: true, say })
}

/** גוף על מדרון שמוחזק בכוח אופקי */
function level(n: { mass: number; sin: number; cos: number; angle: number }, F: number, N: number, which: 'F' | 'N') {
  return incline(n.mass, n.angle, [left(F, `F = ${n2(F)} N`, { flat: true, mine: which === 'F' }), up(N, which === 'N' ? `N = ${n2(N)} N` : 'N', { mine: which === 'N' })], { look: 'barrel' })
}

function angled(n: { m: number; F: number }, N: number, f: number, which: 'N' | 'f' | null) {
  return push(n.m, [right(n.F, `F = ${n.F} N`, { tip: 37 }), left(f, which === 'f' ? `f = ${n2(f)} N` : 'f', { mine: which === 'f' }), up(N, which === 'N' ? `N = ${n2(N)} N` : 'N', { mine: which === 'N' }), weight(n.m)])
}

/** קליע שעובר בקיר, או נעצר בתוכו אם התאוטה גדולה מדי */
function bullet(n: { cm: number; a: number }, decel: number) {
  const [v, d] = [n.a, n.cm / 100]
  const stop = (v * v) / (2 * Math.max(decel, 1e-9))
  const T = stop >= d ? (v - Math.sqrt(Math.max(0, v * v - 2 * decel * d))) / Math.max(decel, 1e-9) : v / decel
  const x = decel > 0 ? braking(v, decel) : steady(v)
  return run(x, T > 0 ? T : d / v, { who: 'bullet', unit: 'm', goal: d })
}
