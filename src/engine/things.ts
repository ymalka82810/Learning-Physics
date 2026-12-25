import { INK, RED } from './scene'
import {
  BUS_LENGTH,
  CAR_LENGTH,
  drawBus,
  drawCar,
  drawPerson,
  drawTrain,
  TRAIN_LENGTH,
  drawSkin,
  drawTruck,
  skinImage,
  TRUCK_LENGTH,
  type Skins,
} from './vehicles'

/**
 * כל מה שהשאלות מזכירות בשמו: חפצים, כלי רכב ופרטי נוף.
 * כל דבר עומד על bottom וממורכז ב־x. מה שכבר יש לו סקין מצויר עם הסקין של התלמיד.
 */
export type ThingName =
  // כלי רכב
  | 'car' | 'truck' | 'bus' | 'bike' | 'motorcycle' | 'scooter' | 'ambulance' | 'taxi' | 'police' | 'towtruck' | 'trailer' | 'boat' | 'raft' | 'cart' | 'wagon' | 'sled' | 'train' | 'bluetrain'
  // אנשים
  | 'person' | 'child' | 'worker' | 'sledder'
  // חפצים
  | 'box' | 'crate' | 'ball' | 'stone' | 'hammer' | 'sack' | 'parcel' | 'bag' | 'suitcase' | 'sofa' | 'cupboard' | 'fridge' | 'barrel' | 'book' | 'weight' | 'bucket' | 'lantern' | 'bullet' | 'rocket' | 'firework' | 'puck' | 'coin' | 'lamp' | 'mattress' | 'table'
  // נוף
  | 'tree' | 'fallen' | 'falling' | 'light' | 'house' | 'village' | 'building' | 'restaurant' | 'station' | 'pump' | 'bridge' | 'barrier' | 'sign' | 'bend' | 'junction' | 'cone' | 'finish' | 'well' | 'cliff' | 'dock' | 'feather' | 'helicopter'

/** רוחב וגובה טבעיים בפיקסלים */
export const SIZE: Record<ThingName, [width: number, height: number]> = {
  car: [CAR_LENGTH, 32], truck: [TRUCK_LENGTH, 42], bus: [BUS_LENGTH, 37], bike: [40, 40], motorcycle: [46, 36], scooter: [34, 40],
  ambulance: [64, 40], taxi: [CAR_LENGTH, 40], police: [CAR_LENGTH, 40], towtruck: [TRUCK_LENGTH, 42], trailer: [50, 30], boat: [64, 30], raft: [64, 16],
  cart: [54, 30], wagon: [52, 34], sled: [57, 38], train: [TRAIN_LENGTH, 32], bluetrain: [TRAIN_LENGTH, 32],
  person: [16, 49], child: [12, 33], worker: [16, 49], sledder: [57, 66],
  box: [48, 38], crate: [48, 38], ball: [18, 18], stone: [18, 14], hammer: [18, 24], sack: [30, 34], parcel: [20, 16], bag: [24, 22],
  suitcase: [46, 36], sofa: [72, 36], cupboard: [42, 62], fridge: [34, 62], barrel: [34, 42], book: [14, 38], weight: [24, 22], bucket: [30, 30],
  lantern: [24, 32], bullet: [18, 7], rocket: [20, 46], firework: [10, 28], puck: [30, 9], coin: [12, 12], lamp: [34, 26], mattress: [50, 10], table: [110, 40],
  tree: [34, 60], fallen: [64, 22], falling: [52, 46], light: [16, 56], house: [46, 46], village: [88, 46], building: [42, 70], restaurant: [46, 46], station: [54, 44], pump: [70, 52],
  bridge: [66, 40], barrier: [30, 24], sign: [34, 40], bend: [30, 40], junction: [44, 8], cone: [14, 20], finish: [22, 46], well: [40, 40],
  cliff: [70, 100], dock: [60, 18], feather: [14, 30], helicopter: [80, 36],
}

