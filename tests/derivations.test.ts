import { describe, expect, it } from 'vitest'
import { explanations } from '../content/explain'
import { complete } from '../content/explain/complete'
import { more } from '../content/explain/more'
import { stepsOf, symbolsFor } from '../content/explain/symbols'
import { topics } from '../content/topics'
import { parseFormula } from '../src/questions/formulaParts'
import { textOn } from './scene-text'

/* כל שורה בפיתוחים השלמים מחושבת במספרים: מציבים עולם אחד שמתאים לדף, ושני הצדדים חייבים לצאת שווים. */

type World = Record<string, number>

/** מחשב ביטוי כמו שהוא כתוב. הזוויות של sin, cos, tan ברדיאנים */
function evaluate(math: string, world: World): number {
  const tokens = math.match(/√|[²()·/+−]|[^\s()·/+−²√]+/g)!
  let at = 0
  const sum = (): number => {
    let value = product()
    while (tokens[at] === '+' || tokens[at] === '−') value += (tokens[at++] === '+' ? 1 : -1) * product()
    return value
  }
  const product = (): number => {
    let value = unary()
    while (tokens[at] === '·' || tokens[at] === '/') value = tokens[at++] === '·' ? value * unary() : value / unary()
    return value
  }
  const unary = (): number => (tokens[at] === '−' ? (at++, -unary()) : power())
  const power = (): number => {
    const value = atom()
    return tokens[at] === '²' ? (at++, value ** 2) : value
  }
  const atom = (): number => {
    const token = tokens[at++]!
    if (token === '(') {
      const value = sum()
      at++
      return value
    }
    if (token === '√') return Math.sqrt(atom())
    const trig = /^(sin|cos|tan)(.*)$/.exec(token)
    if (trig) {
      const squared = tokens[at] === '²' && ++at
      const angle = trig[2] ? name(trig[2]) : atom()
      const value = Math[trig[1] as 'sin'](angle)
      return squared ? value ** 2 : value
    }
    return /^\d/.test(token) ? Number(token) : name(token)
  }
  const name = (key: string) => {
    if (key === 'π') return Math.PI
    if (!(key in world)) throw new Error(`אין ערך ל־${key} בתוך ${math}`)
    return world[key]!
  }
  const value = sum()
  if (at !== tokens.length) throw new Error(`לא נקרא עד הסוף: ${math}`)
  return value
}

function check(line: string, world: World) {
  const parts = line.split(/ ([=≤≥]) /)
  const values = parts.filter((_, i) => i % 2 === 0).map((side) => evaluate(side, world))
  for (let i = 1; i < values.length; i++) {
    const [before, now, sign] = [values[i - 1]!, values[i]!, parts[2 * i - 1]]
    if (sign === '=') expect(now, line).toBeCloseTo(before, 6)
    else expect(sign === '≤' ? now - before : before - now, line).toBeGreaterThan(-1e-9)
  }
}

const g = 10
/** זריקה משופעת: מהירות, זווית והרגע t */
function thrown(t: number, more: World = {}): World {
  const [v, θ] = [23, 0.7]
  const up = v * Math.sin(θ)
  const vᵧ = up - g * t
  const vₓ = v * Math.cos(θ)
  const t1 = up / g
  return { g, 'v₀': v, θ, 'v₀ᵧ': up, 'vₓ': vₓ, 'vᵧ': vᵧ, t, a: -g, y: up * t - (g * t * t) / 2, x: vₓ * t, 't₁': t1, 't₂': 2 * t1, Δx: vₓ * 2 * t1, v: Math.hypot(vₓ, vᵧ), γ: Math.atan(vᵧ / vₓ), ...more }
}
const flight = thrown(0)['t₂']!

