import { INK, label } from '../scene'
import { pushed, type Line, type Round, type Shot } from './shots'

/*
 * כמה רחוקה התשובה ממה שקורה באמת, בשלוש רמות. אותה מידה לכל סוגי הסרטונים,
 * כדי שטעות קטנה תיראה כמו כמעט, וטעות גדולה תיראה ותישמע אחרת.
 */

export type Level = 1 | 2 | 3

type C = CanvasRenderingContext2D
const share = (gap: number, size: number) => Math.abs(gap) / Math.max(Math.abs(size), 1e-9)

/** הפער כחלק מהגודל של מה שקורה באמת */
export function miss(mine: Shot, real: Shot): number {
  if (mine.kind === 'circle' && real.kind === 'circle') {
    const radius = (x: Round) => x.r ?? x.R
    if (share(radius(mine) - radius(real), radius(real)) > 0.004) return Math.min(10, share(radius(mine) - radius(real), radius(real)))
    if (mine.mark !== undefined && real.mark !== undefined && share(mine.mark - real.mark, real.mark) > 0.004) return share(mine.mark - real.mark, real.mark)
    return share(mine.s(mine.T) - real.s(real.T), real.s(real.T))
  }
  if (mine.kind === 'line' && real.kind === 'line') {
    if (mine.flag !== undefined && real.flag !== undefined) {
      const length = (s: Line) => s.flag! - (s.since ?? 0)
      if (share(length(mine) - length(real), length(real)) > 0.004) return share(length(mine) - length(real), length(real))
    }
    const moved = (s: Line, t = s.T) => s.x(t) - s.x(0)
    const size = moved(real) || moved(real, real.T / 2)
    const apart = share(moved(mine) - moved(real), size)
    return apart > 0.004 ? apart : share(mine.T - real.T, real.T)
  }
  if (mine.kind === 'air' && real.kind === 'air') {
    if (mine.height !== undefined && real.height !== undefined && share(mine.height - real.height, real.height) > 0.004) return share(mine.height - real.height, real.height)
    const [ax, ay] = mine.at(mine.T)
    const [bx, by] = real.at(real.T)
    const size = Math.max(...[0.5, 1].map((k) => Math.hypot(...real.at(real.T * k))))
    const apart = share(Math.hypot(ax - bx, ay - by), size)
    return apart > 0.004 ? apart : share((mine.flag ?? 0) - (real.flag ?? 0), size) || share(mine.T - real.T, real.T)
  }
  if (mine.kind === 'push' && real.kind === 'push') {
    const [a, b] = [pushed(mine), pushed(real)]
    return share(Math.hypot(a.along - b.along, a.up - b.up), Math.max(...real.forces.map((f) => Math.abs(f.N))) / real.m)
  }
  if (mine.kind === 'triangle' && real.kind === 'triangle') return share(Math.max(...(['long', 'across', 'up'] as const).map((k) => Math.abs(mine[k] - real[k]))), real.long)
  if (mine.kind === 'vectors' && real.kind === 'vectors') return share(Math.hypot(mine.sum.x - real.sum.x, mine.sum.y - real.sum.y), Math.hypot(real.sum.x, real.sum.y))
  if (mine.kind === 'spring' && real.kind === 'spring') return share(mine.stretch - real.given, real.given)
  return 0
}

export const levelOf = (apart: number): Level => (apart < 0.15 ? 1 : apart < 0.5 ? 2 : 3)

export const LEVEL_TEXT: Record<Level, string> = { 1: 'כמעט!', 2: 'החטאה', 3: 'רחוק מאוד' }
const COLOR: Record<Level, string> = { 1: '#a86a00', 2: '#c4561a', 3: '#c4321a' }

/** חותמת בראש הסרטון. k בין 0 ל־1 */
export function stamp(c: C, w: number, level: Level, k: number) {
  if (k <= 0) return
  c.save()
  c.translate(w / 2, 34)
  c.rotate(-0.08)
  const size = (1.3 + 0.35 * level) * (1 + 0.5 * (1 - Math.min(1, k * 3)))
  c.scale(size, size)
  c.globalAlpha = Math.min(1, k * 4)
  label(c, `${LEVEL_TEXT[level]}\u200f`, 0, 0, COLOR[level])
  c.restore()
}

/** אבק במקום הנחיתה: ככל שמגיעים מהר יותר, הוא גדול יותר. power ו־k בין 0 ל־1 */
export function thud(c: C, x: number, ground: number, k: number, power: number) {
  if (k <= 0 || k >= 1) return
  const out = 1 - (1 - k) ** 3
  c.save()
  c.globalAlpha = 0.75 * (1 - k)
  c.fillStyle = '#a08a68'
  for (let i = 0; i < 9; i++) {
    const side = (i - 4) / 4
    c.beginPath()
    c.arc(x + side * out * (26 + 60 * power), ground - 4 - (1 - Math.abs(side)) * out * (8 + 34 * power), 3 + (5 + 9 * power) * out, 0, Math.PI * 2)
    c.fill()
  }
  c.strokeStyle = INK
  c.lineWidth = 2
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.15 + 0.175 * i)
    const [from, to] = [10 + 20 * out, 18 + (24 + 30 * power) * out]
    c.beginPath()
    c.moveTo(x + from * Math.cos(a), ground + from * Math.sin(a))
    c.lineTo(x + to * Math.cos(a), ground + to * Math.sin(a))
    c.stroke()
  }
  c.restore()
}
