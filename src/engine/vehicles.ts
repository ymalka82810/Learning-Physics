import { findItem, imageAt, items, type Item, type Tier, type Variant, type VehicleKind } from '../../content/items'
import { paints } from '../../content/paints'
import { painted } from './paint'
import { drawBehind, drawFront } from './effects'
import { BLUE, INK, RED } from './scene'

/** הסקין שנבחר לכל סוג כלי, כמו ששמור בפרופיל */
export type SkinChoice = Partial<Record<VehicleKind, string>>

/** הסקינים שמצוירים, עם הרמה של כל אחד */
export type Skins = Partial<Record<VehicleKind, { id: string; tier: Tier; paint?: number }>>

export type Picture = HTMLImageElement | HTMLCanvasElement
const loaded = new Map<string, Picture>()

/** מוריד ברקע את כל תמונות הסקינים, כדי שעמוד הסקינים והשאלות לא יחכו להן. */
export function preloadSkins() {
  for (const path of items.flatMap((i) => Object.values(i.images ?? {}))) new Image().src = path
}

const itemOf = (kind: VehicleKind, skin: { id: string }) => {
  const item = findItem(skin.id)
  return item?.kind === kind ? item : undefined
}

/** הקובץ, ואחרי # הצבע המיוחד אם יש */
const withPaint = (item: Item, path: string, tier: Tier, paint?: number) => `${imageAt(item, path, tier)}${paint ? `#${paint}` : ''}`
const keyOf = (kind: VehicleKind, skin: NonNullable<Skins[VehicleKind]>, path: string) => withPaint(itemOf(kind, skin)!, path, skin.tier, skin.paint)
export const pictureKey = (item: Item, tier: Tier, paint?: number) => withPaint(item, Object.values(item.images!)[0]!, tier, paint)

/** טוען תמונה של סקין, וצובע אותה כשצריך */
export async function loadPicture(key: string): Promise<Picture> {
  const ready = loaded.get(key)
  if (ready) return ready
  const [path, paint] = key.split('#')
  const image = new Image()
  image.src = path!
  await image.decode()
  const found = paints.find((p) => p.id === Number(paint))
  const picture = found ? painted(image, found) : image
  loaded.set(key, picture)
  return picture
}

const pathsOf = (kind: VehicleKind, skin: NonNullable<Skins[VehicleKind]>) =>
  Object.values(itemOf(kind, skin)?.images ?? {}).map((path) => keyOf(kind, skin, path))

/** טוען מראש את התמונות של הסקינים שנבחרו. תמונה שלא נטענה מוחלפת בציור הרגיל. */
export async function loadSkins(skins: Skins) {
  const paths = Object.entries(skins).flatMap(([kind, skin]) => pathsOf(kind as VehicleKind, skin))
  await Promise.all(
    paths
      .filter((path) => !loaded.has(path))
      .map((path) => loadPicture(path).catch((e) => console.error(e))),
  )
}

export function skinImage(skins: Skins, kind: VehicleKind, variant: Variant = 'plain') {
  const skin = skins[kind]
  if (!skin) return undefined
  const path = itemOf(kind, skin)?.images?.[variant]
  return path ? loaded.get(keyOf(kind, skin, path)) : undefined
}

export const widthOf = (p: Picture) => ('naturalWidth' in p ? p.naturalWidth : p.width)
export const heightOf = (p: Picture) => ('naturalHeight' in p ? p.naturalHeight : p.height)

/** מצייר סקין של גוף שעומד על bottom וממורכז ב־x, ברוחב width. מחזיר false כשאין סקין, ואז מציירים את הרגיל */
export function drawSkin(c: CanvasRenderingContext2D, skins: Skins, kind: VehicleKind, at: { x: number; bottom: number; width: number; height?: number }) {
  const image = skinImage(skins, kind)
  if (!image) return false
  drawImage(c, image, skins[kind]!, { left: at.x - at.width / 2, bottom: at.bottom, length: at.width, height: at.height })
  return true
}

