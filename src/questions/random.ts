export type Rng = () => number

/** מחולל מספרים אקראיים עם זרע, כך שאפשר לשחזר בדיוק את אותה שאלה. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function newSeed() {
  // 0 שמור למספרים הקבועים של המפה
  return Math.floor(Math.random() * 0xffffffff) + 1
}

/** מספר שלם מתוך טווח, כולל הקצוות, בקפיצות קבועות. */
export function int(rng: Rng, min: number, max: number, step = 1) {
  const count = Math.floor((max - min) / step) + 1
  return min + Math.floor(rng() * count) * step
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)] as T
}
