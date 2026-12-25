import type { Triangle, Vectors } from '../../src/engine/film/shots'
import type { Clips } from './types'

/* משולשים ורכיבים: בונים לפי האורך שכתבו, ורואים אם זה נסגר */

const n2 = (value: number) => Number(value.toFixed(2))
type Sides = { r: number; angle: number; sin: number; cos: number }
const side = (what: Triangle['what'], angle: number, long: number, across: number, up: number, mine: Triangle['mine']): Triangle => ({ kind: 'triangle', what, angle, long, across, up, mine })

const sum = (parts: Vectors['parts'], x: number, y: number, text: string): Vectors => ({ kind: 'vectors', parts, sum: { x, y, text } })
const part = (x: number, y: number, text: string, mine = false) => ({ x, y, text, mine })

const rope = (n: { F: number; cos: number; sin: number; angle: number }, x: number, y: number, mine: 0 | 1) =>
  sum([part(x, 0, mine === 0 ? `Fₓ = ${n2(x)} N` : 'Fₓ', mine === 0), part(0, y, mine === 1 ? `Fᵧ = ${n2(y)} N` : 'Fᵧ', mine === 1)], n.F * n.cos, n.F * n.sin, `${n.F} N`)

type Two = { F1: number; F2: number; cos: number; sin: number }
const workers = (n: Two) => [part(n.F1, 0, `${n.F1} N`), part(n.F2 * n.cos, n.F2 * n.sin, `${n.F2} N`)]

const scaled = (east: number, north: number, parts: Vectors['parts'], a: number, unit: string): Vectors => {
  const k = a / Math.hypot(east, north)
  return { kind: 'vectors', parts, sum: { x: east * k, y: north * k, text: `${n2(a)} ${unit}`, mine: true } }
}

export const math: Clips = {
  'math-1-ladder': {
    y: (n: Sides, a) => side('ladder', n.angle, n.r, n.r * n.cos, a, 'up'),
    x: (n: Sides, a) => side('ladder', n.angle, n.r, a, n.r * n.sin, 'across'),
  },
  'math-1-ramp': {
    r: (n: Sides, a) => side('ramp', n.angle, a, n.r * n.cos, n.r * n.sin, 'long'),
    x: (n: Sides, a) => side('ramp', n.angle, n.r, a, n.r * n.sin, 'across'),
  },
  'math-1-tree': {
    h: (n, a) => side('sight', 37, n.d / 0.8, n.d, a, 'up'),
    r: (n, a) => side('sight', 37, a, n.d, n.d * 0.75, 'long'),
  },
  'math-2-rope': {
    'Fₓ': (n, a) => rope(n, a, n.F * n.sin, 0),
    'Fᵧ': (n, a) => rope(n, n.F * n.cos, a, 1),
  },
  'math-2-wind': {
    v: (n, a) => scaled(n.east, n.north, [part(n.east, 0, `${n.east} m/s`), part(0, n.north, `${n.north} m/s`)], a, 'm/s'),
    r: (n, a) => scaled(n.east, n.north, [part(n.east * 10, 0, 'מזרח, 10 s'), part(0, n.north * 10, 'צפון, 10 s')], a, 'm'),
  },
  'math-2-two': {
    'Fₓ': (n: Two, a) => sum(workers(n), a, n.F2 * n.sin, `Fₓ = ${n2(a)} N`),
    'Fᵧ': (n: Two, a) => sum(workers(n), n.F1 + n.F2 * n.cos, a, `Fᵧ = ${n2(a)} N`),
    F: (n: Two, a) => scaled(n.F1 + n.F2 * n.cos, n.F2 * n.sin, workers(n), a, 'N'),
  },
}