/** התמונות פונות ימינה, והקצה התחתון שלהן הוא הקרקע. left הוא הקצה השמאלי של הכלי בציור. */
export function drawImage(
  c: CanvasRenderingContext2D,
  image: Picture,
  skin: { id: string; tier: Tier },
  at: { left: number; bottom: number; length: number; height?: number; flip?: boolean },
) {
  const height = at.height ?? (at.length * heightOf(image)) / widthOf(image)
  const dressed = { ...skin, w: at.length, h: height }
  c.save()
  c.translate(at.flip ? at.left + at.length : at.left, at.bottom - height)
  if (at.flip) c.scale(-1, 1)
  drawBehind(c, dressed)
  c.drawImage(image, 0, 0, at.length, height)
  drawFront(c, image, dressed)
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
  if (image) return drawImage(c, image, skins.train!, { left, bottom: rail + 1, length: TRAIN_LENGTH, flip: facing === 'left' })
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
  if (image) return drawImage(c, image, skins.sled!, { left: x - 25, bottom: ground - 2, length: 57, flip: false })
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
export const BUS_LENGTH = 76
export const PLANE_LENGTH = 64

/** נוסעת ימינה, והחזית שלה ב־x. */
export function drawCar(c: CanvasRenderingContext2D, at: { x: number; ground: number; skins: Skins }) {
  const { x, ground, skins } = at
  const left = x - CAR_LENGTH
  const image = skinImage(skins, 'car', 'plain')
  if (image) return drawImage(c, image, skins.car!, { left, bottom: ground, length: CAR_LENGTH, flip: false })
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
  if (image) return drawImage(c, image, skins.truck!, { left, bottom: ground, length: TRUCK_LENGTH, flip: false })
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

/** נוסע ימינה, והחזית שלו ב־x. */
export function drawBus(c: CanvasRenderingContext2D, at: { x: number; ground: number; skins: Skins }) {
  const { x, ground, skins } = at
  const left = x - BUS_LENGTH
  const image = skinImage(skins, 'bus', 'plain')
  if (image) return drawImage(c, image, skins.bus!, { left, bottom: ground, length: BUS_LENGTH, flip: false })
  c.fillStyle = '#e8a23a'
  c.beginPath()
  c.roundRect(left, ground - 37, BUS_LENGTH, 30, [6, 10, 3, 3])
  c.fill()
  c.fillStyle = '#eaf7fb'
  for (const offset of [5, 18, 31, 44]) c.fillRect(left + offset, ground - 32, 10, 11)
  c.fillRect(left + 61, ground - 32, 11, 16)
  wheels(c, [left + 15, left + 60], ground, 6.5)
}

/** טס ימינה. x הוא מרכז המטוס, ו־y תחתיתו, שממנה משתחררת החבילה */
export function drawPlane(c: CanvasRenderingContext2D, at: { x: number; y: number; skins: Skins }) {
  const { x, y, skins } = at
  const left = x - PLANE_LENGTH / 2
  const image = skinImage(skins, 'plane', 'plain')
  if (image) return drawImage(c, image, skins.plane!, { left, bottom: y, length: PLANE_LENGTH, flip: false })
  c.fillStyle = '#e9eef1'
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.beginPath()
  // גוף, זנב וחרטום
  c.moveTo(left, y - 26)
  c.lineTo(left + 10, y - 26)
  c.lineTo(left + 18, y - 16)
  c.lineTo(left + 52, y - 16)
  c.quadraticCurveTo(left + PLANE_LENGTH, y - 12, left + PLANE_LENGTH, y - 8)
  c.quadraticCurveTo(left + 56, y - 2, left + 44, y - 2)
  c.lineTo(left + 10, y - 7)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = BLUE
  c.beginPath()
  c.moveTo(left + 26, y - 10)
  c.lineTo(left + 42, y - 10)
  c.lineTo(left + 28, y)
  c.lineTo(left + 20, y)
  c.fill()
  for (const offset of [28, 35, 42]) c.fillRect(left + offset, y - 14, 4, 4)
}

/** רחפן שממורכז ב־x, ותחתיתו ב־y */
export function drawDrone(c: CanvasRenderingContext2D, at: { x: number; y: number }) {
  const { x, y } = at
  c.strokeStyle = INK
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(x - 24, y - 10)
  c.lineTo(x + 24, y - 10)
  for (const side of [-24, 24]) {
    c.moveTo(x + side, y - 10)
    c.lineTo(x + side, y - 17)
    c.moveTo(x + side - 12, y - 17)
    c.lineTo(x + side + 12, y - 17)
  }
  c.moveTo(x - 8, y - 6)
  c.lineTo(x - 11, y)
  c.moveTo(x + 8, y - 6)
  c.lineTo(x + 11, y)
  c.stroke()
  c.fillStyle = BLUE
  c.beginPath()
  c.roundRect(x - 11, y - 14, 22, 10, 4)
  c.fill()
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

/** מי שיש לו אורות בלימה מאחור */
export const HAS_BRAKE_LIGHT: readonly string[] = ['car', 'truck', 'bus', 'motorcycle', 'train']

/** אורות בלימה: נדלקים כשהרכב מאט, כדי שרואים בלימה גם כשהמהירות יורדת רק במעט */
export function drawBrakeLight(c: CanvasRenderingContext2D, rear: number, ground: number) {
  c.save()
  c.fillStyle = 'rgba(255, 45, 20, 0.35)'
  c.beginPath()
  c.arc(rear, ground - 17, 9, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#ff2d14'
  c.strokeStyle = '#fff'
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(rear, ground - 17, 4, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  c.restore()
}

/** האם הגוף מאט ברגע t, לפי המקום שלו */
export function isSlowing(x: (t: number) => number, t: number, T: number) {
  const h = T / 500
  if (!(h > 0)) return false
  const at = Math.min(Math.max(t, h), T - h)
  const [before, now, after] = [x(at - h), x(at), x(at + h)]
  return Math.abs(now - before) - Math.abs(after - now) > 1e-6 * Math.abs(now - before)
}
