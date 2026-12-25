import { fly, type Air } from '../../src/engine/film/shots'
import { G } from '../../src/physics/dynamics'
import type { Clips } from './types'

/* נפילה וזריקות. התנועה היא לפי g של התלמיד, ורק מה שהוא ענה משתנה. */

type Point = readonly [number, number]
const fallT = (h: number) => Math.sqrt((2 * Math.max(0, h)) / G)
/** זריקה מגובה y0 במהירות אנכית vy ואופקית vx, ונשארים על הקרקע */
const toss = (y0: number, vy = 0, vx = 0, asked = G) => {
  const g = Math.max(1e-3, asked)
  const land = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * y0))) / g
  return (t: number): Point => {
    const time = y0 > 0 || vy > 0 ? Math.min(t, land) : t
    return [vx * time, Math.max(0, y0 + vy * time - (g * time * time) / 2)]
  }
}
/** כמו toss, אבל על כל הזמן שעד הנחיתה */
const landing = (y0: number, vy = 0, g = G) => (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * y0))) / g

/** נופלים מגובה h, ומגיעים לקרקע במהירות v: התאוצה היא זו שנותנת את זה */
function arrives(h: number, v: number, up = 0, vx = 0, more: Partial<Air> = {}) {
  const g = Math.max(0.5, (v * v - up * up) / (2 * h))
  const T = Math.min(landing(h, up, g), 4 * landing(h, up))
  return fly(toss(h, up, vx, g), T, { from: h, ...more })
}
/** מה שקורה באמת, עד הרגע שכתבו */
const until = (y0: number, vy: number, vx: number, a: number, more: Partial<Air> = {}) => fly(toss(y0, vy, vx), a, { from: y0, ...more })
/** זריקה מהקרקע בזווית */
const kick = (vx: number, vy: number, more: Partial<Air> = {}) => fly(toss(0, vy, vx), Math.max(0.2, (2 * vy) / G), { from: 0, start: 'none', look: 'ball', ...more })

const stairs = (n: { v0: number; d: number }, T: number, more: Partial<Air> = {}) => {
  // המדרגה הראשונה שהכדור מגיע אליה
  const first = Math.floor((2 * n.v0 ** 2) / (G * n.d) - 1e-9) + 1
  const count = first + 2
  const top = count * n.d
  const floor = (x: number) => Math.max(0, top - Math.max(0, Math.ceil(x / n.d - 1e-9)) * n.d)
  return fly((t) => {
    const land = Math.sqrt((2 * first * n.d) / G)
    const time = Math.min(t, land)
    const x = n.v0 * time
    return [x, Math.max(floor(x), top - (G * time * time) / 2)]
  }, T, {
    from: top,
    start: 'none',
    look: 'ball',
    draw(c, px, py) {
      c.fillStyle = '#c9b79a'
      c.strokeStyle = '#6e4522'
      for (let i = 0; i <= count; i++) {
        const [left, right] = [i === 0 ? 0 : px((i - 1) * n.d), px(i * n.d)]
        c.fillRect(left, py(top - i * n.d), right - left, py(0) - py(top - i * n.d))
        c.strokeRect(left, py(top - i * n.d), right - left, py(0) - py(top - i * n.d))
      }
    },
    ...more,
  })
}

const oblique = (n: { v0: number; cos: number; sin: number }) => ({ vx: n.v0 * n.cos, vy: n.v0 * n.sin })

