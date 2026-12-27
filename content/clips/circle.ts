import { braking, fly, rush, round, run, type Round } from '../../src/engine/film/shots'
import { G } from '../../src/physics/dynamics'
import { FREQ } from '../circle/symbols'
import { loopBottom } from '../circle/5-vertical'
import { brakeAccel, cutSpeed, dropHeight, enterRadius, enterSpeed, exitSpeed, fallTime, coneSpeed, meetTime, type Cone, type Cut, type Drop, type Enter, type Exit, type Meet, type Scale } from '../extra/circle-mixed'
import type { Clips } from './types'

/*
 * תנועה מעגלית. מהירות, זמן או זווית שכתבו משנים כמה מתקדמים על המעגל.
 * כוח או תאוצה שכתבו משנים את רדיוס המסלול, לפי r = v² / a: כוח חלש מדי יוצא מהמעגל, וחזק מדי נכנס פנימה.
 */

const TWO = 2 * Math.PI
const even = (v: number) => (t: number) => v * t
const faster = (a: number) => (t: number) => (a * t * t) / 2
/** רדיוס המסלול כשהתאוצה אל המרכז היא a */
const bent = (v: number, a: number) => (a > 1e-9 ? (v * v) / a : Infinity)
const top = Math.PI / 2
/** זמן הצפייה: לפחות זמן מחזור אחד, ולא יותר משמונה שניות */
const some = (R: number, v: number) => Math.min(8, (TWO * R) / v)

/** מהירות קבועה v, והתשובה היא התאוצה אל המרכז */
const pulled = (R: number, v: number, a: number, more: Partial<Round> = {}) => round(R, even(v), some(R, v), { r: bent(v, a), ...more })
/** והתשובה היא כוח, על גוף שמסתו m */
const held = (R: number, v: number, m: number, F: number, more: Partial<Round> = {}) => pulled(R, v, F / m, more)
const spins = (R: number, w: number, T: number, more: Partial<Round> = {}) => round(R, even(w * R), T, more)

/** נפילה אופקית מגובה h במהירות v, במשך T */
const thrown = (h: number, v: number, T = fallTime(h), more = {}) => fly((t) => [v * Math.min(t, T), Math.max(0, h - (G * t * t) / 2)], T, { from: h, look: 'ball', ...more })
/** איזו מהירות אופקית נותנת את מהירות הפגיעה u */
const sideways = (u: number, h: number) => Math.sqrt(Math.max(0, u * u - (G * fallTime(h)) ** 2))

