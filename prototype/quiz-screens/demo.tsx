/*
 * הדגמה חיה לסעיף, עם אותם ציורים כמו בתרגול. לא כתוב בה שום מספר שהתלמיד צריך לחשב:
 * אין סרגל ואין מהירות, וכששואלים על זמן רואים רק את תחילת התנועה.
 */
import { useMemo } from 'react'
import { forcesScene, moveScene } from '../../src/engine/scenes'
import { SceneView } from '../../src/engine/SceneView'
import { f, type Section, type Solved, type Start } from './model'

const LOOKS = { רכב: 'car', משאית: 'truck', אוטובוס: 'bus', רכבת: 'train', אופנוע: 'motorcycle', אופניים: 'bike', רוכבת: 'bike', רץ: 'person', ארגז: 'crate', עגלה: 'box', מזחלת: 'sled' } as const

function scene(start: Start, section: Section, solved: Solved) {
  const who = LOOKS[start.body as keyof typeof LOOKS] ?? 'box'
  const { before, dt } = solved
  const label = `הדגמה: ה${start.body} בתנועה`
  if (start.topic === 'forces') {
    const friction = before.mu * before.m * 10
    const forces = [
      { to: 'right' as const, size: Math.max(1, before.F), text: `F = ${f(before.F)} N` },
      ...(before.mu && (before.v || before.F) ? [{ to: 'left' as const, size: Math.max(1, Math.min(friction, before.v ? friction : before.F)), text: 'f', color: '#7a4a00' }] : []),
    ]
    return forcesScene({ label, bodies: [{ text: start.body, look: who === 'box' ? undefined : who, forces }], move: { kind: 'along', a: before.a, v: before.v } })
  }
  const position = (t: number) => before.v * t + (before.a * t * t) / 2
  const places = Array.from({ length: 41 }, (_, i) => position((i / 40) * dt))
  const west = Math.max(0, -Math.min(...places))
  const meters = Math.max(0, ...places)
  return moveScene({ who, label, duration: dt, meters: meters || (west ? 0 : 1), west, position, marks: false, reveal: section.asks.some((a) => a === 'dt' || a === 't') ? 0.4 : 1 })
}

export function Live({ start, section, solved }: { start: Start; section: Section; solved: Solved }) {
  const made = useMemo(
    () => (solved.dt > 0 && !solved.problem ? scene(start, section, solved) : null),
    [JSON.stringify([start, section.asks, solved.before, solved.dt, solved.problem])],
  )
  return made && <SceneView scene={made} revealed={false} skins={{}} />
}
