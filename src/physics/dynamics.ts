/** החוק השני של ניוטון: תאוצה מתוך הכוח השקול והמסה. */
export function acceleration(netForce: number, mass: number) {
  return netForce / mass
}

/** הכוח המושך הדרוש כדי להגיע ממנוחה למהירות נתונה בזמן נתון, מול כוח התנגדות קבוע. */
export function pullForStart(input: { mass: number; speed: number; time: number; resistance: number }) {
  return input.mass * (input.speed / input.time) + input.resistance
}

/** תאוצת הכובד בכל השאלות, במטר לשנייה בריבוע */
export const G = 10

export function weight(mass: number) {
  return mass * G
}

/** הנורמל במעלית. תאוצה חיובית היא כלפי מעלה. */
export function normalInElevator(mass: number, acceleration: number) {
  return mass * (G + acceleration)
}

/** חיכוך על משטח אופקי, כשאין כוחות אנכיים נוספים. */
export function frictionForce(coefficient: number, mass: number) {
  return coefficient * weight(mass)
}

/** שני גופים שקשורים בחבל על משטח בלי חיכוך. הכוח מושך את הקדמי, והחבל מושך את האחורי. */
export function connected(input: { pull: number; front: number; back: number }) {
  const shared = input.pull / (input.front + input.back)
  return { acceleration: shared, tension: input.back * shared }
}

/** תאוצה במורד מדרון. בלי מקדם חיכוך המדרון חלק. */
export function slopeAcceleration(input: { sin: number; cos: number; coefficient?: number }) {
  return G * (input.sin - (input.coefficient ?? 0) * input.cos)
}
