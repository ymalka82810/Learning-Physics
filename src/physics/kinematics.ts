/** מתי ואיפה נפגשים שני גופים שנעים זה לקראת זה. */
export function meeting(input: {
  distance: number
  speedA: number
  speedB: number
  /** בכמה שניות B יוצא אחרי A */
  delayB?: number
}) {
  const { distance, speedA, speedB, delayB = 0 } = input
  const leadA = speedA * delayB
  if (leadA >= distance) {
    // A מגיע אל B עוד לפני ש־B יצא
    return { time: distance / speedA, positionFromA: distance }
  }
  const time = delayB + (distance - leadA) / (speedA + speedB)
  return { time, positionFromA: speedA * time }
}

/** ההעתק כשהולכים בשני כיוונים מאונכים, למשל מזרחה ואז צפונה. */
export function displacementAtRightAngle(a: number, b: number) {
  return Math.hypot(a, b)
}

/** מהירות ממוצעת: כל הדרך חלקי כל הזמן. */
export function averageSpeed(parts: { distance: number; time: number }[]) {
  const distance = parts.reduce((sum, p) => sum + p.distance, 0)
  const time = parts.reduce((sum, p) => sum + p.time, 0)
  return distance / time
}

/** הדרך בתאוצה קבועה. */
export function distanceWithAcceleration(input: { speed?: number; acceleration: number; time: number }) {
  const { speed = 0, acceleration, time } = input
  return speed * time + (acceleration * time * time) / 2
}

/** הדרך מתחילת הבלימה ועד העצירה. */
export function brakingDistance(speed: number, deceleration: number) {
  return (speed * speed) / (2 * deceleration)
}

/** המהירות אחרי דרך נתונה בתאוצה קבועה. */
export function speedAfterDistance(input: { speed: number; acceleration: number; distance: number }) {
  return Math.sqrt(input.speed ** 2 + 2 * input.acceleration * input.distance)
}

/** השטח מתחת לגרף מהירות־זמן, כלומר ההעתק. כל נקודה היא [זמן, מהירות]. */
export function areaUnder(points: [number, number][]) {
  let area = 0
  for (let i = 1; i < points.length; i++) {
    const [t0, v0] = points[i - 1]!
    const [t1, v1] = points[i]!
    area += ((v0 + v1) / 2) * (t1 - t0)
  }
  return area
}

/** מקילומטר לשעה למטר לשנייה */
export const toMetersPerSecond = (kmPerHour: number) => (kmPerHour * 1000) / 3600
