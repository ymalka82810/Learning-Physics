import { describe, expect, it } from 'vitest'
import { fuller } from '../content/explain/fuller'
import { symbolsFor } from '../content/explain/symbols'
import { concepts, explanationOf, explanations, findExplanation } from '../content/explain'
import { formulaSheet } from '../src/practice/formula-sheet'
import { textOn } from './scene-text'

const start = (slug: string) => Object.fromEntries(Object.entries(findExplanation(slug)!.demo.inputs).map(([k, i]) => [k, i.start]))

/** התוצאה במספרי הפתיחה של כל הדגמה, מחושבת ביד */
const KNOWN: Record<string, number> = {
  'kmh-ms': 10, 'kmh-why': 20, 'distance-units': 50, sin: 25, cos: 25, tan: 20, pythagoras: 5, fx: 25, fy: 25, 'vector-size': 50,
  distance: 70, displacement: 35, speed: 10, 'average-speed': 8, 'slope-of-graph': 8, position: 50, 'meeting-time': 5, 'meeting-place': 75,
  'acceleration-formula': 4, 'speed-after': 22, 'graph-area': 60, 'way-by-time': 56, 'braking-distance': 40, 'speed-by-way': 20,
  'fall-height': 45, 'fall-speed': 20, 'fall-speed-height': 30, 'throw-speed': -10, 'throw-height': 15, 'throw-peak': 20,
  'level-time': 3, 'level-range': 30, 'level-hit': 28.284, 'slant-vx': 10, 'slant-vy': 0, 'slant-peak': 5, 'slant-range': 40,
  'net-same': 70, 'net-opposite': 40, 'net-right-angle': 100, weight: 50, 'vertical-balance': 70, 'first-law': 0, 'second-law': 30, 'second-law-a': 3,
  elevator: 840, 'third-law': -50, 'third-law-masses': 2, hooke: 40, 'spring-constant': 200, 'hanging-spring': 0.2,
  friction: 30, 'friction-accel': 3, 'static-limit': 50, kinetic: 40, 'stack-max': 4, 'stack-friction': 10,
  'slope-component': 50, 'slope-smooth': 5, 'slope-friction': 5.657, 'slope-pull': 5, 'slope-constant': 75.981, 'slope-hold': 57.735,
  'connected-accel': 2, tension: 40, dragged: 3, 'rope-behind': 30, 'table-hanging': 2.8, 'moving-pulley': 4, 'pulley-force': 50,
  frequency: 0.25, 'linear-speed': 3.142, 'angular-speed': 1.571, 'linear-angular': 6, arc: 6,
  'centripetal-accel': 9, 'centripetal-omega': 18, 'centripetal-force': 16, 'flat-bend': 2000, 'bend-max': 10, 'cone-vertical': 23.094, banking: 24.228,
  tangential: 2, 'omega-time': 6, 'angle-time': 16, 'total-accel': 5,
  'loop-bottom': 1200, 'hill-top': 7500, 'loop-top': 30, 'critical-speed': 7.071, 'loop-tangential': 10,
  velocity: 40, acceleration: 10, radians: 3.142, 'angular-velocity': 3.142, 'angular-acceleration': 2, 'tangential-radial': 6.083, centripetal: 8.333, centrifugal: 4,
}

describe('הסברים לנוסחאות', () => {
  const formulas = formulaSheet().flatMap((t) => t.subtopics.flatMap((s) => s.formulas.map((f) => f.math)))

  it('לכל נוסחה בדף יש הסבר, ואין הסבר לנוסחה שלא קיימת', () => {
    expect(formulas.filter((m) => !explanationOf(m))).toEqual([])
    expect(explanations.flatMap((e) => (e.formula && !formulas.includes(e.formula) ? [e.formula] : []))).toEqual([])
  })

  it('הכתובות לא חוזרות, והקישורים בין ההסברים קיימים', () => {
    const slugs = explanations.map((e) => e.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const e of explanations) for (const slug of e.see ?? []) expect(findExplanation(slug), `${e.slug} → ${slug}`).toBeDefined()
    const chapters = formulaSheet().map((t) => t.id)
    for (const id of Object.keys(concepts)) expect(chapters).toContain(id)
  })

  it('לכל הדגמה תשובה ידועה', () => {
    expect(explanations.map((e) => e.slug).filter((s) => !(s in KNOWN))).toEqual([])
    for (const e of explanations) expect(e.demo.value(start(e.slug)), e.slug).toBeCloseTo(KNOWN[e.slug]!, 2)
  })

  it('הציור והחישוב עובדים בקצוות של כל מחוון', () => {
    for (const e of explanations) {
      const inputs = Object.entries(e.demo.inputs)
      for (const pick of ['min', 'start', 'max'] as const) {
        const n = Object.fromEntries(inputs.map(([k, i]) => [k, i[pick]]))
        expect(Number.isFinite(e.demo.value(n)), `${e.slug} ${pick}`).toBe(true)
        const scene = e.demo.scene(n)
        expect(Number.isFinite(scene.duration) && scene.duration > 0, `${e.slug} ${pick} duration`).toBe(true)
        expect(textOn(scene, scene.duration).join(' '), `${e.slug} ${pick}`).not.toMatch(/NaN|Infinity|undefined/)
        expect(e.demo.line(n, '1')).not.toMatch(/NaN|undefined/)
      }
    }
  })

  it('פיתוח מפורט שייך להסבר קיים, ונגמר בנוסחה שלו', () => {
    for (const [slug, { how }] of Object.entries(fuller)) {
      const formula = findExplanation(slug)?.formula
      expect(formula, slug).toBeDefined()
      const lines = how.flatMap((step) => [step.math, ...(step.then ?? [])])
      // בשלב הזה הזווית כתובה עם תו שמונע החלפת סימון, ולכן הוא מוסר לפני ההשוואה
      const plain = (math: string) => math.replaceAll('\u2060', '').replace('v = R · ω', 'v = ω · R')
      expect(lines.filter(Boolean).map((m) => plain(m!)), slug).toContain(plain(formula!))
      for (const step of how) if (step.figure) expect(textOn(step.figure(), 1).join(' '), slug).not.toMatch(/NaN|undefined/)
    }
  })

  it('כל אות בנוסחה ובפיתוח מוסברת', () => {
    const missing = explanations.flatMap((e) => symbolsFor(e).flatMap(([sign, meaning]) => (meaning ? [] : [`${e.slug}: ${sign}`])))
    expect(missing).toEqual([])
  })
})
