import type { Scene } from '../src/engine/scene'

export const numbersIn = (text: string) => (text.replaceAll(',', '').match(/\d+(\.\d+)?/g) ?? []).map(Number)

/** כל המספרים שנכתבים על הציור עד הרגע end. מספרי הסרגל לא נספרים, כי הם רק קנה מידה */
export const writtenOn = (scene: Scene, end: number) => new Set(textOn(scene, end).flatMap(numbersIn))

/** כל מה שנכתב על הציור עד הרגע end */
export function textOn({ draw }: Scene, end: number) {
  const seen: string[] = []
  const known: Record<string, unknown> = {
    strokeText: (text: string) => seen.push(text),
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => ({ addColorStop() {} }),
  }
  const c = new Proxy({}, { get: (_, key) => known[String(key)] ?? (() => {}), set: () => true }) as CanvasRenderingContext2D
  for (let i = 0; i <= 12; i++) draw(c, { w: 340, h: 200, t: (end * i) / 12, skins: {} })
  return seen
}