/** סיבוב במהירות קבועה. T⁠ ו־f⁠ הם זמן מחזור ותדירות */
function round(more: World = {}): World {
  const [R, ω, m, t] = [3, 1.7, 2.5, 4]
  const v = ω * R
  const F = m * ω * ω * R
  const T = (2 * Math.PI) / ω
  return { g, R, ω, m, v, t, 'aᵣ': ω * ω * R, a: ω * ω * R, 'ΣF⁠': F, f: F, 'T⁠': T, 'f⁠': 1 / T, n: t / T, θ: ω * t, 'θ⁠': ω * t, Δs: v * t, N: m * g, 'μₛ': F / (m * g), ...more }
}
const one = round()['T⁠']!
/** מטוטלת קונית */
function cone(): World {
  const [L, θ, m] = [2.4, 0.8, 1.5]
  const R = L * Math.sin(θ)
  const ω = Math.sqrt(g / (L * Math.cos(θ)))
  const T = (m * g) / Math.cos(θ)
  return { g, L, θ, m, R, ω, v: ω * R, T, 'Tₓ': T * Math.sin(θ), 'Tᵧ': T * Math.cos(θ), 'T⁠': (2 * Math.PI) / ω }
}
/** תאוצה משיקית קבועה */
function faster(): World {
  const [R, w0, al, t] = [2, 1.5, 0.8, 3]
  const [w, turn] = [w0 + al * t, w0 * t + (al * t * t) / 2]
  return { R, t, 'ω₀': w0, ω: w, 'α⁠': al, 'θ⁠': turn, n: turn / (2 * Math.PI), 'aₜ': al * R, 'v₀': w0 * R, v: w * R, Δs: turn * R }
}
/** מעגל אנכי. force: הכוח של המסלול או החוט באותה נקודה */
function vertical(θ: number, v = 9): World {
  const [m, R] = [2, 3]
  const F = (m * v * v) / R
  return { g, m, R, v, θ, 'ΣF⁠': F, 'aᵣ': (v * v) / R, T: F + m * g * Math.cos(θ), N: F + m * g * Math.cos(θ), 'Fᵣ': m * g * Math.cos(θ), 'Fₜ': m * g * Math.sin(θ), 'aₜ': g * Math.sin(θ) }
}
const straight: World = { 'v₀': 4, a: 3, t: 5, v: 19, Δv: 15, Δx: 4 * 5 + (3 * 25) / 2 }
const triangle: World = { θ: 0.6, r: 5, x: 5 * Math.cos(0.6), y: 5 * Math.sin(0.6) }
const hanging = (() => {
  const [m1, m2, u] = [6, 4, 0.2]
  const a = ((m2 - u * m1) * g) / (m1 + m2)
  return { g, 'm₁': m1, 'm₂': m2, μ: u, a, T: m2 * (g - a), f: u * m1 * g, 'N₁': m1 * g }
})()
const bank = (() => {
  const [θ, R, m] = [0.4, 30, 900]
  return { g, θ, R, m, v: Math.sqrt(g * R * Math.tan(θ)), N: (m * g) / Math.cos(θ) }
})()
const limit = round({ v: Math.sqrt(0.5 * g * 3), 'μₛ': 0.5, f: 0.5 * 2.5 * g, 'vₘₐₓ': Math.sqrt(0.5 * g * 3) })