export const fall: Clips = {
  'fall-1-speed': {
    v: (n, a) => fly(toss((G * n.t ** 2) / 2, 0, 0, a / n.t), n.t, { from: (G * n.t ** 2) / 2, look: 'stone' }),
    u: (n, a) => {
      const from = (G * n.t ** 2) / 2
      return fly((t) => [0, Math.max(0, from - a * t)], n.t, { from, look: 'stone', real: fly(toss(from), n.t, { from, look: 'stone' }) })
    },
  },
  'fall-1-height': {
    u: (n, a) => {
      const from = (G * n.t ** 2) / 2
      return fly((t) => [0, Math.max(0, from - a * t)], n.t, { from, look: 'stone', start: 'well', real: fly(toss(from), n.t, { from, look: 'stone', start: 'well' }) })
    },
    h: (n, a) => {
      const from = (G * n.t ** 2) / 2
      return fly(toss(from), n.t, { from, look: 'stone', start: 'well', height: from - a, heightText: `${a} m מתחת לשפה` })
    },
  },
  'fall-1-lake': {
    v: (n, a) => arrives(n.h, a, 0, 0, { look: 'weight' }),
    air: (n, a) => until(n.h, 0, 0, a, { look: 'weight' }),
    d: (n, a) => {
      const [t1, v] = [fallT(n.h), G * fallT(n.h)]
      const depth = v * n.t
      return fly((t) => [0, t <= t1 ? n.h - (G * t * t) / 2 : Math.max(-depth, -v * (t - t1))], t1 + n.t, { from: n.h, look: 'weight', height: -a, heightText: `עומק ${a} m` })
    },
  },
  'fall-1-impact': {
    v: (n, a) => arrives(n.h, a, 0, 0, { look: 'hammer', start: 'scaffold' }),
    'h₂': (n, a) => fly(toss(n.h), fallT(n.h), { from: n.h, look: 'hammer', start: 'scaffold', height: a, heightText: `בחצי הזמן הוא בגובה ${Number(a.toFixed(2))} m` }),
  },
  'fall-2-top': {
    t: (n, a) => until(0, n.v0, 0, a, { look: 'ball' }),
    T: (n, a) => until(0, n.v0, 0, a, { look: 'ball' }),
  },
  'fall-2-height': {
    h: (n, a) => fly(toss(0, n.v0), n.v0 / G, { from: 0, look: 'ball', height: a }),
    s: (n, a) => fly(toss(0, n.v0), (2 * n.v0) / G, { from: 0, look: 'ball', height: a / 2, heightText: `${a} m הלוך ושוב: עד כאן` }),
  },
  'fall-2-down': {
    u: (n, a) => {
      const from = n.v0 * n.t + (G * n.t ** 2) / 2
      return fly(toss(from, -n.v0, 0, (a - n.v0) / n.t), n.t, { from, look: 'weight' })
    },
    y: (n, a) => {
      const from = n.v0 * n.t + (G * n.t ** 2) / 2
      return fly(toss(from, -n.v0), n.t, { from, look: 'weight', height: from - a, heightText: `${a} m מתחת` })
    },
    d: (n, a) => {
      const T = (n.v - n.v0) / G
      const from = 1.3 * (n.v0 * T + (G * T * T) / 2)
      return fly(toss(from, -n.v0), T, { from, look: 'weight', height: from - a, heightText: `${a} m מתחת` })
    },
  },
  'fall-2-later': {
    y: (n, a) => fly(toss(0, n.v0), n.t, { from: 0, look: 'firework', height: a }),
    rest: (n, a) => {
      const now = toss(0, n.v0)(n.t)[1]
      const rising = n.t * G < n.v0
      const line = rising ? (a + now) / 2 : a
      return fly(toss(0, n.v0), (2 * n.v0) / G, { from: 0, look: 'firework', height: line, heightText: rising ? 'לפי דבריכם כאן השיא' : `${a} m` })
    },
  },
  'fall-2-balloon': {
    H: (n, a) => fly(toss(n.h, n.u), landing(n.h, n.u), { from: n.h, start: 'balloon', look: 'sack', height: a }),
    v: (n, a) => arrives(n.h, a, n.u, 0, { start: 'balloon', look: 'sack' }),
    t: (n, a) => until(n.h, n.u, 0, a, { start: 'balloon', look: 'sack' }),
  },
  'fall-2-meet': {
    t: (n, a) => meeting(n, a),
    y: (n, a) => meeting(n, n.h / (n.a + n.b), { height: a }),
    v: (n, a) => {
      const T = n.h / (n.a + n.b)
      const low = toss(0, n.b, 0, (n.b - a) / T)
      return fly((t) => low(Math.min(t, T)), T, { from: 0, start: 'none', look: 'ball', others: [{ look: 'ball', at: (t) => toss(n.h, -n.a)(Math.min(t, T)) }] })
    },
  },
  'fall-2-together': {
    first: (n, a) => until(n.h, 0, 0, a, { look: 'stone' }),
    second: (n, a) => {
      // השנייה נזרקת אחרי d שניות, ונשארת באוויר a שניות
      const v = (n.h - (G * a * a) / 2) / Math.max(1e-9, a)
      const second = toss(n.h, -v)
      return fly((t) => (t < n.d ? [3, n.h] : [3, second(t - n.d)[1]]), Math.max(fallT(n.h), n.d + a), { from: n.h, look: 'stone', others: [{ look: 'stone', name: 'הראשונה', at: toss(n.h) }] })
    },
    'v₀': (n, a) => {
      const second = toss(n.h, -a)
      return fly((t) => (t < n.d ? [3, n.h] : [3, second(t - n.d)[1]]), Math.max(fallT(n.h), n.d + landing(n.h, -a)), { from: n.h, look: 'stone', others: [{ look: 'stone', name: 'הראשונה', at: toss(n.h) }] })
    },
  },
  'fall-2-rocket': {
    v: (n, a) => rocket(n, a),
    H: (n, a) => rocket(n, Math.sqrt(2 * n.a * n.h), { height: a }),
    T: (n, a) => ({ ...rocket(n, Math.sqrt(2 * n.a * n.h)), T: a }),
  },
  'fall-3-time': {
    t: (n, a) => until(n.h, 0, n.v0, a, { start: 'roof', look: 'ball' }),
    x: (n, a) => fly(toss(n.h, 0, n.v0), fallT(n.h), { from: n.h, start: 'roof', look: 'ball', flag: a }),
  },
  'fall-3-range': {
    x: (n, a) => fly(toss(n.h, 0, n.v0), fallT(n.h), { from: n.h, look: 'parcel', flag: a }),
    v_y: (n, a) => {
      const g = Math.max(0.5, (a * a) / (2 * n.h))
      return fly(toss(n.h, 0, n.v0, g), Math.min(fallT(n.h) * 4, landing(n.h, 0, g)), { from: n.h, look: 'parcel' })
    },
    u: (n, a) => fly(toss(n.h, 0, a), fallT(n.h), { from: n.h, look: 'parcel', goal: 2 * n.v0 * fallT(n.h) }),
  },
  'fall-3-table': {
    v: (n, a) => table(n, a),
    t: (n, a) => ({ ...table(n, Math.sqrt(n.v0 ** 2 - 2 * n.a * n.l)), T: slide(n, Math.sqrt(n.v0 ** 2 - 2 * n.a * n.l)) + a }),
    x: (n, a) => ({ ...table(n, Math.sqrt(n.v0 ** 2 - 2 * n.a * n.l)), flag: n.l + a, flagText: `${a} m מהקצה` }),
  },
  'fall-3-aim': {
    'v₀': (n, a) => fly(toss(n.h, 0, a), fallT(n.h), { from: n.h, start: 'roof', look: 'bag', goal: n.v0 * fallT(n.h) }),
    // התיק השני נזרק מגג גבוה פי 4 אל אותו מזרן
    u: (n, a) => fly(toss(4 * n.h, 0, a), fallT(4 * n.h), { from: 4 * n.h, start: 'roof', look: 'bag', goal: n.v0 * fallT(n.h) }),
  },
  'fall-3-plane': {
    t: (n, a) => until(n.h, 0, n.kmh / 3.6, a, { start: 'plane', look: 'parcel' }),
    x: (n, a) => fly(toss(n.h, 0, n.kmh / 3.6), fallT(n.h), { from: n.h, start: 'plane', look: 'parcel', flag: a }),
    d: (n, a) => fly(toss(n.h, 0, n.kmh / 3.6), fallT(n.h), { from: n.h, start: 'plane', look: 'parcel', others: [{ look: 'truck', at: (t) => [a + n.u * t, 0] }] }),
  },
  'fall-3-impact': {
    x: (n, a) => fly(toss(n.h, 0, n.v0), fallT(n.h), { from: n.h, start: 'drone', look: 'parcel', flag: a }),
    v: (n, a) => {
      const g = Math.max(0.5, (a * a - n.v0 ** 2) / (2 * n.h))
      return fly(toss(n.h, 0, n.v0, g), Math.min(fallT(n.h) * 4, landing(n.h, 0, g)), { from: n.h, start: 'drone', look: 'parcel' })
    },
  },
  'fall-3-stairs': {
    t: (n, a) => stairs(n, a),
    x: (n, a) => stairs(n, Math.sqrt((2 * (Math.floor((2 * n.v0 ** 2) / (G * n.d) - 1e-9) + 1) * n.d) / G), { flag: a }),
    n: (n, a) => stairs(n, Math.sqrt((2 * (Math.floor((2 * n.v0 ** 2) / (G * n.d) - 1e-9) + 1) * n.d) / G), { flag: (a - 0.5) * n.d, flagText: `מדרגה ${a}` }),
  },
  'fall-4-components': {
    'vₓ': (n, a) => kick(a, oblique(n).vy),
    'vᵧ': (n, a) => kick(oblique(n).vx, a),
  },
  'fall-4-peak': {
    't₁': (n, a) => kick(oblique(n).vx, oblique(n).vy, { T: a }),
    h: (n, a) => kick(oblique(n).vx, oblique(n).vy, { height: a }),
  },
  'fall-4-range': {
    't₂': (n, a) => kick(oblique(n).vx, oblique(n).vy, { T: a }),
    'Δx': (n, a) => kick(oblique(n).vx, oblique(n).vy, { flag: a }),
  },
  'fall-4-wall': {
    t: (n, a) => kick(oblique(n).vx, oblique(n).vy, { T: a, draw: wall(oblique(n).vx * n.t) }),
    h: (n, a) => kick(oblique(n).vx, oblique(n).vy, { height: a, draw: wall(oblique(n).vx * n.t) }),
  },

  // שאלות מהתרגול
  'fall-1-tower': {
    v: (n, a) => fly(toss(n.h, 0, 0, a / n.t), n.t, { from: n.h, start: 'tower', look: 'stone' }),
    y: (n, a) => fly(toss(n.h), n.t, { from: n.h, start: 'tower', look: 'stone', height: n.h - a, heightText: `${a} m מתחת לראש` }),
    h: (n, a) => fly(toss(n.h), n.t, { from: n.h, start: 'tower', look: 'stone', height: a }),
  },
  'fall-2-round-trip': {
    t: (n, a) => until(0, n.v0, 0, a, { look: 'ball' }),
    h: (n, a) => fly(toss(0, n.v0), (2 * n.v0) / G, { from: 0, look: 'ball', height: a }),
    down: (n, a) => until(0, n.v0, 0, a, { look: 'ball' }),
  },
  'fall-1-last-second': {
    T: (n, a) => until((G * n.T * n.T) / 2, 0, 0, a, { look: 'stone' }),
    H: (_, a) => fly(toss(a), fallT(a), { from: a, look: 'stone' }),
  },
  'fall-2-roof': {
    t: (n, a) => until(n.h, n.v0, 0, a, { start: 'roof', look: 'stone' }),
    u: (n, a) => arrives(n.h, a, n.v0, 0, { start: 'roof', look: 'stone' }),
    T: (n, a) => until(n.h, n.v0, 0, a, { start: 'roof', look: 'stone' }),
  },
  'fall-3-ledge': {
    t: (n, a) => until(n.h, 0, n.v0, a, { start: 'roof', look: 'ball' }),
    'Δx': (n, a) => fly(toss(n.h, 0, n.v0), fallT(n.h), { from: n.h, start: 'roof', look: 'ball', flag: a }),
    v: (n, a) => {
      const g = Math.max(0.5, (a * a - n.v0 ** 2) / (2 * n.h))
      return fly(toss(n.h, 0, n.v0, g), Math.min(fallT(n.h) * 4, landing(n.h, 0, g)), { from: n.h, start: 'roof', look: 'ball' })
    },
  },
  'fall-3-window': {
    'v₀': (n, a) => thrown(n, a, G),
    v: (n, a) => thrown(n, n.v0, Math.max(0, Math.sqrt(Math.max(0, a * a - n.v0 ** 2)) / n.t)),
  },
}