export const circle: Clips = {
  'circle-1-turns': {
    T: (n, a) => spins(n.R, TWO / Math.max(a, 1e-3), Math.min(8, (n.time / n.turns) * 2), { who: 'child', link: 'arm' }),
    [FREQ[0]!]: (n, a) => spins(n.R, TWO * a, Math.min(8, (n.time / n.turns) * 2), { who: 'child', link: 'arm' }),
  },
  'circle-1-speed': {
    s: (n, a) => round(n.R, even((TWO * n.R) / n.T), n.T, { mark: a, who: 'child', link: 'arm' }),
    v: (n, a) => round(n.R, even(a), n.T, { who: 'child', link: 'arm' }),
  },
  'circle-1-horses': {
    'ω': (n, a) => spins(n.r2, a, n.T, { who: 'child', link: 'arm' }),
    'Δv': (n, a) => round(n.r2, even((TWO / n.T) * n.r1 + a), n.T, { who: 'child', link: 'arm' }),
  },
  'circle-1-disc': {
    'ω': (n, a) => spins(n.R, a, Math.min(8, 60 / n.rpm), { who: 'coin', link: 'arm' }),
    t: (n, a) => {
      const w = (TWO * n.rpm) / 60
      return round(n.R, even(w * n.R), Math.max(0, a), { mark: (n.R * n.angle * Math.PI) / 180, who: 'coin', link: 'arm' })
    },
  },
  'circle-2-accel': {
    'aᵣ': (n, a) => pulled(n.R, n.v, a, { who: 'car' }),
    'aᵣ₂': (n, a) => pulled(n.R, 2 * n.v, a, { who: 'car' }),
  },
  'circle-2-force': {
    'aᵣ': (n, a) => pulled(n.R, n.v, a, { link: 'rope' }),
    T: (n, a) => held(n.R, n.v, n.m, a, { link: 'rope' }),
  },
  'circle-2-period': {
    'ω': (n, a) => spins(n.R, a, Math.min(8, n.T * 2), { link: 'rope' }),
    T: (n, a) => held(n.R, (TWO * n.R) / n.T, n.m, a, { link: 'rope' }),
  },
  'circle-2-snap': {
    v: (n, a) => snaps(n, a),
    [FREQ[0]!]: (n, a) => snaps(n, TWO * n.R * a),
  },
  'circle-3-curve': {
    'aᵣ': (n, a) => pulled(n.R, n.v, a, { who: 'car' }),
    f: (n, a) => held(n.R, n.v, n.m, a, { who: 'car' }),
  },
  'circle-3-grip': {
    'aₘₐₓ': (n, a) => pulled(n.R, Math.sqrt(n.mu * G * n.R), a, { who: 'car' }),
    v: (n, a) => {
      const grip = n.mu * G
      const slides = a * a > grip * n.R * 1.01
      return round(n.R, even(a), some(n.R, Math.max(a, 1)), { r: slides ? (a * a) / grip : n.R, who: 'car', ...(slides && { say: 'במהירות הזאת החיכוך לא מספיק, והמכונית מחליקה החוצה.' }) })
    },
  },
  'circle-3-swing': {
    R: (n, a) => round(n.L * n.sin, even(2), Math.PI * n.L * n.sin, { r: Math.max(a, 0.01), link: 'rope' }),
    v: (n, a) => round(n.L * n.sin, even(a), some(n.L * n.sin, Math.sqrt((G * n.L * n.sin * n.sin) / n.cos)), { link: 'rope' }),
    T: (n, a) => spins(n.L * n.sin, TWO / Math.max(a, 1e-3), some(n.L * n.sin, Math.sqrt((G * n.L * n.sin * n.sin) / n.cos)), { link: 'rope' }),
  },
  'circle-3-bank': {
    'aᵣ': (n, a) => pulled(n.R, Math.sqrt((G * n.R * n.sin) / n.cos), a, { who: 'car' }),
    // בלי חיכוך, כל מהירות אחרת מוצאת רדיוס אחר
    v: (n, a) => round(n.R, even(a), some(n.R, Math.sqrt((G * n.R * n.sin) / n.cos)), { r: (a * a * n.cos) / (G * n.sin), who: 'car' }),
  },
  'circle-4-alpha': {
    'α': (n, a) => round(n.R, faster(a * n.R), 10, { who: 'person' }),
    'ω': (n, a) => round(n.R, faster((a / 10) * n.R), 10, { who: 'person' }),
  },
  'circle-4-angle': {
    'ω': (n, a) => round(n.R, faster((a / n.t) * n.R), n.t, { link: 'arm' }),
    'θ': (n, a) => round(n.R, faster(n.alpha * n.R), n.t, { mark: a * n.R, link: 'arm' }),
  },
  'circle-4-total': {
    'aᵣ': (n, a) => round(n.R, faster(n.a), n.t, { r: scaled(n.R, (n.a * n.t) ** 2 / n.R, a), who: 'car' }),
    a: (n, a) => round(n.R, faster(n.a), n.t, { r: scaled(n.R, Math.hypot((n.a * n.t) ** 2 / n.R, n.a), a), who: 'car' }),
  },
  'circle-4-limit': {
    'aᵣ': (n, a) => {
      const limit = Math.sqrt((n.mu * G) ** 2 - n.a ** 2)
      const t = Math.sqrt(limit * n.R) / n.a
      return round(n.R, faster(n.a), t, { r: scaled(n.R, limit, a), who: 'car' })
    },
    v: (n, a) => skids(n, a / n.a),
    t: (n, a) => skids(n, a),
  },
  'circle-5-dip': {
    'aᵣ': (n, a) => pulled(n.R, n.v, a, { vertical: true, who: 'wagon' }),
    N: (n, a) => pulled(n.R, n.v, a / n.m - G, { vertical: true, who: 'wagon' }),
  },
  'circle-5-crest': {
    'aᵣ': (n, a) => crest(n, a),
    N: (n, a) => crest(n, G - a / n.m),
  },
  'circle-5-bucket': {
    'aᵣ': (n, a) => pulled(n.R, n.v, a, { vertical: true, from: top, who: 'bucket', link: 'rope' }),
    T: (n, a) => pulled(n.R, n.v, a / n.m + G, { vertical: true, from: top, who: 'bucket', link: 'rope' }),
  },
  'circle-5-loop': {
    'N₁': (n, a) => pulled(n.R, n.u, a / n.m - G, { vertical: true, who: 'wagon' }),
    'N₂': (n, a) => pulled(n.R, n.w, a / n.m + G, { vertical: true, from: top, who: 'wagon' }),
    // ההפרש שכתבו נותן כוח אחר בראש הלולאה
    'ΔN': (n, a) => pulled(n.R, n.w, (loopBottom(n) - a) / n.m + G, { vertical: true, from: top, who: 'wagon' }),
  },
  'circle-2-cut': {
    v: (n: Cut, a) => round(n.R, even(a), 3 / n.rev, { link: 'rope' }),
    t: (n: Cut, a) => thrown(n.h, cutSpeed(n), Math.max(0.05, a)),
    d: (n: Cut, a) => thrown(n.h, cutSpeed(n), fallTime(n.h), { flag: a }),
    u: (n: Cut, a) => thrown(n.h, sideways(a, n.h)),
  },
  'circle-3-exit-brake': {
    v: (n: Exit, a) => round(n.R, even(a), n.T, { who: 'car' }),
    a: (n: Exit, a) => run(braking(exitSpeed(n), a), exitSpeed(n) / Math.max(a, 0.1)),
    d: (n: Exit, a) => run(braking(exitSpeed(n), brakeAccel(n)), exitSpeed(n) / brakeAccel(n), { flag: a }),
  },
  'circle-3-enter-bend': {
    v: (n: Enter, a) => run(rush((a * a) / (2 * n.d)), (2 * n.d) / Math.max(a, 0.1)),
    R: (n: Enter, a) => pulled(enterRadius(n), enterSpeed(n), (enterSpeed(n) ** 2) / Math.max(a, 0.1), { who: 'motorcycle' }),
    disp: (n: Enter, a) => {
      const R = enterRadius(n)
      return round(R, even(enterSpeed(n)), (Math.PI * R) / 2 / enterSpeed(n), { mark: 2 * R * Math.asin(Math.min(1, a / (2 * R))), who: 'motorcycle' })
    },
  },
  'circle-5-drop': {
    N: (n: Drop, a) => pulled(n.R, n.v, G - a / n.m, { vertical: true, from: top, who: 'cart' }),
    t: (n: Drop, a) => thrown(dropHeight(n), n.v, Math.max(0.05, a)),
    d: (n: Drop, a) => thrown(dropHeight(n), n.v, fallTime(dropHeight(n)), { flag: a }),
    u: (n: Drop, a) => thrown(dropHeight(n), sideways(a, dropHeight(n))),
  },
  'circle-5-scale': {
    'aᵣ': (n: Scale, a) => pulled(n.R, n.v, a, { vertical: true, who: 'wagon' }),
    N: (n: Scale, a) => pulled(n.R, n.v, a / n.m - G, { vertical: true, who: 'wagon' }),
    M: (n: Scale, a) => pulled(n.R, n.v, (a * G) / n.m - G, { vertical: true, who: 'wagon' }),
  },
  'circle-1-meet': {
    t: (n: Meet, a) => round(n.R, even(n.v1), Math.max(0.1, a), { mark: n.v1 * meetTime(n), who: 'person' }),
    'Δs₁': (n: Meet, a) => round(n.R, even(n.v1), meetTime(n), { mark: a, who: 'person' }),
    disp: (n: Meet, a) => {
      const short = 2 * n.R * Math.asin(Math.min(1, a / (2 * n.R)))
      return round(n.R, even(n.v1), meetTime(n), { mark: n.v1 * meetTime(n) > Math.PI * n.R ? 2 * Math.PI * n.R - short : short, who: 'person' })
    },
  },
  'circle-3-shoe': {
    T: (n: Cone, a) => round(n.L * 0.6, even(coneSpeed(n)), 4, { r: a > (n.m * G) ? (n.m * coneSpeed(n) ** 2) / Math.sqrt(a * a - (n.m * G) ** 2) : n.L, link: 'rope' }),
    v: (n: Cone, a) => round(n.L * 0.6, even(a), 4, { link: 'rope' }),
    d: (n: Cone, a) => thrown(n.h, coneSpeed(n), fallTime(n.h), { flag: a }),
  },
}