const WORLDS: Record<string, World> = {
  'slant-vx': thrown(1), 'slant-vy': thrown(1), 'slant-peak': thrown(flight / 2, { h: thrown(flight / 2).y!, Δy: thrown(flight / 2).y! }), 'slant-range': thrown(1),
  'slant-peak-time': thrown(flight / 2), 'slant-flight-time': thrown(flight, { y: 0 }), 'slant-x': thrown(1), 'slant-y': thrown(1), 'slant-speed': thrown(2), 'slant-direction': thrown(2),
  'slant-vy-height': thrown(1), 'slant-range-direct': thrown(1), 'slant-path': thrown(1.3),
  frequency: round(), 'linear-speed': round({ t: one, Δs: 6 * Math.PI }), 'angular-speed': round({ t: one, θ: 2 * Math.PI }), 'linear-angular': round(), arc: round(),
  'period-count': round(), 'period-speed': round({ t: one, Δs: 6 * Math.PI }), 'frequency-count': round(), 'speed-frequency': round(), 'omega-frequency': round(), 'omega-angle': round(), 'omega-degrees': round({ 'n°': (1.7 * 180) / Math.PI }),
  'centripetal-force': round(), 'force-speed': round(), 'force-omega': round(), 'centripetal-period': round(), 'flat-bend': round(), 'bend-max': limit, 'bend-mu': round(),
  'cone-vertical': cone(), 'cone-horizontal': cone(), 'cone-radius': cone(), 'cone-speed': cone(), 'cone-period': cone(), banking: bank,
  'total-accel': { 'aᵣ': 4, 'aₜ': 3, a: 5 }, 'omega-time': faster(), 'tangential-speed': faster(), 'arc-time': faster(), 'angle-average': faster(), 'omega-no-time': faster(), turns: faster(),
  'loop-bottom': vertical(0), 'rope-bottom': vertical(0), 'loop-top': vertical(Math.PI), 'loop-top-normal': vertical(Math.PI), 'rope-angle': vertical(1.1), 'loop-tangential': vertical(1.1),
  'hill-top': { ...vertical(0, 4), N: 2 * (g - 16 / 3) },
  'critical-speed': { ...vertical(Math.PI, Math.sqrt(3 * g)), T: 0, 'v꜀': Math.sqrt(3 * g) },
  sin: triangle, cos: triangle, 'acceleration-formula': straight, 'speed-by-way': straight, 'level-range': { 'v₀': 7, t: 3, a: 0, Δx: 21 },
  'average-speed': { 'Δx₁': 40, 'Δx₂': 60, 't₁': 3, 't₂': 5, Δx: 100, t: 8, 'v̄': 12.5 },
  'level-hit': { g, 'v₀': 8, t: 2, 'vₓ': 8, 'vᵧ': 20, v: Math.hypot(8, 20) },
  'slope-component': { g, m: 3, θ: 0.5, F: 30 * Math.sin(0.5), N: 30 * Math.cos(0.5) },
  fx: { F: 50, θ: 0.6, 'Fₓ': 50 * Math.cos(0.6) }, fy: { F: 50, θ: 0.6, 'Fᵧ': 50 * Math.sin(0.6) },
  'slope-of-graph': { 'x₁': 10, 'x₂': 52, 't₁': 2, 't₂': 8, Δx: 42, t: 6, v: 7 }, 'braking-distance': { v: 20, a: 5, t: 4, Δx: 40 },
  'throw-height': { g, a: -g, 'v₀': 20, t: 3, Δx: 15, y: 15 }, 'throw-peak': { g, a: -g, 'v₀': 20, v: 0, Δx: 20, h: 20 },
  'pulley-force': { F: 100, T: 50, m: 0, a: 3 }, 'slope-hold': { g, m: 3, θ: 0.5, F: 30 * Math.tan(0.5) }, 'stack-max': { g, m: 2, a: 4, 'μₛ': 0.4, N: 20, 'fₛ': 8 },
  'friction-accel': { F: 80, f: 20, m: 20, a: 3, ΣF: 60 }, 'table-hanging': hanging,
}

const START: Record<string, number> = {
  'slant-peak-time': 1, 'slant-flight-time': 2, 'slant-x': 20, 'slant-y': 5, 'slant-speed': 50, 'slant-direction': 36.206, 'slant-vy-height': 0, 'slant-range-direct': 40, 'slant-path': 10,
  'period-count': 4, 'period-speed': 3.77, 'frequency-count': 0.5, 'speed-frequency': 6.283, 'omega-frequency': 3.142, 'omega-angle': 2, 'omega-degrees': 0.524, 'force-speed': 8, 'force-omega': 36, 'centripetal-period': 9.87,
  'bend-mu': 0.2, 'cone-horizontal': 25.456, 'cone-radius': 1, 'cone-speed': 10, 'cone-period': 3.142, 'tangential-speed': 10, 'arc-time': 24, 'angle-average': 16, 'omega-no-time': 6, turns: 2.865,
  'loop-top-normal': 600, 'rope-bottom': 70, 'rope-angle': 26,
}

