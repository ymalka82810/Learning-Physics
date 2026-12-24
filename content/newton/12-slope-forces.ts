import { forcesScene, type Motion } from '../../src/engine/scenes'
import { clean, G, horizontalHold, weight } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Slope = { mass: number; angle: number; sin: number; cos: number }
type Climb = Slope & { a: number }
type Drag = Slope & { mu: number }

const ANGLES = [
  { angle: 37, sin: 0.6, cos: 0.8 },
  { angle: 53, sin: 0.8, cos: 0.6 },
]
const along = (n: Slope) => clean(weight(n.mass) * n.sin)
const climb = (n: Climb) => clean(along(n) + n.mass * n.a)
const drag = (n: Drag) => clean(along(n) + n.mu * weight(n.mass) * n.cos)
const scene = (n: Slope, force: string, more: { flat?: boolean; move?: Motion; look?: 'barrel'; rough?: boolean } = {}) =>
  forcesScene({
    label: `כוח נוסף על גוף במדרון של ${n.angle} מעלות`,
    angle: n.angle,
    bodies: [{ look: more.look, text: '', forces: [{ to: 'down', size: 1, text: 'mg' }, { to: 'up', size: n.cos, text: 'N', color: '#0a5cbd' }, { to: 'left', size: 1, text: force, flat: more.flat }, ...(more.rough ? [{ to: 'right' as const, size: 0.6, text: 'f', color: '#7a4a00' }] : [])] }],
    move: more.move,
  })
const given = (n: Slope) => `(g = ${G}, sin ${n.angle}° = ${n.sin}, cos ${n.angle}° = ${n.cos})`

