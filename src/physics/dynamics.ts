/** החוק השני של ניוטון: תאוצה מתוך הכוח השקול והמסה. */
export function acceleration(netForce: number, mass: number) {
  return netForce / mass
}

/** הכוח המושך הדרוש כדי להגיע ממנוחה למהירות נתונה בזמן נתון, מול כוח התנגדות קבוע. */
export function pullForStart(input: { mass: number; speed: number; time: number; resistance: number }) {
  return input.mass * (input.speed / input.time) + input.resistance
}