function rect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, line = true) {
  c.fillStyle = fill
  c.fillRect(x, y, w, h)
  if (!line) return
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.strokeRect(x, y, w, h)
}

function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line = false) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
  if (line) {
    c.strokeStyle = INK
    c.lineWidth = 1.5
    c.stroke()
  }
}

function path(c: CanvasRenderingContext2D, points: [number, number][], stroke = INK, width = 2) {
  c.strokeStyle = stroke
  c.lineWidth = width
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.stroke()
  c.lineCap = 'butt'
}

function shape(c: CanvasRenderingContext2D, points: [number, number][], fill: string) {
  c.fillStyle = fill
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fill()
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.stroke()
}

function wheel(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  disc(c, x, y, r, INK)
  disc(c, x, y, r * 0.4, '#9aa7b2')
}

/** רוכב: ראש וגוף מעל מושב בנקודה x,y */
function rider(c: CanvasRenderingContext2D, x: number, y: number) {
  path(c, [[x, y], [x + 4, y + 9], [x + 2, y + 15]], INK, 3.5)
  path(c, [[x, y], [x + 6, y - 11]], RED, 8)
  path(c, [[x + 6, y - 10], [x + 15, y - 4]], INK, 2.5)
  disc(c, x + 9, y - 19, 5.5, '#a8713a')
}

/** סקין של כלי שאין לו ציור קודם. מחזיר false כשאין */
function skinned(c: CanvasRenderingContext2D, skins: Skins, kind: 'bike' | 'motorcycle' | 'scooter' | 'boat' | 'rocket', x: number, bottom: number, width: number) {
  return drawSkin(c, skins, kind, { x, bottom, width })
}

type Draw = (c: CanvasRenderingContext2D, x: number, y: number, skins: Skins) => void

function building(c: CanvasRenderingContext2D, x: number, y: number, floors: number, fill: string) {
  rect(c, x - 21, y - floors * 17 - 2, 42, floors * 17 + 2, fill)
  for (let i = 0; i < floors; i++) for (const dx of [-15, -4, 7]) rect(c, x + dx, y - (i + 1) * 17 + 3, 8, 9, '#eaf7fb', false)
}

function house(c: CanvasRenderingContext2D, x: number, y: number) {
  rect(c, x - 18, y - 28, 36, 28, '#f1dfc0')
  shape(c, [[x - 23, y - 28], [x, y - 46], [x + 23, y - 28]], '#b4533a')
  rect(c, x - 5, y - 16, 10, 16, '#8a6a45')
  rect(c, x - 15, y - 22, 7, 8, '#eaf7fb')
  rect(c, x + 8, y - 22, 7, 8, '#eaf7fb')
}