export const slopeForces: Subtopic = {
  id: 'newton-12',
  title: 'כוחות נוספים במדרון',
  lesson: {
    idea: [
      'על מדרון אפשר גם לדחוף, למשוך בחבל או להחזיק. מוסיפים את הכוח לתרשים, ומחברים כוחות לאורך המדרון.',
      'כוח אופקי הוא טריק קטן: רק חלק ממנו פועל לאורך המדרון, והחלק האחר לוחץ את הגוף אל המדרון.',
    ],
    formulas: [
      { math: 'F − m · g · sinθ = m · a', text: 'כוח במעלה מדרון חלק' },
      { math: 'F = m · g · sinθ + μ · m · g · cosθ', text: 'גרירה במעלה במהירות קבועה, עם חיכוך' },
      { math: 'F = (m · g · sinθ) / cosθ', text: 'כוח אופקי שמחזיק גוף על מדרון חלק' },
    ],
    symbols: [
      { sign: 'F', meaning: 'הכוח הנוסף', unit: 'ניוטון' },
      { sign: 'θ', meaning: 'זווית המדרון', unit: 'מעלות' },
      { sign: 'm', meaning: 'המסה', unit: 'קילוגרם' },
      { sign: 'μ', meaning: 'מקדם החיכוך', unit: '' },
      { sign: 'g', meaning: 'תאוצת הכובד', unit: 'מטר לשנייה בריבוע' },
      { sign: 'a', meaning: 'התאוצה', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'מושכים בדיוק m · g · sinθ במדרון חלק', result: 'הגוף נשאר במקום או ממשיך במהירות קבועה.' },
      { change: 'הגוף עולה ויש חיכוך', result: 'החיכוך פונה במורד, ומצטרף לכובד.' },
      { change: 'הגוף יורד ויש חיכוך', result: 'החיכוך פונה במעלה, ועוזר להחזיק.' },
    ],
    explore: explorer({
      inputs: {
        q: { name: 'זווית המדרון', unit: 'מעלות', min: 0, max: 60, step: 5, start: 30 },
        m: { name: 'המסה', unit: 'ק״ג', min: 1, max: 50, step: 1, start: 10 },
      },
      result: { name: 'הכוח האופקי שמחזיק', unit: 'ניוטון', value: (n) => clean(weight(n.m) * Math.tan((n.q * Math.PI) / 180)) },
      math: (n) => `F = ${n.m} · ${G} · ${f(Math.tan((n.q * Math.PI) / 180))} = ${f(clean(weight(n.m) * Math.tan((n.q * Math.PI) / 180)))} N`,
    }),
  },
  templates: [
    template<Climb>({
      id: 'newton-12-climb',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, ANGLES), mass: int(rng, 10, 50, 5), a: int(rng, 1, 3) }),
      text: (n) => `מושכים ארגז של ${n.mass} ק״ג במעלה רמפה חלקה בזווית ${n.angle} מעלות, בכוח של ${f(climb(n))} ניוטון לאורך הרמפה. מה התאוצה שלו? ${given(n)}`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => n.a,
      hint: () => 'מהכוח המושך מחסרים את החלק של המשקל שמושך במורד.',
      solution: (n) => [
        { text: 'החלק של המשקל במורד.', math: `${f(weight(n.mass))} · ${n.sin} = ${f(along(n))} N` },
        { text: 'החוק השני לאורך המדרון.', math: `a = ${f(clean(climb(n) - along(n)))} / ${n.mass} = ${n.a} m/s²` },
      ],
      mistakes: (n) => [{ value: clean(climb(n) / n.mass), explain: 'שכחת את הכובד, שמושך במורד.' }],
      scene: (n) => scene(n, `${f(climb(n))} N`, { move: { kind: 'along', a: -n.a } }),
    }),
    template<Drag>({
      id: 'newton-12-drag',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, ANGLES), mass: int(rng, 10, 60, 5), mu: pick(rng, [0.25, 0.5]) }),
      text: (n) => `גוררים ארגז של ${n.mass} ק״ג במעלה רמפה בזווית ${n.angle} מעלות, במהירות קבועה. מקדם החיכוך ${n.mu}. מה הכוח לאורך הרמפה? ${given(n)}`,
      unit: 'ניוטון',
      answer: drag,
      hint: () => 'מהירות קבועה: הכוח מאזן גם את הכובד וגם את החיכוך, ששניהם במורד.',
      solution: (n) => [
        { text: 'הכובד במורד.', math: `${f(weight(n.mass))} · ${n.sin} = ${f(along(n))} N` },
        { text: 'החיכוך.', math: `${n.mu} · ${f(weight(n.mass))} · ${n.cos} = ${f(clean(drag(n) - along(n)))} N` },
        { text: 'מחברים.', math: `F = ${f(along(n))} + ${f(clean(drag(n) - along(n)))} = ${f(drag(n))} N` },
      ],
      mistakes: (n) => [{ value: clean(2 * along(n) - drag(n)), explain: 'כשהגוף עולה החיכוך פונה במורד, ולכן מחברים.' }],
      scene: (n) => scene(n, 'F = ?', { move: { kind: 'along', v: -50 }, rough: true }),
    }),
    template<Slope>({
      id: 'newton-12-horizontal',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, ANGLES), mass: int(rng, 1, 10) * 6 }),
      text: (n) => `מחזיקים חבית של ${n.mass} ק״ג על מדרון חלק בזווית ${n.angle} מעלות, בכוח אופקי. מה גודל הכוח? ${given(n)}`,
      unit: 'ניוטון',
      answer: (n) => horizontalHold(n.mass, n.sin, n.cos),
      hint: () => 'פרקו את הכוח האופקי: רק F · cosθ פועל לאורך המדרון.',
      solution: (n) => [
        { text: 'לאורך המדרון הכוחות מתאזנים.', math: `F · ${n.cos} = ${f(along(n))}` },
        { text: 'מבודדים את F.', math: `F = ${f(along(n))} / ${n.cos} = ${f(horizontalHold(n.mass, n.sin, n.cos))} N` },
      ],
      mistakes: (n) => [{ value: along(n), explain: 'זה הכוח הדרוש לאורך המדרון. כוח אופקי צריך להיות גדול יותר.' }],
      scene: (n) => scene(n, 'F = ?', { flat: true, look: 'barrel' }),
    }),
  ],
}
