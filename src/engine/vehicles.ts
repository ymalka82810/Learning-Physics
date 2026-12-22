import { items, type Variant, type VehicleKind } from '../../content/items'
import { BLUE, INK, RED } from './scene'

/** הסקין שנבחר לכל סוג כלי */
export type Skins = Partial<Record<VehicleKind, string>>

const loaded = new Map<string, HTMLImageElement>()

/** מוריד ברקע את כל תמונות הסקינים, כדי שעמוד הסקינים והשאלות לא יחכו להן. */
export function preloadSkins() {
  for (const path of items.flatMap((i) => Object.values(i.images ?? {}))) new Image().src = path
}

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

function wheels(c: CanvasRenderingContext2D, xs: number[], ground: number, radius: number) {
  for (const x of xs) {
    c.fillStyle = INK
    c.beginPath()
    c.arc(x, ground - radius, radius, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#9aa7b2'
    c.beginPath()
    c.arc(x, ground - radius, radius * 0.4, 0, Math.PI * 2)
    c.fill()
  }
}

export const CAR_LENGTH = 60
export const TRUCK_LENGTH = 72

/** נוסעת ימינה, והחזית שלה ב־x. */
export function drawCar(c: CanvasRenderingContext2D, at: { x: number; ground: number; skins: Skins }) {
  const { x, ground, skins } = at
  const left = x - CAR_LENGTH
  const image = skinImage(skins, 'car', 'plain')
  if (image) return drawImage(c, image, { left, bottom: ground, length: CAR_LENGTH, flip: false })
  c.fillStyle = RED
  c.beginPath()
  c.roundRect(left, ground - 20, CAR_LENGTH, 14, [6, 8, 4, 4])
  c.roundRect(left + 12, ground - 32, 32, 14, [9, 12, 0, 0])
  c.fill()
  c.fillStyle = '#eaf7fb'
  c.fillRect(left + 17, ground - 28, 10, 8)
  c.fillRect(left + 30, ground - 28, 10, 8)
  wheels(c, [left + 14, left + 46], ground, 6)
}

/** נוסעת ימינה, והחזית שלה ב־x. */
export function drawTruck(c: CanvasRenderingContext2D, at: { x: number; ground: number; skins: Skins }) {
  const { x, ground, skins } = at
  const left = x - TRUCK_LENGTH
  const image = skinImage(skins, 'truck', 'plain')
  if (image) return drawImage(c, image, { left, bottom: ground, length: TRUCK_LENGTH, flip: false })
  c.fillStyle = '#e9eef1'
  c.fillRect(left, ground - 42, 48, 33)
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.strokeRect(left, ground - 42, 48, 33)
  c.fillStyle = BLUE
  c.beginPath()
  c.roundRect(left + 50, ground - 33, 22, 25, [4, 8, 3, 0])
  c.fill()
  c.fillStyle = '#eaf7fb'
  c.fillRect(left + 58, ground - 29, 10, 9)
  wheels(c, [left + 11, left + 25, left + 60], ground, 6.5)
}

/** x הוא מרכז הדמות. */
export function drawPerson(c: CanvasRenderingContext2D, at: { x: number; ground: number; stride: number }) {
  const { x, ground, stride } = at
  const swing = Math.sin(stride) * 7
  c.strokeStyle = INK
  c.lineWidth = 4
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(x - swing, ground - 2)
  c.lineTo(x, ground - 16)
  c.lineTo(x + swing, ground - 2)
  c.stroke()
  c.strokeStyle = RED
  c.lineWidth = 10
  c.beginPath()
  c.moveTo(x, ground - 20)
  c.lineTo(x, ground - 31)
  c.stroke()
  c.lineCap = 'butt'
  c.fillStyle = '#a8713a'
  c.beginPath()
  c.arc(x, ground - 42, 6.5, 0, Math.PI * 2)
  c.fill()
}
