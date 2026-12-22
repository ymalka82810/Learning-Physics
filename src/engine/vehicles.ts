import { items, type Variant, type VehicleKind } from '../../content/items'
import { BLUE, INK, RED } from './scene'

/** הסקין שנבחר לכל סוג כלי */
export type Skins = Partial<Record<VehicleKind, string>>

const loaded = new Map<string, HTMLImageElement>()

/** טוען מראש את התמונות של הסקינים שנבחרו. תמונה שלא נטענה מוחלפת בציור הרגיל. */
export async function loadSkins(skins: Skins) {
  const paths = Object.values(skins).flatMap((id) => Object.values(items.find((i) => i.id === id)?.images ?? {}))
  await Promise.all(
    paths
      .filter((path) => !loaded.has(path))
      .map(async (path) => {
        const image = new Image()
        image.src = path
        try {
          await image.decode()
          loaded.set(path, image)
        } catch (e) {
          console.error(e)
        }
      }),
  )
}

function skinImage(skins: Skins, kind: VehicleKind, variant: Variant) {
  const path = items.find((i) => i.id === skins[kind] && i.kind === kind)?.images?.[variant]
  return path ? loaded.get(path) : undefined
}

/** התמונות פונות ימינה, והקצה התחתון שלהן הוא הקרקע. left הוא הקצה השמאלי של הכלי בציור. */
function drawImage(
  c: CanvasRenderingContext2D,
  image: HTMLImageElement,
  at: { left: number; bottom: number; length: number; flip: boolean },
) {
  const height = (at.length * image.naturalHeight) / image.naturalWidth
  c.save()
  c.translate(at.flip ? at.left + at.length : at.left, at.bottom - height)
  if (at.flip) c.scale(-1, 1)
  c.drawImage(image, 0, 0, at.length, height)
  c.restore()
}

export const TRAIN_LENGTH = 60

/** החזית של הרכבת נמצאת בדיוק ב־x, כי ממנה נמדד המרחק. */
export function drawTrain(
  c: CanvasRenderingContext2D,
  at: { x: number; rail: number; facing: 'right' | 'left'; variant: 'red' | 'blue'; skins: Skins },
) {
  const { x, rail, facing, variant, skins } = at
  const left = facing === 'left' ? x : x - TRAIN_LENGTH
  const image = skinImage(skins, 'train', variant)
  if (image) return drawImage(c, image, { left, bottom: rail + 1, length: TRAIN_LENGTH, flip: facing === 'left' })
  c.fillStyle = variant === 'red' ? RED : BLUE
  c.beginPath()
  c.roundRect(left, rail - 32, TRAIN_LENGTH, 27, facing === 'left' ? [14, 3, 3, 5] : [3, 14, 5, 3])
  c.fill()
  c.fillStyle = '#eaf7fb'
  for (const offset of [7, 20, 33, 46]) c.fillRect(left + offset, rail - 26, 8, 9)
  c.fillStyle = INK
  for (const offset of [12, 24, 40, 50]) {
    c.beginPath()
    c.arc(left + offset, rail - 4, 4.5, 0, Math.PI * 2)
    c.fill()
  }
}

/** x הוא מרכז המזחלת. */
export function drawSled(c: CanvasRenderingContext2D, at: { x: number; ground: number; skins: Skins }) {
  const { x, ground, skins } = at
  const image = skinImage(skins, 'sled', 'plain')
  if (image) return drawImage(c, image, { left: x - 25, bottom: ground - 2, length: 57, flip: false })
  c.strokeStyle = INK
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(x - 25, ground - 4)
  c.lineTo(x + 24, ground - 4)
  c.quadraticCurveTo(x + 32, ground - 5, x + 32, ground - 13)
  c.stroke()
  c.fillStyle = '#b98d48'
  c.fillRect(x - 21, ground - 38, 42, 31)
}
