/* משוב לתלמיד על טעות: למה היא כנראה קרתה, ואיך מגיעים לתשובה */
import { diagnose, f, friction, q, type Answer, type Quiz, type Section, type Solved, type Start } from './model'

/** מספר שלילי בסוגריים, כדי שהמינוס לא יתבלבל עם החיסור */
const n = (v: number) => (v < 0 ? `(${f(v)})` : f(v))

/** שלבי החישוב, שורה לכל שלב */
export function howTo(start: Start, section: Section, solved: Solved, answer: Answer, g: number): string[] {
  const { before, after, dt } = solved
  const { v, a, x, m, F, mu, mus, t } = before
  const forces = start.topic === 'forces'
  const still = forces && v === 0 && a === 0
  const done = q(answer.value, answer.unit)
  const accel = !forces ? [] : still ? [`F = ${q(F, 'N')} ≤ μₛ·m·g = ${q(mus * m * g, 'N')}`, 'a = 0'] : [`a = (F − μₖ·m·g) / m`, `a = (${n(F)} − ${f(mu)}·${f(m)}·${g}) / ${f(m)} = ${q(a, 'm/s²')}`]
  const move = `${n(v)}·${f(dt)} + ${n(a)}·${f(dt)}² / 2`
  const id = answer.key
  if (id === 'a') return forces ? accel : [`a = ${done}`]
  if (id === 'v') return [...accel, `v = v₀ + a·t`, `v = ${n(v)} + ${n(a)}·${f(dt)} = ${done}`]
  if (id === 'x') return [...accel, `x = x₀ + v₀·t + a·t² / 2`, `x = ${n(x)} + ${move} = ${done}`]
  if (id === 'dx') return [...accel, `Δx = v₀·t + a·t² / 2`, `Δx = ${move} = ${done}`]
  if (id.startsWith('x')) {
    const time = Number(id.slice(1))
    return [...accel, `Δx = v₀·t + a·t² / 2`, `Δx = ${n(v)}·${f(time)} + ${n(a)}·${f(time)}² / 2 = ${done}`]
  }
  if (id === 'avg') return [...accel, `v̄ = Δx / Δt`, `v̄ = ${n(after.x - x)} / ${f(dt)} = ${done}`]
  if (id === 't') return [`t = ${q(t, 's')} + ${q(dt, 's')} = ${done}`]
  if (id === 'dt') {
    const end = section.end
    if (end.kind === 'stop' || end.kind === 'speed') {
      const to = end.kind === 'speed' ? end.value : 0
      return [...accel, `t = (v − v₀) / a`, `t = (${n(to)} − ${n(v)}) / ${n(a)} = ${done}`]
    }
    if (end.kind === 'dist' || end.kind === 'atPos') return [...accel, `Δx = v₀·t + a·t² / 2`, `${n(after.x - x)} = ${n(v)}·t + ${n(a)}·t² / 2`, `t = ${done}`]
    return [`t = ${done}`]
  }
  if (id === 'friction') return still ? [`fₛ = F = ${q(F, 'N')}`] : [`fₖ = μₖ·m·g`, `fₖ = ${f(mu)}·${f(m)}·${g} = ${q(friction(before, g), 'N')}`]
  const old = before.old ?? a
  if (id === 'massOld') return [`F − μₖ·m·g = m·a`, `m = F / (a + μₖ·g)`, `m = ${n(F)} / (${n(old)} + ${f(mu)}·${g}) = ${done}`]
  if (id === 'forceOld') return [`F = m·(a + μₖ·g)`, `F = ${f(m)}·(${n(old)} + ${f(mu)}·${g}) = ${done}`]
  return []
}

/** ההסבר לתלמיד. null כשהטעות לא מוכרת */
export function why(quiz: Quiz, index: number, key: string, mine: number, given: Record<string, number>): { text: string; credit: boolean } | null {
  const found = diagnose(quiz, index, key, mine, given)
  if (!found) return null
  const text = found.note.replace('כנראה השתמש', 'כנראה השתמשתם').replace('כנראה שכח', 'כנראה שכחתם')
  return { text, credit: found.points === 'full' || (found.points === 'carried' && quiz.settings.carried === 'keep') }
}