/** כש־value הוא התאוצה האמיתית מקבלים את R, וכשהוא קטן מדי המסלול רחב יותר */
function scaled(R: number, value: number, a: number) {
  return a > 1e-9 ? (R * value) / a : Infinity
}

function snaps(n: { m: number; R: number; max: number }, v: number) {
  const fits = Math.sqrt((n.max * n.R) / n.m)
  const broke = v > fits * 1.01
  return round(n.R, even(v), some(n.R, fits), {
    link: 'rope',
    ...(broke && { off: (0.4 * TWO * n.R) / v, say: 'במהירות הזאת החוט נקרע, והכדור ממשיך ישר בכיוון המשיק.' }),
    ...(!broke && v < fits * 0.99 && { say: 'במהירות הזאת החוט מחזיק, ואפשר עוד להאיץ.' }),
  })
}

function skids(n: { a: number; R: number; mu: number }, t: number) {
  const slip = Math.sqrt(Math.sqrt((n.mu * G) ** 2 - n.a ** 2) * n.R) / n.a
  return round(n.R, faster(n.a), Math.max(0, t), { mark: faster(n.a)(Math.max(0, t)), ...(t > slip * 1.01 && { off: slip }), who: 'car' })
}

function crest(n: { R: number; v: number; m: number }, a: number) {
  return round(n.R, even(n.v), (1.8 * n.R) / n.v, { r: bent(n.v, a), vertical: true, from: top + 0.9, who: 'wagon' })
}
