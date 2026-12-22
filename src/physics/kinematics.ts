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