/** האבן שחולפת ליד החלון. החלון עומד במקום שהשאלה נותנת */
function thrown(n: { t: number; v0: number }, vx: number, g: number): Air {
  const top = (G * n.t * n.t * 1.6) / 2
  const g_ = Math.max(0.5, g)
  return fly(toss(top, 0, vx, g_), Math.min(landing(top, 0, g_), 3 * fallT(top)), {
    from: top,
    look: 'stone',
    draw(c, px, py) {
      const [x, y] = [px(n.v0 * n.t), py(top - (G * n.t * n.t) / 2)]
      c.fillStyle = '#e3cfae'
      c.fillRect(x - 16, y - 24, 32, 36)
      c.fillStyle = '#8fd0f5'
      c.fillRect(x - 10, y - 18, 20, 24)
    },
  })
}

function meeting(n: { h: number; a: number; b: number }, T: number, more: Partial<Air> = {}): Air {
  const meet = n.h / (n.a + n.b)
  return fly((t) => toss(0, n.b)(Math.min(t, meet)), T, { from: 0, start: 'none', look: 'ball', others: [{ look: 'ball', at: (t) => toss(n.h, -n.a)(Math.min(t, meet)) }], ...more })
}

/** החלק שניתק: עולה עם הרקטה עד h, שם מהירותו v, ומשם לבדו */
function rocket(n: { a: number; h: number }, v: number, more: Partial<Air> = {}): Air {
  const t1 = (2 * n.h) / Math.max(1e-9, v)
  const after = toss(n.h, v)
  const T = t1 + landing(n.h, v)
  return fly((t) => (t <= t1 ? [0, (n.h * t * t) / (t1 * t1)] : after(t - t1)), T, { from: 0, start: 'none', look: 'rocket', ...more })
}

const slide = (n: { v0: number; l: number }, v: number) => (2 * n.l) / Math.max(1e-9, n.v0 + v)

/** מחליקים על השולחן מ־v0 למהירות v בקצה, ומשם נופלים */
function table(n: { v0: number; l: number; h: number }, v: number): Air {
  const t1 = slide(n, v)
  const a = (n.v0 - v) / t1
  const after = toss(n.h, 0, v)
  return fly((t) => (t <= t1 ? [n.v0 * t - (a * t * t) / 2, n.h] : [n.l + after(t - t1)[0], after(t - t1)[1]]), t1 + fallT(n.h), { from: n.h, start: 'table', look: 'parcel' })
}

const wall = (x: number): Air['draw'] => (c, px, py) => {
  c.fillStyle = '#b4735a'
  c.fillRect(px(x) - 5, py(3), 10, py(0) - py(3))
}

