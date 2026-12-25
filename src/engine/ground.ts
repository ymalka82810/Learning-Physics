import type { Scene } from './scene'

/** על מה עומדים, כשהשאלה אומרת את זה. בלי ground הקרקע היא לפי מזג האוויר. dirt: עפר, גם כשיורד שלג */
export type Ground = 'ice' | 'snow' | 'mud' | 'dirt' | 'plank' | 'moon' | 'planet'

let current: Ground | undefined

/** הקרקע של הציור שמצויר עכשיו */
export const groundNow = () => current

export const GROUNDS: Record<Ground, [string, string]> = {
  ice: ['#bfe6f8', '#6fb6d8'],
  snow: ['#f4f8fb', '#c5d6e2'],
  mud: ['#7a5a36', '#54391d'],
  dirt: ['#d9b36c', '#b98d48'],
  // רמפה מקרשים. נראית רק על מדרון, והאדמה שמתחת נשארת רגילה
  plank: ['#d9a866', '#8a5a2b'],
  moon: ['#b9bcc2', '#8b8f97'],
  planet: ['#c9785a', '#9a5138'],
}

/** אותו אירוע, על הקרקע שהשאלה מתארת */
export function withGround(scene: Scene, ground: Ground): Scene {
  const under = <A extends unknown[]>(draw: (...args: A) => void) => (...args: A) => {
    const before = current
    current = ground
    try {
      draw(...args)
    } finally {
      current = before
    }
  }
  return {
    ...scene,
    ground,
    draw: under(scene.draw),
    ...(scene.tries && { tries: scene.tries.map((t) => ({ ...t, draw: under(t.draw), ...(t.mark && { mark: under(t.mark) }) })) }),
  }
}

/** לשאלה שמורה בנה: לפי מה שכתוב בסיפור שלה */
export function groundIn(text: string): Ground | undefined {
  if (/קרח|קפוא/.test(text)) return 'ice'
  if (/שלג|מושלג/.test(text)) return 'snow'
  if (/בוץ/.test(text)) return 'mud'
}
