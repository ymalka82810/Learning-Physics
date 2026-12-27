import { expect, it } from 'vitest'
import art from '../content/bite-apple.json'
import { bitesOf } from '../src/game/BittenApple'

it('כל מספר מורכב מחתיכה לכל ספרה, צמודות זו לזו ובתוך התמונה', () => {
  for (const n of [0, 7, 63, 128, 2456]) {
    const bites = bitesOf(n)!
    expect(bites).toHaveLength(String(n).length)
    bites.forEach((b, i) => {
      if (i) expect(b.x).toBe(bites[i - 1]!.x + bites[i - 1]!.width)
      expect(b.fromX).toBeGreaterThanOrEqual(0)
      expect(b.fromX + b.width).toBeLessThanOrEqual(art.atlasWidth)
      expect(b.fromY + b.height).toBeLessThanOrEqual(art.atlasHeight)
    })
  }
  expect(bitesOf(10000)).toBeNull()
})