const DRAW: Record<ThingName, Draw> = {
  car: (c, x, y, skins) => drawCar(c, { x: x + CAR_LENGTH / 2, ground: y, skins }),
  truck: (c, x, y, skins) => drawTruck(c, { x: x + TRUCK_LENGTH / 2, ground: y, skins }),
  bus: (c, x, y, skins) => drawBus(c, { x: x + BUS_LENGTH / 2, ground: y, skins }),
  bike: (c, x, y, skins) => {
    // עם סקין הרוכב עדיין מצויר עליו
    if (skinned(c, skins, 'bike', x, y, 40)) return rider(c, x - 4, y - 23)
    for (const dx of [-12, 12]) {
      c.strokeStyle = INK
      c.lineWidth = 2.5
      c.beginPath()
      c.arc(x + dx, y - 9, 8, 0, Math.PI * 2)
      c.stroke()
    }
    path(c, [[x - 12, y - 9], [x - 3, y - 20], [x + 9, y - 19], [x + 12, y - 9], [x, y - 9], [x - 3, y - 20]], '#0a5cbd', 2.5)
    rider(c, x - 4, y - 23)
  },
  motorcycle: (c, x, y, skins) => {
    if (skinned(c, skins, 'motorcycle', x, y, 46)) return rider(c, x - 6, y - 21)
    wheel(c, x - 15, y - 8, 8)
    wheel(c, x + 15, y - 8, 8)
    shape(c, [[x - 18, y - 17], [x - 4, y - 19], [x + 10, y - 22], [x + 15, y - 12], [x - 8, y - 9]], RED)
    path(c, [[x + 15, y - 8], [x + 9, y - 25], [x + 14, y - 27]], INK, 2.5)
    rider(c, x - 6, y - 21)
  },
  scooter: (c, x, y, skins) => {
    const standing = () => {
      path(c, [[x - 6, y - 8], [x - 3, y - 17], [x - 2, y - 30]], INK, 3.5)
      path(c, [[x - 2, y - 28], [x + 9, y - 27]], RED, 4)
      disc(c, x - 1, y - 36, 5, '#a8713a')
    }
    if (skinned(c, skins, 'scooter', x, y, 34)) return standing()
    wheel(c, x - 11, y - 5, 5)
    wheel(c, x + 11, y - 5, 5)
    path(c, [[x - 11, y - 6], [x + 6, y - 7], [x + 11, y - 5], [x + 8, y - 30], [x + 13, y - 31]], '#0a5cbd', 3)
    standing()
  },
  ambulance: (c, x, y) => {
    shape(c, [[x - 32, y - 6], [x - 32, y - 34], [x + 16, y - 34], [x + 32, y - 20], [x + 32, y - 6]], '#f7fafb')
    rect(c, x + 16, y - 30, 9, 10, '#bfe3f5')
    rect(c, x - 14, y - 29, 5, 17, RED, false)
    rect(c, x - 20, y - 23, 17, 5, RED, false)
    rect(c, x - 4, y - 39, 10, 5, '#2f7fd8')
    wheel(c, x - 20, y - 6, 6)
    wheel(c, x + 20, y - 6, 6)
  },
  taxi: (c, x, y, skins) => {
    drawCar(c, { x: x + CAR_LENGTH / 2, ground: y, skins })
    rect(c, x - 11, y - 41, 22, 9, '#ffd23f')
    c.fillStyle = INK
    c.font = 'bold 7px sans-serif'
    c.textAlign = 'center'
    c.fillText('TAXI', x - 1, y - 34)
  },
  police: (c, x, y, skins) => {
    drawCar(c, { x: x + CAR_LENGTH / 2, ground: y, skins })
    rect(c, x - 11, y - 39, 11, 7, '#2f7fd8')
    rect(c, x, y - 39, 11, 7, RED)
    rect(c, x - 18, y - 17, 34, 6, '#f7fafb', false)
  },
  towtruck: (c, x, y, skins) => {
    drawTruck(c, { x: x + TRUCK_LENGTH / 2, ground: y, skins })
    path(c, [[x - 6, y - 42], [x - 36, y - 56], [x - 36, y - 36]], '#8a6a45', 3.5)
    rect(c, x - 14, y - 48, 9, 6, '#ffb12e')
  },
  trailer: (c, x, y) => {
    rect(c, x - 25, y - 28, 46, 20, '#c9d3da')
    path(c, [[x + 21, y - 12], [x + 30, y - 12]], INK, 2.5)
    wheel(c, x - 4, y - 7, 7)
  },
  boat: (c, x, y, skins) => {
    if (skinned(c, skins, 'boat', x, y, 64)) return
    shape(c, [[x - 30, y - 14], [x + 32, y - 14], [x + 20, y], [x - 24, y]], '#b4533a')
    path(c, [[x - 30, y - 9], [x + 28, y - 9]], '#f7fafb', 2)
    rect(c, x - 16, y - 24, 18, 10, '#f7fafb')
  },
  raft: (c, x, y) => {
    for (let i = 0; i < 4; i++) rect(c, x - 32, y - 16 + i * 4, 64, 4, i % 2 ? '#a9793f' : '#b98d48')
  },
  cart: (c, x, y) => {
    rect(c, x - 27, y - 18, 54, 9, '#8fa1ad')
    path(c, [[x - 27, y - 18], [x - 34, y - 32]], INK, 3)
    wheel(c, x - 18, y - 6, 6)
    wheel(c, x + 18, y - 6, 6)
  },
  wagon: (c, x, y) => {
    shape(c, [[x - 26, y - 34], [x + 26, y - 34], [x + 21, y - 11], [x - 21, y - 11]], '#8fa1ad')
    wheel(c, x - 14, y - 7, 7)
    wheel(c, x + 14, y - 7, 7)
  },
  sled: (c, x, y, skins) => {
    if (drawSkin(c, skins, 'sled', { x, bottom: y - 2, width: 57 })) return
    path(c, [[x - 28, y - 3], [x + 20, y - 3], [x + 28, y - 7], [x + 28, y - 13]], INK, 3)
    rect(c, x - 22, y - 36, 42, 31, '#b98d48')
  },
  train: (c, x, y, skins) => drawTrain(c, { x: x + TRAIN_LENGTH / 2, rail: y, facing: 'right', variant: 'red', skins }),
  bluetrain: (c, x, y, skins) => drawTrain(c, { x: x + TRAIN_LENGTH / 2, rail: y, facing: 'right', variant: 'blue', skins }),
  sledder: (c, x, y, skins) => {
    DRAW.sled(c, x, y, skins)
    // ילדה יושבת על המזחלת
    path(c, [[x - 6, y - 36], [x + 9, y - 37], [x + 17, y - 30]], INK, 3.5)
    path(c, [[x - 6, y - 37], [x - 4, y - 51]], RED, 8)
    disc(c, x - 3, y - 58, 6, '#a8713a')
    path(c, [[x - 9, y - 60], [x - 14, y - 54]], '#6e4522', 3)
  },
  person: (c, x, y) => drawPerson(c, { x, ground: y, stride: 0.6 }),
  child: (c, x, y) => {
    path(c, [[x - 5, y - 1], [x, y - 11], [x + 6, y - 3]], INK, 3)
    path(c, [[x, y - 13], [x + 1, y - 22]], '#ffb12e', 7)
    path(c, [[x - 6, y - 17], [x + 1, y - 20], [x + 8, y - 16]], INK, 2)
    disc(c, x + 2, y - 28, 5, '#a8713a')
  },
  worker: (c, x, y) => {
    drawPerson(c, { x, ground: y, stride: 0.4 })
    disc(c, x, y - 47, 6, '#ffb12e')
    rect(c, x - 9, y - 47, 18, 3, '#ffb12e', false)
  },
  box: (c, x, y, skins) => {
    if (drawSkin(c, skins, 'box', { x, bottom: y, width: 48, height: 38 })) return
    rect(c, x - 24, y - 38, 48, 38, '#b98d48')
  },
  crate: (c, x, y, skins) => {
    if (drawSkin(c, skins, 'box', { x, bottom: y, width: 48, height: 38 })) return
    rect(c, x - 24, y - 38, 48, 38, '#b98d48')
    path(c, [[x - 24, y - 38], [x + 24, y]], '#6e4522', 2)
    path(c, [[x + 24, y - 38], [x - 24, y]], '#6e4522', 2)
  },
  ball: (c, x, y, skins) => {
    if (drawSkin(c, skins, 'ball', { x, bottom: y, width: 18 })) return
    disc(c, x, y - 9, 9, '#e2452b', true)
    path(c, [[x - 8, y - 9], [x + 8, y - 9]], '#f7fafb', 2)
  },
  stone: (c, x, y) => shape(c, [[x - 9, y - 3], [x - 6, y - 11], [x + 2, y - 14], [x + 9, y - 8], [x + 7, y - 1], [x - 4, y]], '#8d959e'),
  hammer: (c, x, y) => {
    rect(c, x - 2, y - 20, 5, 20, '#b98d48')
    rect(c, x - 9, y - 25, 19, 9, '#66707a')
  },
  sack: (c, x, y) => {
    c.fillStyle = '#c9a46a'
    c.strokeStyle = INK
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(x - 6, y - 26)
    c.quadraticCurveTo(x - 22, y - 4, x - 10, y)
    c.lineTo(x + 10, y)
    c.quadraticCurveTo(x + 22, y - 4, x + 6, y - 26)
    c.lineTo(x + 10, y - 34)
    c.lineTo(x - 10, y - 34)
    c.closePath()
    c.fill()
    c.stroke()
    path(c, [[x - 7, y - 26], [x + 7, y - 26]], '#6e4522', 3)
  },
  parcel: (c, x, y) => {
    rect(c, x - 10, y - 16, 20, 16, '#c4321a')
    path(c, [[x, y - 16], [x, y]], '#ffd23f', 2.5)
    path(c, [[x - 10, y - 8], [x + 10, y - 8]], '#ffd23f', 2.5)
  },
  bag: (c, x, y) => {
    path(c, [[x - 6, y - 14], [x - 5, y - 21], [x + 5, y - 21], [x + 6, y - 14]], INK, 2.5)
    shape(c, [[x - 12, y - 14], [x + 12, y - 14], [x + 10, y], [x - 10, y]], '#3d7a4e')
  },
  suitcase: (c, x, y) => {
    path(c, [[x - 9, y - 29], [x - 9, y - 35], [x + 9, y - 35], [x + 9, y - 29]], INK, 3)
    rect(c, x - 23, y - 29, 46, 29, '#8a4b32')
    path(c, [[x - 12, y - 28], [x - 12, y - 1]], '#e8c98a', 3)
    path(c, [[x + 12, y - 28], [x + 12, y - 1]], '#e8c98a', 3)
  },
  sofa: (c, x, y) => {
    rect(c, x - 32, y - 36, 64, 20, '#4f7fb0')
    rect(c, x - 36, y - 20, 72, 15, '#3f6a96')
    rect(c, x - 36, y - 28, 10, 23, '#5c8fc2')
    rect(c, x + 26, y - 28, 10, 23, '#5c8fc2')
    for (const dx of [-30, 26]) rect(c, x + dx, y - 5, 4, 5, INK, false)
  },
  cupboard: (c, x, y) => {
    rect(c, x - 21, y - 62, 42, 58, '#9a6a3d')
    path(c, [[x, y - 60], [x, y - 6]], '#5c3b1e', 2)
    for (const dx of [-5, 5]) disc(c, x + dx, y - 33, 2, INK)
    for (const dx of [-18, 14]) rect(c, x + dx, y - 4, 4, 4, INK, false)
  },
  fridge: (c, x, y) => {
    rect(c, x - 17, y - 62, 34, 62, '#eef2f5')
    path(c, [[x - 17, y - 40], [x + 17, y - 40]], INK, 1.5)
    path(c, [[x + 11, y - 56], [x + 11, y - 46]], INK, 3)
    path(c, [[x + 11, y - 34], [x + 11, y - 20]], INK, 3)
  },
  barrel: (c, x, y) => {
    shape(c, [[x - 13, y - 42], [x + 13, y - 42], [x + 18, y - 21], [x + 13, y], [x - 13, y], [x - 18, y - 21]], '#2f7fd8')
    path(c, [[x - 16, y - 30], [x + 16, y - 30]], INK, 2)
    path(c, [[x - 16, y - 12], [x + 16, y - 12]], INK, 2)
  },
  book: (c, x, y) => {
    rect(c, x - 7, y - 38, 14, 38, '#7a3fb0')
    rect(c, x - 4, y - 32, 8, 3, '#ffd23f', false)
  },
  weight: (c, x, y) => {
    path(c, [[x - 5, y - 16], [x - 4, y - 21], [x + 4, y - 21], [x + 5, y - 16]], INK, 2.5)
    shape(c, [[x - 9, y - 16], [x + 9, y - 16], [x + 12, y], [x - 12, y]], '#66707a')
  },
  bucket: (c, x, y) => {
    path(c, [[x - 13, y - 22], [x, y - 31], [x + 13, y - 22]], INK, 2)
    shape(c, [[x - 15, y - 22], [x + 15, y - 22], [x + 11, y], [x - 11, y]], '#8fa1ad')
  },
  lantern: (c, x, y) => {
    path(c, [[x, y - 32], [x, y - 27]], INK, 2)
    shape(c, [[x - 12, y - 22], [x, y - 28], [x + 12, y - 22]], '#3d4a55')
    rect(c, x - 9, y - 22, 18, 18, '#ffd23f')
    path(c, [[x, y - 22], [x, y - 4]], INK, 1.5)
    rect(c, x - 11, y - 4, 22, 4, '#3d4a55')
  },
  bullet: (c, x, y) => {
    rect(c, x - 9, y - 7, 11, 7, '#d8a33a')
    shape(c, [[x + 2, y - 7], [x + 9, y - 3.5], [x + 2, y]], '#66707a')
  },
  rocket: (c, x, y, skins) => {
    if (skinned(c, skins, 'rocket', x, y, 24)) return
    shape(c, [[x - 7, y - 34], [x, y - 46], [x + 7, y - 34], [x + 7, y - 6], [x - 7, y - 6]], '#eef2f5')
    disc(c, x, y - 28, 3.5, '#bfe3f5', true)
    shape(c, [[x - 7, y - 16], [x - 13, y - 3], [x - 7, y - 6]], RED)
    shape(c, [[x + 7, y - 16], [x + 13, y - 3], [x + 7, y - 6]], RED)
    shape(c, [[x - 4, y - 6], [x, y + 5], [x + 4, y - 6]], '#ff9a2e')
  },
  firework: (c, x, y) => {
    path(c, [[x, y - 12], [x - 4, y]], '#8a6a45', 2)
    rect(c, x - 4, y - 24, 8, 14, '#7a3fb0')
    shape(c, [[x - 5, y - 24], [x, y - 31], [x + 5, y - 24]], '#ffd23f')
    for (const [dx, dy] of [[-7, -30], [7, -28], [0, -37]] as const) disc(c, x + dx, y + dy, 2, '#ff9a2e')
  },
  puck: (c, x, y) => {
    rect(c, x - 15, y - 9, 30, 9, '#232b33')
    path(c, [[x - 12, y - 7], [x + 12, y - 7]], '#8fa1ad', 2)
  },
  coin: (c, x, y) => {
    disc(c, x, y - 6, 6, '#ffd23f', true)
    disc(c, x, y - 6, 2.5, '#d8a33a')
  },
  lamp: (c, x, y) => {
    disc(c, x, y - 4, 6, '#fff2a8', true)
    shape(c, [[x - 7, y - 26], [x + 7, y - 26], [x + 17, y - 8], [x - 17, y - 8]], '#3d7a4e')
  },
  mattress: (c, x, y) => {
    rect(c, x - 25, y - 10, 50, 10, '#5c8fc2')
    for (let dx = -15; dx < 20; dx += 10) disc(c, x + dx, y - 5, 1.5, '#f7fafb')
  },
  table: (c, x, y) => {
    rect(c, x - 55, y - 40, 110, 7, '#8a6a45')
    rect(c, x - 49, y - 33, 6, 33, '#8a6a45')
    rect(c, x + 43, y - 33, 6, 33, '#8a6a45')
  },
  tree: (c, x, y) => {
    rect(c, x - 4, y - 28, 8, 28, '#8a6a45')
    for (const [dx, dy, r] of [[-9, -34, 11], [9, -35, 11], [0, -46, 14]] as const) disc(c, x + dx, y + dy, r, '#4f8a4a')
  },
  fallen: (c, x, y) => {
    rect(c, x - 26, y - 11, 42, 9, '#8a6a45')
    for (const [dx, r] of [[18, 10], [28, 8], [14, 7]] as const) disc(c, x + dx, y - r, r, '#4f8a4a')
    path(c, [[x - 10, y - 11], [x - 15, y - 20]], '#8a6a45', 4)
  },
  falling: (c, x, y) => {
    path(c, [[x + 18, y], [x - 8, y - 32]], '#8a6a45', 8)
    for (const [dx, dy, r] of [[-10, -36, 11], [-22, -32, 8], [-4, -46, 8]] as const) disc(c, x + dx, y + dy, r, '#4f8a4a')
  },
  light: (c, x, y) => {
    rect(c, x - 2, y - 34, 4, 34, '#3d4a55', false)
    rect(c, x - 7, y - 56, 14, 26, '#232b33')
    disc(c, x, y - 50, 3.5, '#6e2a22')
    disc(c, x, y - 43, 3.5, '#6e5a1c')
    disc(c, x, y - 36, 4, '#3fe06a')
  },
  house: (c, x, y) => house(c, x, y),
  village: (c, x, y) => {
    house(c, x - 22, y)
    house(c, x + 22, y)
  },
  building: (c, x, y) => building(c, x, y, 4, '#c9b8a0'),
  restaurant: (c, x, y) => {
    building(c, x, y, 2, '#e8c98a')
    for (let i = 0; i < 6; i++) rect(c, x - 21 + i * 7, y - 46, 7, 9, i % 2 ? '#f7fafb' : RED, false)
    disc(c, x, y - 51, 6, '#f7fafb', true)
    path(c, [[x - 2, y - 54], [x - 2, y - 48]], INK, 1.5)
    path(c, [[x + 2, y - 54], [x + 2, y - 48]], INK, 1.5)
  },
  station: (c, x, y) => {
    rect(c, x - 27, y - 6, 54, 6, '#8fa1ad')
    for (const dx of [-21, 19]) rect(c, x + dx, y - 34, 3, 28, '#3d4a55', false)
    shape(c, [[x - 27, y - 34], [x - 18, y - 44], [x + 18, y - 44], [x + 27, y - 34]], '#3d7a4e')
    rect(c, x - 10, y - 28, 20, 9, '#f7fafb')
  },
  // תחנת דלק: גג על שני עמודים ומשאבה
  pump: (c, x, y) => {
    for (const dx of [-29, 25]) rect(c, x + dx, y - 44, 4, 44, '#3d4a55', false)
    rect(c, x - 35, y - 52, 70, 10, '#c8341f')
    rect(c, x - 9, y - 28, 17, 28, '#f7fafb')
    rect(c, x - 6, y - 24, 11, 8, '#8fd0f5')
    path(c, [[x + 8, y - 20], [x + 15, y - 16], [x + 14, y - 6], [x + 9, y - 4]], INK, 2)
  },
  bridge: (c, x, y) => {
    for (const dx of [-30, 24]) rect(c, x + dx, y - 36, 7, 36, '#8d959e')
    rect(c, x - 33, y - 41, 66, 7, '#66707a')
    path(c, [[x - 33, y - 48], [x + 33, y - 48]], INK, 2)
    for (let dx = -30; dx <= 30; dx += 12) path(c, [[x + dx, y - 48], [x + dx, y - 41]], INK, 1.5)
  },
  barrier: (c, x, y) => {
    for (const dx of [-12, 9]) rect(c, x + dx, y - 14, 3, 14, INK, false)
    rect(c, x - 15, y - 24, 30, 11, '#f7fafb')
    for (const dx of [-12, 0]) shape(c, [[x + dx, y - 13], [x + dx + 7, y - 24], [x + dx + 13, y - 24], [x + dx + 6, y - 13]], RED)
  },
  sign: (c, x, y) => {
    rect(c, x - 2, y - 24, 4, 24, '#66707a', false)
    rect(c, x - 17, y - 40, 34, 18, '#2f8a5b')
    path(c, [[x - 10, y - 31], [x + 9, y - 31], [x + 3, y - 36]], '#f7fafb', 2.5)
    path(c, [[x + 9, y - 31], [x + 3, y - 26]], '#f7fafb', 2.5)
  },
  bend: (c, x, y) => {
    rect(c, x - 2, y - 22, 4, 22, '#66707a', false)
    shape(c, [[x, y - 42], [x + 14, y - 28], [x, y - 14], [x - 14, y - 28]], '#ffd23f')
    path(c, [[x - 4, y - 22], [x - 4, y - 30], [x + 5, y - 33], [x + 1, y - 37]], INK, 2.5)
  },
  junction: (c, x, y) => {
    rect(c, x - 22, y - 3, 44, 9, '#66707a', false)
    for (let dx = -18; dx < 20; dx += 9) rect(c, x + dx, y, 4, 3, '#f7fafb', false)
  },
  cone: (c, x, y) => {
    shape(c, [[x, y - 20], [x + 6, y - 3], [x - 6, y - 3]], '#ff7a1a')
    path(c, [[x - 3, y - 10], [x + 3, y - 10]], '#f7fafb', 2.5)
    rect(c, x - 8, y - 3, 16, 3, '#ff7a1a', false)
  },
  finish: (c, x, y) => {
    path(c, [[x - 9, y], [x - 9, y - 46]], INK, 2.5)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) rect(c, x - 8 + i * 5, y - 46 + j * 5, 5, 5, (i + j) % 2 ? '#f7fafb' : INK, false)
  },
  cliff: (c, x, y) => {
    rect(c, x - 35, y - 100, 70, 100, '#8b6a45')
    rect(c, x - 35, y - 100, 70, 6, '#6fa35a', false)
  },
  dock: (c, x, y) => {
    for (const dx of [-24, 0, 24]) rect(c, x + dx - 3, y - 12, 6, 12, '#6f4d2c')
    rect(c, x - 30, y - 18, 60, 7, '#b98b46')
  },
  feather: (c, x, y) => {
    shape(c, [[x, y - 30], [x + 7, y - 20], [x + 5, y - 10], [x, y - 6], [x - 5, y - 12], [x - 6, y - 22]], '#f4f6f8')
    path(c, [[x, y - 28], [x, y]], INK, 1.5)
  },
  helicopter: (c, x, y) => {
    shape(c, [[x + 30, y - 16], [x + 20, y - 26], [x, y - 26], [x - 8, y - 18], [x - 40, y - 22], [x - 40, y - 16], [x - 6, y - 10], [x + 22, y - 9]], RED)
    rect(c, x + 12, y - 23, 10, 8, '#cfe8f7')
    path(c, [[x + 10, y - 26], [x + 10, y - 33]], INK, 2)
    path(c, [[x - 22, y - 33], [x + 42, y - 33]], INK, 2.5)
    path(c, [[x - 40, y - 28], [x - 40, y - 12]], INK, 2)
    path(c, [[x, y - 9], [x, y - 2]], INK, 2)
    path(c, [[x + 18, y - 9], [x + 18, y - 2]], INK, 2)
    path(c, [[x - 8, y - 2], [x + 28, y - 2]], INK, 2.5)
  },
  well: (c, x, y) => {
    rect(c, x - 18, y - 16, 36, 16, '#8d959e')
    path(c, [[x - 18, y - 8], [x + 18, y - 8]], '#66707a', 1.5)
    for (const dx of [-16, 13]) rect(c, x + dx, y - 36, 3, 20, '#8a6a45', false)
    shape(c, [[x - 22, y - 34], [x, y - 46], [x + 22, y - 34]], '#b4533a')
  },
}

/** מצייר את name כך שתחתיתו ב־bottom ומרכזו ב־x. scale מקטין או מגדיל, ו־angle מטה סביב נקודת העמידה */
export function drawThing(c: CanvasRenderingContext2D, name: ThingName, x: number, bottom: number, skins: Skins, scale = 1, angle = 0) {
  c.save()
  c.translate(x, bottom)
  if (angle) c.rotate(angle)
  if (scale !== 1) c.scale(scale, scale)
  DRAW[name](c, 0, 0, skins)
  c.restore()
}

/** האם לתלמיד יש סקין שמחליף את הציור הזה */
export const hasRocketSkin = (skins: Skins) => Boolean(skinImage(skins, 'rocket', 'plain'))