const pages = [...explanations.filter((e) => complete[e.slug]), ...more]
const plain = (math: string) => math.replaceAll('⁠', '')

describe('הפיתוחים השלמים והנוסחאות שנוספו', () => {
  it('הבודק תופס טעות', () => {
    expect(() => check('v = R / ω', round())).toThrow()
    expect(() => check('v = Q', round())).toThrow()
  })

  it.each(pages.map((e) => [e.slug, e] as const))('%s: כל שורה נכונה במספרים, והאחרונות מגיעות לנוסחה', (slug, e) => {
    const lines = stepsOf(e, true).flatMap((s) => [s.math, ...(s.then ?? [])]).filter((l) => l !== undefined)
    for (const line of [e.formula!, ...lines]) check(line, WORLDS[slug]!)
    expect(lines.map(plain)).toContain(plain(e.formula!))
  })

  it('כל אות מוסברת, וכל שרטוט מצויר', () => {
    for (const e of pages) {
      expect(symbolsFor(e, true).filter(([, meaning]) => !meaning).map(([sign]) => sign), e.slug).toEqual([])
      for (const s of stepsOf(e, true)) if (s.figure) expect(textOn(s.figure(), 1).join(' ')).not.toMatch(/NaN|undefined/)
    }
  })

  it('כל נוסחה שנוספה שייכת לתת נושא, לא חוזרת, והקישורים שלה קיימים', () => {
    const ids = topics.flatMap((t) => t.subtopics.map((s) => s.id))
    const all = [...explanations, ...more]
    expect(new Set(all.map((e) => e.slug)).size).toBe(all.length)
    const formulas = all.flatMap((e) => e.formula ?? [])
    expect(new Set(formulas).size).toBe(formulas.length)
    for (const e of more) {
      expect(ids).toContain(e.subtopic)
      for (const slug of e.see ?? []) expect(all.some((x) => x.slug === slug), `${e.slug} → ${slug}`).toBe(true)
    }
    // דף שפתוח לכולם לא מוביל לנוסחה שעוד לא נפתחה
    for (const e of explanations) for (const slug of e.see ?? []) expect(more.some((x) => x.slug === slug && !x.open), `${e.slug} → ${slug}`).toBe(false)
    for (const e of more.filter((x) => x.open)) for (const slug of e.see ?? []) expect(more.some((x) => x.slug === slug && !x.open), `${e.slug} → ${slug}`).toBe(false)
  })

  it.each(more.map((e) => [e.slug, e] as const))('ההדגמה של %s: תשובה ידועה, וציור תקין בקצוות', (slug, e) => {
    const at = (pick: 'min' | 'start' | 'max') => Object.fromEntries(Object.entries(e.demo.inputs).map(([k, i]) => [k, i[pick]]))
    expect(e.demo.value(at('start'))).toBeCloseTo(START[slug]!, 2)
    for (const pick of ['min', 'start', 'max'] as const) {
      expect(Number.isFinite(e.demo.value(at(pick)))).toBe(true)
      const scene = e.demo.scene(at(pick))
      expect(Number.isFinite(scene.duration) && scene.duration > 0, pick).toBe(true)
      expect(textOn(scene, scene.duration).join(' '), pick).not.toMatch(/NaN|Infinity|undefined/)
      expect(e.demo.line(at(pick), '1')).not.toMatch(/NaN|undefined/)
    }
  })
})

it('הזווית של פונקציה טריגונומטרית נשארת איתה בתוך השבר', () => {
  const [ratio, ...others] = parseFormula('sin θ / cos θ')
  expect(others).toEqual([])
  expect(ratio).toMatchObject({ kind: 'fraction', top: [{ text: 'sin θ' }], bottom: [{ text: 'cos θ' }] })
  expect(parseFormula('T = 20 / cos 30° = 23 N').filter((p) => p.kind === 'fraction')).toMatchObject([{ bottom: [{ text: 'cos 30°' }] }])
})
