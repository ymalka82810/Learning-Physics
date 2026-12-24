/** החוק השני של ניוטון: תאוצה מתוך הכוח השקול והמסה. */
export function acceleration(netForce: number, mass: number) {
  return netForce / mass
}

/** הכוח המושך הדרוש כדי להגיע ממנוחה למהירות נתונה בזמן נתון, מול כוח התנגדות קבוע. */
export function pullForStart(input: { mass: number; speed: number; time: number; resistance: number }) {
  return input.mass * (input.speed / input.time) + input.resistance
}

/** הערכים שאפשר לבחור בהגדרות לתאוצת הכובד, במטר לשנייה בריבוע */
export const G_OPTIONS = [10, 9.8, 9.81] as const

/** תאוצת הכובד בכל השאלות. משתנה רק דרך setG */
export let G: number = G_OPTIONS[0]

export function setG(value: number) {
  G = value
}

/** מחשב עם g אחר ומחזיר את הקודם. בלי g מחשב עם הנוכחי */
export function withG<T>(g: number | undefined, run: () => T): T {
  if (g === undefined) return run()
  const chosen = G
  G = g
  try {
    return run()
  } finally {
    G = chosen
  }
}

/** מנקה שאריות של שברים בינאריים, כדי ש־15 · 9.81 לא יוצג כ־147.15000000000003 */
export const clean = (value: number) => Math.round(value * 1e6) / 1e6

export function weight(mass: number) {
  return clean(mass * G)
}

/** הנורמל במעלית. תאוצה חיובית היא כלפי מעלה. */
export function normalInElevator(mass: number, acceleration: number) {
  return clean(mass * (G + acceleration))
}

/** חיכוך על משטח אופקי, כשאין כוחות אנכיים נוספים. */
export function frictionForce(coefficient: number, mass: number) {
  return clean(coefficient * weight(mass))
}

/** שני גופים שקשורים בחבל על משטח בלי חיכוך. הכוח מושך את הקדמי, והחבל מושך את האחורי. */
export function connected(input: { pull: number; front: number; back: number }) {
  const shared = input.pull / (input.front + input.back)
  return { acceleration: shared, tension: input.back * shared }
}

/** כוח אופקי שמחזיק גוף על מדרון חלק */
export function horizontalHold(mass: number, sin: number, cos: number) {
  return clean((weight(mass) * sin) / cos)
}

/** גוף על שולחן עם חיכוך, קשור דרך גלגלת לגוף תלוי */
export function tableAndHanging(input: { table: number; hanging: number; coefficient: number }) {
  const shared = clean(((input.hanging - input.coefficient * input.table) * G) / (input.table + input.hanging))
  return { acceleration: shared, tension: clean(input.hanging * (G - shared)) }
}

/** תאוצה במורד מדרון. בלי מקדם חיכוך המדרון חלק. */
export function slopeAcceleration(input: { sin: number; cos: number; coefficient?: number }) {
  return clean(G * (input.sin - (input.coefficient ?? 0) * input.cos))
}
