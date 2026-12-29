import { formatNumber as f } from '../../questions/engine'
import { groundNow, GROUNDS } from '../ground'
import { arrow, BLUE, drawLandscape, INK, label, RED, ruler } from '../scene'
import type { World } from '../scene'
import { explosion, wreck } from './crash'
import { thud } from './results'
import { backdrop, body, layout, track } from '../circle'
import { strength } from './impact'
import { drawElevator, drawStart, FLOORS, groundMarks } from '../scenes'
import { drawThing, SIZE, type ThingName } from '../things'
import { drawBrakeLight, HAS_BRAKE_LIGHT, isSlowing, type Skins } from '../vehicles'
import { pushed, type Air, type Line, type Push, type Round, type Spring, type Triangle, type Vectors } from './shots'

/*
 * הציור של כל סוג סרטון. mine הוא מה שקורה לפי התשובה, ו־real מה שקורה באמת (null כשזה אותו דבר).
 * שניהם על אותו קנה מידה. bare: בלי מספרים שהתלמיד עוד לא מצא.
 */

export interface View {
  w: number
  h: number
  t: number
  skins: Skins
}
type C = CanvasRenderingContext2D
export interface Look<K> {
  mine: K
  real: K | null
  world: World
  bare: boolean
}

const MINE = '#c4321a'
const FADED = 0.45
const inside = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/** הטווח שמצויר: כל מה שקורה באמת, ומה שלפי התשובה כל עוד הוא לא רחוק מדי */
export function range(real: number[], mine: number[]): [number, number] {
  let [low, high] = [Math.min(...real), Math.max(...real)]
  if (high - low < 1e-9) [low, high] = [Math.min(low, ...mine), Math.max(high, ...mine)]
  if (high - low < 1e-9) high = low + 1
  const size = high - low
  return [Math.max(low - 0.8 * size, Math.min(low, ...mine)), Math.min(high + 1.2 * size, Math.max(high, ...mine))]
}

const samples = (T: number, at: (t: number) => number, count = 60) => Array.from({ length: count + 1 }, (_, i) => finite(at((T * i) / count)))

function dashed(c: C, points: (readonly [number, number])[], color: string, width = 2) {
  c.save()
  c.strokeStyle = color
  c.lineWidth = width
  c.setLineDash([6, 5])
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.stroke()
  c.restore()
}

/** שעון בלי מספרים: סיבוב שלם הוא כל הזמן. המספר נכתב רק כשמותר לדעת אותו */
function clock(c: C, w: number, t: number, T: number, text: string | null) {
  const [x, y, r] = [w - 28, 28, 16]
  c.fillStyle = '#fff'
  c.strokeStyle = INK
  c.lineWidth = 2
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  const turn = -Math.PI / 2 + Math.PI * 2 * inside(t / Math.max(1e-9, T), 0, 1)
  c.fillStyle = '#ffd34d'
  c.beginPath()
  c.moveTo(x, y)
  c.arc(x, y, r - 3, -Math.PI / 2, turn)
  c.fill()
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + (r - 4) * Math.cos(turn), y + (r - 4) * Math.sin(turn))
  c.stroke()
  if (text) label(c, text, x - r - 6, y + 5, INK, 'right')
}

const tag = (c: C, text: string, x: number, y: number, w: number, color = INK) => label(c, text, inside(x, 44, w - 44), y, color)

/** דגל עם המספר של התלמיד */
function pennant(c: C, x: number, ground: number, w: number, text: string, color = MINE, high = 58) {
  const at = inside(x, 8, w - 8)
  c.strokeStyle = INK
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(at, ground + 4)
  c.lineTo(at, ground - high)
  c.stroke()
  c.fillStyle = color
  const side = at > w / 2 ? -1 : 1
  c.beginPath()
  c.moveTo(at, ground - high)
  c.lineTo(at + 24 * side, ground - high + 8)
  c.lineTo(at, ground - high + 16)
  c.fill()
  tag(c, text + (x > w - 8 ? ' →' : ''), at, ground - high - 8, w, color)
}

export function drawLine(c: C, { w, h, t, skins }: View, { mine, real, world, bare }: Look<Line>) {
  const who = mine.who ?? world.who ?? 'car'
  const truth = real ?? mine
  const bodies = [mine, ...(real ? [real] : [])]
  const flags = [mine.flag, mine.since].filter((x) => x !== undefined)
  const places = (line: Line) => samples(line.T, line.x)
  const fixed = [0, ...places(truth), ...(truth.show === undefined ? [] : [truth.show]), ...(truth.goal === undefined ? [] : [truth.goal]), ...(truth.flag === undefined ? [] : [truth.flag]), ...(truth.others ?? []).flatMap((o) => samples(truth.T, o.x))]
  const [low, top] = range(fixed, [...places(mine), ...flags, ...(mine.others ?? []).flatMap((o) => samples(mine.T, o.x))])
  // מקום פנוי לפני מה שמחכה בקצה, כדי שלא ייראה שהגענו אליו
  const high = top + (world.clear ?? 0) * (top - low)
  const length = SIZE[who][0]
  const angle = ((mine.angle ?? 0) * Math.PI) / 180
  // זה מול זה על אותה מסילה: המקום הוא החזית, כדי שבמפגש הם ייגעו ולא יעלו זה על זה
  const nose = mine.others?.some((o) => o.same && o.back) ? length / 2 : 0
  const left = length / 2 + nose + 14
  const wide = w - left - length / 2 - nose - 18
  // במדרון תלול הגובה מגביל את האורך
  const long = angle ? Math.min(wide / Math.cos(angle), (h - 170) / Math.abs(Math.sin(angle))) : wide
  const scale = long / (high - low)
  const ground = h - 50
  if (mine.space) {
    c.fillStyle = '#10233d'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff'
    for (let i = 0; i < 70; i++) c.fillRect((i * 97) % w, (i * 53) % h, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5)
  } else drawLandscape(c, w, h, ground)
  const decor = mine.decor === null ? undefined : (mine.decor ?? world.decor)
  const flat = (meter: number) => left + (inside(meter, low - 9 * (high - low), high + 9 * (high - low)) - low) * scale
  const unit = mine.unit ?? 'm'
  c.save()
  let px = flat
  let floor = ground
  if (angle) {
    const across = long * Math.cos(angle)
    const rise = long * Math.sin(Math.abs(angle))
    const x0 = (w - across) / 2
    const start = angle > 0 ? ground - 8 : ground - 8 - rise
    const under = groundNow()
    c.fillStyle = under === 'snow' ? '#dbe7f0' : under ? GROUNDS[under][0] : '#b98d48'
    c.beginPath()
    const slope = Math.tan(angle)
    c.moveTo(-4, start + (x0 + 4) * slope)
    c.lineTo(w + 4, start - (w + 4 - x0) * slope)
    c.lineTo(angle > 0 ? w + 4 : -4, h)
    c.lineTo(angle > 0 ? -4 : w + 4, h)
    c.fill()
    c.translate(x0, start)
    c.rotate(-angle)
    px = (meter) => flat(meter) - left
    floor = 0
  } else {
    const lanes = [...new Set((truth.others ?? []).filter((o) => !o.same))]
    lanes.forEach((_, i) => {
      c.fillStyle = '#8b8f96'
      c.fillRect(0, ground - 92 * (i + 1), w, 7)
    })
    decor?.(c, { w, h, t, skins, ground, x: flat })
    if (!bare && !mine.decor && high - low > 0) ruler(c, { x0: flat(0), pxPerMeter: scale, meters: high, y: ground + 6, unit })
  }
  const goal = truth.goal
  if (goal !== undefined) {
    dashed(c, [[px(goal), floor], [px(goal), floor - 74]], INK)
    if (!angle) tag(c, 'היעד', px(goal), floor - 80, w)
  }
  /** כמה עבר מאז ההתנגשות, בין 0 ל־1. שלילי: עוד לא קרתה */
  const since = mine.crash !== undefined && t >= mine.crash ? inside((t - mine.crash) / Math.max(1e-9, mine.T - mine.crash), 0, 1) : -1
  const power = strength(mine.impact ?? 0)
  let lane = 0
  for (const other of mine.others ?? []) {
    const road = other.same ? floor : floor - 92 * ++lane
    const at = px(other.x(Math.min(t, mine.T))) + nose
    c.save()
    if (since >= 0 && other.same) wreck(c, at, road, 1, since, power)
    if (other.back) {
      c.translate(at, 0)
      c.scale(-1, 1)
      drawThing(c, other.who, 0, road, skins)
    } else drawThing(c, other.who, at, road, skins)
    c.restore()
    if (other.name && since < 0) tag(c, other.name, at, road - SIZE[other.who][1] - 10, w)
  }
  const body = (line: Line, faded: boolean) => {
    const at = px(line.x(Math.min(t, line.T))) - nose
    c.save()
    if (faded) c.globalAlpha = FADED
    if (since >= 0 && !faded) wreck(c, at, floor, -1, since, power)
    const turned = line.back || line.x(Math.min(t, line.T)) < line.x(Math.min(Math.max(0, t - line.T / 100), line.T)) - 1e-6 * (high - low)
    if (turned) {
      c.translate(at, 0)
      c.scale(-1, 1)
      drawThing(c, who, 0, floor, skins)
    } else if (mine.space) drawThing(c, who, at - 23, floor - 40, skins, 1, Math.PI / 2)
    else drawThing(c, who, at, floor, skins)
    if (!faded && !line.back && !mine.space && since < 0 && HAS_BRAKE_LIGHT.includes(who) && isSlowing(line.x, t, line.T)) drawBrakeLight(c, at - length / 2, floor)
    c.restore()
    return at
  }
  // אחרי התנגשות אין מה להשוות: הצל של התנועה האמיתית רק היה מבלבל
  if (real && mine.crash === undefined) {
    const at = body(real, true)
    const apart = Math.abs(at - (px(mine.x(Math.min(t, mine.T))) - nose)) > 6
    if (apart) tag(c, 'באמת', at, floor - SIZE[who][1] - 6, w)
  }
  const at = body(mine, false)
  const height = SIZE[who][1]
  // כשיש עוד רכבת, כתוב גם איזו היא זו
  if (mine.name && mine.others?.length && since < 0) tag(c, mine.name, at, floor - height - 24, w)
  // חץ המהירות, באורך יחסי למהירות הגדולה ביותר
  const pace = (line: Line, time: number) => (line.x(time + line.T / 400) - line.x(time - line.T / 400)) / (line.T / 200)
  const fastest = Math.max(...bodies.filter((b) => b.T > 0).flatMap((b) => [0.02, 0.25, 0.5, 0.75, 0.98].map((k) => Math.abs(finite(pace(b, k * b.T))))), 1e-9)
  if (mine.T > 0 && t < mine.T && since < 0) {
    const v = finite(pace(mine, Math.max(mine.T / 400, t)))
    const size = (46 * v) / fastest
    if (Math.abs(size) > 4 && at < w - 10) arrow(c, at - size / 2, floor - height - 12, at + size / 2, floor - height - 12, BLUE)
  }
  // תשובה של כמה מטרים על ציר בקילומטרים מעוגלת ל־0.01 ק״מ, ולכן כותבים אותה במטרים. בינתיים למנהלי האתר
  const written = (x: number) =>
    unit === 'km' && x !== 0 && Math.abs(x) < 0.1 && globalThis.document?.documentElement.hasAttribute('data-preview') ? `${f(x * 1000)} m` : `${f(x)} ${unit}`
  if (mine.flag !== undefined) {
    if (mine.since !== undefined) {
      const [a, b] = [px(mine.since), px(mine.flag)]
      dashed(c, [[a, floor - 66], [b, floor - 66]], MINE, 3)
      dashed(c, [[a, floor], [a, floor - 72]], MINE)
      pennant(c, b, floor, angle ? long : w, written(Math.abs(mine.flag - mine.since)), MINE, 66)
    } else pennant(c, px(mine.flag), floor, angle ? Math.max(long, px(mine.flag) + 30) : w, written(mine.flag), MINE, height + 34)
  }
  if (at > w + 4 && !angle) label(c, 'שלכם: מחוץ לתמונה →', w - 8, ground - height - 28, MINE, 'right')
  if (at < -4 && !angle) label(c, '← שלכם: מחוץ לתמונה', 8, ground - height - 28, MINE, 'left')
  if (since >= 0) explosion(c, px(mine.x(mine.crash!)), floor, w, h, since, power)
  c.restore()
}

export function drawAir(c: C, { w, h, t, skins }: View, { mine, real, world }: Look<Air>) {
  const truth = real ?? mine
  const look = mine.look ?? world.who ?? 'ball'
  const from = mine.from ?? world.from ?? 0
  const start = mine.start ?? world.start ?? (from ? 'cliff' : 'hand')
  const xs = (shot: Air) => samples(shot.T, (time) => shot.at(time)[0])
  const ys = (shot: Air) => samples(shot.T, (time) => shot.at(time)[1])
  const list = <K,>(...values: (K | undefined)[]) => values.filter((v): v is K => v !== undefined)
  const across = [...xs(truth), ...list(truth.goal, truth.flag), ...(truth.others ?? []).flatMap((o) => samples(truth.T, (time) => o.at(time)[0]))]
  const flat = Math.max(...across) - Math.min(...across) < 1e-9 && Math.abs(Math.max(...xs(mine), 0)) < 1e-9 && mine.flag === undefined
  const [low, far] = flat ? [0, 1] : range([0, ...across], [...xs(mine), ...list(mine.flag)])
  const [deep, high] = range([0, from, ...ys(truth), ...list(truth.goalHeight, truth.height), ...(truth.others ?? []).flatMap((o) => samples(truth.T, (time) => o.at(time)[1]))], [...ys(mine), ...list(mine.height)])
  const ground = h - 46
  const roof = 64
  drawLandscape(c, w, h, ground)
  const edge = start === 'hand' || start === 'none' ? (flat ? w / 2 - 20 : 44) : start === 'plane' || start === 'drone' ? 46 : 84
  const base = deep < 0 ? ground - ((ground - roof) * -deep) / (high - deep) : ground
  const px = (x: number) => (flat ? edge + (start === 'hand' || start === 'none' ? 0 : 22) : edge + ((x - low) / (far - low)) * (w - edge - 40))
  const py = (y: number) => base - ((ground - roof) * Math.max(y, -9 * high)) / (high - deep)
  const zero = px(0)
  if (deep < 0) {
    c.fillStyle = 'rgba(74, 155, 212, 0.45)'
    c.fillRect(0, base, w, h - base)
  }
  if (start === 'cliff' || start === 'roof' || start === 'tower' || start === 'scaffold' || start === 'well') {
    drawStart(c, start === 'cliff' ? undefined : start, flat ? edge : zero, py(from), base)
    if (start !== 'well') drawThing(c, 'person', (flat ? edge : zero) - 18, py(from), skins)
  } else if (start === 'table') {
    c.fillStyle = '#8a6a45'
    c.fillRect(px(low), py(from), zero - px(low) || 30, 7)
    c.fillRect(zero - 12, py(from), 8, base - py(from))
  } else if (start === 'hand' && !from) drawThing(c, 'person', zero - 24, base, skins)
  else if (start === 'balloon') {
    c.fillStyle = '#e8a23a'
    c.strokeStyle = INK
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(zero - 42, py(from) - 44, 20, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#8a6a45'
    c.fillRect(zero - 50, py(from) - 14, 16, 12)
  }
  world.sky?.(c, { w, h, t, skins, ground: base, edge: zero, land: px(truth.at(truth.T)[0]), y: py })
  mine.draw?.(c, px, py)
  if (truth.goal !== undefined) {
    dashed(c, [[px(truth.goal), base], [px(truth.goal), base - 54]], INK)
    tag(c, 'היעד', px(truth.goal), base - 60, w)
  }
  if (truth.goalHeight !== undefined) {
    dashed(c, [[0, py(truth.goalHeight)], [w, py(truth.goalHeight)]], INK)
    label(c, 'הגובה הנתון', 8, py(truth.goalHeight) - 6, INK, 'left')
  }
  for (const other of mine.others ?? []) {
    const [x, y] = other.at(Math.min(t, mine.T))
    drawThing(c, other.look, px(x) + (flat ? 30 : 0), py(y), skins)
    if (other.name) tag(c, other.name, px(x) + (flat ? 30 : 0), py(y) - SIZE[other.look][1] - 8, w)
  }
  const body = (shot: Air, faded: boolean, shift: number) => {
    const until = Math.min(t, shot.T)
    c.save()
    if (faded) c.globalAlpha = FADED
    c.fillStyle = faded ? INK : BLUE
    for (let i = 0; shot.T > 0 && (i * shot.T) / 10 <= until + 1e-9; i++) {
      const [x, y] = shot.at((i * shot.T) / 10)
      c.beginPath()
      c.arc(px(x) + shift, py(y), 3, 0, Math.PI * 2)
      c.fill()
    }
    const [x, y] = shot.at(until)
    const [cx, cy] = [px(x) + shift, py(y)]
    drawThing(c, look, inside(cx, -60, w + 60), Math.max(-60, cy), skins)
    c.restore()
    return [cx, cy] as const
  }
  const tall = SIZE[look][1]
  if (real) {
    const mark = body(real, true, flat ? 34 : 0)
    const own = mine.at(Math.min(t, mine.T))
    if (Math.hypot(mark[0] - px(own[0]), mark[1] - py(own[1])) > 8) label(c, 'באמת', inside(mark[0] + 14, 4, w - 44), mark[1] - tall - 4, INK, 'left')
  }
  const [, cy] = body(mine, false, 0)
  // נחיתה במקום הלא נכון: אבק לפי מהירות הפגיעה, וקו שמראה כמה פספסו
  const [endX, endY] = mine.at(mine.T)
  const [trueX, trueY] = truth.at(truth.T)
  const aim = truth.goal ?? trueX
  if (real && t >= mine.T && endY <= Math.min(0, trueY) + 1e-6 && Math.abs(px(endX) - px(aim)) > 8) {
    const [a, b] = [mine.at(mine.T), mine.at(mine.T * 0.99)]
    const speed = Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1e-9, mine.T * 0.01)
    const after = (t - mine.T) / Math.max(1e-9, 0.25 * Math.max(mine.T, truth.T))
    thud(c, px(endX), py(endY), after, inside(speed / 30, 0, 1))
    dashed(c, [[px(endX), py(endY) + 12], [px(aim), py(endY) + 12]], MINE, 3)
  }
  if (cy < 0) label(c, 'שלכם: מעל התמונה ↑', w / 2, 24, MINE)
  if (mine.flag !== undefined) pennant(c, px(mine.flag), base, w, mine.flagText ?? `${f(mine.flag)} m`, MINE, 64)
  if (mine.height !== undefined) {
    const y = inside(py(mine.height), 16, h - 8)
    dashed(c, [[0, y], [w, y]], MINE, 3)
    label(c, mine.heightText ?? `${f(mine.height)} m`, w - 8, y - 7, MINE, 'right')
  }
}

const COLORS = { right: RED, left: '#7a4a00', up: BLUE, down: '#6b2fa0' }

export function drawPush(c: C, { w, h, t, skins }: View, { mine, real, world }: Look<Push>) {
  const look: ThingName = mine.look ?? world.who ?? 'crate'
  const [own, true_] = [pushed(mine), pushed(real ?? mine)]
  const tilt = ((mine.angle ?? 0) * Math.PI) / 180
  const ground = mine.hanging ? h : h - 70
  drawLandscape(c, w, h, ground)
  const [cx, cy] = [w / 2, tilt ? h * 0.55 : mine.hanging ? h * 0.5 : ground]
  const moving = Math.max(0, t - 1)
  const largest = Math.max(...[own, true_].flatMap((a) => [Math.abs(a.along), Math.abs(a.up)]), 0.4)
  // בשלוש שניות הגדולה מבין התאוצות עוברת כשליש מהציור. שאר התאוצות ביחס אליה
  const reach = Math.min(w * 0.32, h * 0.3)
  const offset = (a: number) => ((reach * a) / largest) * (moving / 3) ** 2
  const moved = (mine.v ?? 0) !== 0 ? 60 * Math.sign(mine.v!) * t : 0
  if (mine.inside?.up !== undefined) drawElevator(c, cx, ground, 7 * Math.sign(mine.inside.up) * moving * moving)
  else if (!mine.hanging && !tilt) {
    c.save()
    c.translate(0, ground)
    if (mine.floor) {
      c.fillStyle = FLOORS[mine.floor]
      c.fillRect(0, 0, w, h - ground)
    } else groundMarks(c, 0, w, moved)
    c.restore()
  }
  if (mine.inside?.along !== undefined) {
    // המשטח של מה שמאיץ. הוא נשאר במקום, והרקע רץ אחורה
    c.fillStyle = '#8fa1ad'
    c.fillRect(cx - w * 0.36, ground, w * 0.72, 12)
  }
  if (tilt) {
    const under = groundNow()
    const slope = Math.tan(tilt)
    c.fillStyle = under === 'snow' ? '#dbe7f0' : under ? GROUNDS[under][0] : '#b98d48'
    c.beginPath()
    c.moveTo(-4, cy - (cx + 4) * slope)
    c.lineTo(w + 4, cy + (w + 4 - cx) * slope)
    c.lineTo(w + 4, h + 4)
    c.lineTo(-4, h + 4)
    c.fill()
  }
  const [, tall] = SIZE[look]
  const place = (a: { along: number; up: number }) => {
    const [x, y] = [offset(a.along), offset(a.up)]
    return [cx + x * Math.cos(tilt) + y * Math.sin(tilt), cy + x * Math.sin(tilt) - y * Math.cos(tilt)] as const
  }
  let [x, y] = place(own)
  // היה צריך לנוח וזז: בדרך יש קיר, או רצפה מתחת למה שתלוי, והפגיעה לפי התאוצה
  const rest = real && !tilt && !mine.inside && Math.abs(true_.along) + Math.abs(true_.up) < 1e-9
  const falls = rest && mine.hanging && own.up < 0
  const slides = rest && !mine.hanging && !mine.floor && Math.abs(own.along) > 0
  const rises = rest && mine.hanging && own.up > 0
  const room = reach * 0.55
  let hit = -1
  if (slides || falls || rises) {
    const gone = Math.abs(offset(slides ? own.along : own.up))
    if (slides) {
      const side = Math.sign(own.along)
      const face = cx + side * (room + SIZE[look][0] / 2)
      c.fillStyle = '#8d6e63'
      c.fillRect(side > 0 ? face : face - 16, ground - tall - 34, 16, tall + 34)
      x = cx + side * Math.min(gone, room)
    } else {
      y = cy + Math.sign(falls ? 1 : -1) * Math.min(gone, room)
      x = inside(x, cx - 46, cx + 46)
    }
    if (gone >= room) hit = 3 * Math.sqrt(room / Math.abs(offset(slides ? own.along : own.up) / (moving / 3) ** 2)) + 1
  }
  if (falls || rises) {
    c.fillStyle = '#8d6e63'
    c.fillRect(cx - 80, falls ? cy + room : cy - room - tall - 10, 160, 10)
  }
  if (real) {
    const [rx, ry] = place(true_)
    c.save()
    c.globalAlpha = FADED
    drawThing(c, look, rx, ry, skins, 1, tilt)
    c.restore()
    if (Math.hypot(rx - x, ry - y) > 10) tag(c, 'באמת', rx, ry - tall - 8, w)
  }
  if (mine.hanging && !(falls && hit >= 0)) {
    c.strokeStyle = INK
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, y - tall)
    c.stroke()
  }
  drawThing(c, look, x, y, skins, 1, tilt)
  const half = SIZE[look][0] / 2
  const [mx, my] = [x + (tall / 2) * Math.sin(tilt), y - (tall / 2) * Math.cos(tilt)]
  const strongest = Math.max(...mine.forces.map((force) => force.N), 1e-9)
  const seen = Math.min(1, t * 1.4)
  const same: Record<string, number> = {}
  for (const force of mine.forces) {
    if (!(Math.abs(force.N) > 1e-9)) continue
    const flip = force.N < 0 ? -1 : 1
    const [ux, uy] = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[force.to] as [number, number]
    const tip = ((force.tip ?? 0) * Math.PI) / 180
    const turn = (force.to === 'down' || force.flat ? 0 : tilt) + (force.to === 'left' ? tip : -tip)
    const dx = flip * (ux * Math.cos(turn) - uy * Math.sin(turn))
    const dy = flip * (ux * Math.sin(turn) + uy * Math.cos(turn))
    // האורך יחסי לגודל הכוח, עם מינימום כדי שגם כוח קטן ייראה
    const size = Math.max(12, 74 * (Math.abs(force.N) / strongest)) * seen
    const nth = (same[force.to] = (same[force.to] ?? 0) + 1) - 1
    const away = ux ? half + 2 : force.to === 'up' ? tall / 2 + 2 : 0
    const [sx, sy] = ux ? [0, (nth * 26 + 0) * (nth % 2 ? -1 : 1)] : [nth * 26, 0]
    const [fx, fy] = [mx + sx + dx * away, my + sy + dy * away]
    const color = force.mine ? MINE : COLORS[force.to] === MINE ? '#1f7a4d' : COLORS[force.to]
    arrow(c, fx, fy, fx + dx * size, fy + dy * size, color)
    const text = force.text
    if (ux && !turn) label(c, text, inside(fx + dx * size, 40, w - 40), fy - 14 - (force.tip ? 10 : 0), color)
    else label(c, text, inside(fx + dx * size + (dx < -0.2 ? -8 : 10), 6, w - 6), fy + dy * size + (dy > 0 ? 6 : -4), color, dx < -0.2 ? 'right' : 'left')
  }
  if (mine.text) label(c, mine.text, mx, my + 5)
  if (hit >= 0 && t >= hit) {
    const power = inside(Math.abs(slides ? own.along : own.up) / 10, 0.1, 1)
    explosion(c, slides ? x + (Math.sign(own.along) * SIZE[look][0]) / 2 : x, slides ? ground : falls ? cy + room : cy - room, w, h, Math.min(1, t - hit), power)
  }
}

/** המקום והכיוון ברגע t, ביחידות של רדיוס המעגל האמיתי, סביב מרכזו */
function onPath(shot: Round, t: number): { x: number; y: number; angle: number } {
  const from = shot.from ?? -Math.PI / 2
  const k = Math.max(0, finite((shot.r ?? shot.R) / shot.R))
  const straight = shot.r === Infinity || shot.off === 0
  const held = straight ? 0 : Math.min(t, shot.off ?? t)
  const ring = straight ? 1 : Math.max(k, 0.05)
  const angle = from + shot.s(held) / (ring * shot.R)
  // מעגל ברדיוס אחר, שמשיק למעגל האמיתי בנקודת ההתחלה
  const x = (1 - ring) * Math.cos(from) + ring * Math.cos(angle)
  const y = (1 - ring) * Math.sin(from) + ring * Math.sin(angle)
  const beyond = (shot.s(t) - shot.s(held)) / shot.R
  return { x: x - beyond * Math.sin(angle), y: y + beyond * Math.cos(angle), angle }
}

export function drawRound(c: C, { w, h, t, skins }: View, { mine, real, world }: Look<Round>) {
  const vertical = mine.vertical ?? false
  backdrop(c, w, h, vertical)
  const at = layout(w, h, vertical)
  const truth = real ?? mine
  track(c, at, truth.link)
  const who = mine.who ?? world.who ?? 'ball'
  const place = (x: number, y: number) => [at.x + at.radius * inside(x, -8, 8), at.y - at.radius * inside(y, -8, 8)] as const
  if (mine.mark !== undefined) {
    const a = (mine.from ?? -Math.PI / 2) + mine.mark / mine.R
    c.strokeStyle = MINE
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(...place(0.82 * Math.cos(a), 0.82 * Math.sin(a)))
    c.lineTo(...place(1.18 * Math.cos(a), 1.18 * Math.sin(a)))
    c.stroke()
  }
  const show = (shot: Round, ghost: boolean) => {
    const until = Math.min(t, shot.T)
    dashed(c, Array.from({ length: 61 }, (_, i) => onPath(shot, (until * i) / 60)).map((p) => place(p.x, p.y)), ghost ? INK : MINE, ghost ? 1.5 : 2.5)
    const p = onPath(shot, until)
    const [x, y] = place(p.x, p.y)
    c.save()
    if (ghost) c.globalAlpha = FADED
    if (shot.link && shot.link !== 'road' && shot.r !== Infinity && until < (shot.off ?? Infinity)) {
      const k = (shot.r ?? shot.R) / shot.R
      const from = shot.from ?? -Math.PI / 2
      c.strokeStyle = INK
      c.lineWidth = 1.8
      c.beginPath()
      c.moveTo(...place((1 - k) * Math.cos(from), (1 - k) * Math.sin(from)))
      c.lineTo(x, y)
      c.stroke()
    }
    body(c, who, inside(x, 10, w - 10), inside(y, 10, h - 10), p.angle, skins)
    c.restore()
    if (ghost) tag(c, 'באמת', x, y - 18, w)
  }
  if (real) show(real, true)
  show(mine, false)
}

export function drawTriangle(c: C, { w, h, t, skins }: View, { mine }: Look<Triangle>) {
  const ground = h - 54
  drawLandscape(c, w, h, ground)
  const turn = (mine.angle * Math.PI) / 180
  const [long, across, up] = [mine.long, mine.across, mine.up].map((v) => Math.max(0, v)) as [number, number, number]
  const top = Math.max(up, long * Math.sin(turn))
  const scale = Math.min((w - 110) / Math.max(across, long * Math.cos(turn), 1e-9), (ground - 70) / Math.max(top, 1e-9))
  // הקיר עומד במקום קבוע, ומתחילים במרחק across ממנו
  const wall = w - 60
  const foot = wall - across * scale
  const k = Math.min(1, t / 1.5)
  if (mine.what === 'sight') drawThing(c, 'tree', wall, ground, skins, (up * scale) / 60)
  else {
    c.fillStyle = mine.what === 'ramp' ? '#c9b79a' : '#c9d3da'
    const height = mine.what === 'ramp' ? up * scale : ground - 40
    c.fillRect(wall, ground - height, 44, height)
  }
  if (mine.what === 'sight') drawThing(c, 'person', foot - 12, ground, skins)
  c.save()
  c.lineCap = 'round'
  c.strokeStyle = mine.mine === 'long' ? MINE : '#8a5a2b'
  c.lineWidth = mine.what === 'ladder' ? 7 : 5
  if (mine.what === 'sight') c.setLineDash([8, 6])
  c.beginPath()
  c.moveTo(foot, ground)
  c.lineTo(foot + long * scale * Math.cos(turn) * k, ground - long * scale * Math.sin(turn) * k)
  c.stroke()
  c.restore()
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(foot, ground, 30, -turn, 0)
  c.stroke()
  label(c, `${f(mine.angle)}°`, foot + 48, ground - 8)
  if (t < 1) return
  const color = (side: Triangle['mine']) => (mine.mine === side ? MINE : BLUE)
  dashed(c, [[foot, ground + 10], [wall, ground + 10]], color('across'), 3)
  dashed(c, [[wall + 8, ground], [wall + 8, ground - up * scale]], color('up'), 3)
  dashed(c, [[wall - 26, ground - up * scale], [wall + 40, ground - up * scale]], color('up'), 3)
  if (mine.mine === 'across') label(c, `${f(across)} m`, (foot + wall) / 2, ground + 34, MINE)
  if (mine.mine === 'up') label(c, `${f(up)} m`, wall - 30, ground - up * scale - 6, MINE, 'right')
  if (mine.mine === 'long') label(c, `${f(long)} m`, foot + (long * scale * Math.cos(turn)) / 2 - 12, ground - (long * scale * Math.sin(turn)) / 2 - 12, MINE, 'right')
}

export function drawVectors(c: C, { w, h, t }: View, { mine }: Look<Vectors>) {
  c.fillStyle = '#fff'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#dbe7f0'
  c.lineWidth = 1
  c.beginPath()
  for (let x = 0; x < w; x += 24) c.moveTo(x, 0), c.lineTo(x, h)
  for (let y = 0; y < h; y += 24) c.moveTo(0, y), c.lineTo(w, y)
  c.stroke()
  const corners: [number, number][] = [[0, 0]]
  for (const part of mine.parts) corners.push([corners.at(-1)![0] + part.x, corners.at(-1)![1] + part.y])
  const all = [...corners, [mine.sum.x, mine.sum.y] as [number, number]]
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))]
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
  const scale = Math.min((w - 130) / Math.max(1e-9, x1 - x0), (h - 150) / Math.max(1e-9, y1 - y0))
  const px = (x: number) => (w - (x1 - x0) * scale) / 2 + (x - x0) * scale
  const py = (y: number) => (h + (y1 - y0) * scale) / 2 - (y - y0) * scale
  const each = 2 / mine.parts.length
  mine.parts.forEach((part, i) => {
    const k = inside((t - i * each) / each, 0, 1)
    if (!k) return
    const [x, y] = corners[i]!
    const color = part.mine ? MINE : BLUE
    arrow(c, px(x), py(y), px(x + part.x * k), py(y + part.y * k), color)
    const steep = Math.abs(part.y) > Math.abs(part.x)
    if (k === 1) label(c, part.text, px(x + part.x / 2) + (steep ? 10 : 0), py(y + part.y / 2) + (steep ? 0 : 24), color, steep ? 'left' : 'center')
  })
  const k = inside(t - 2.2, 0, 1)
  if (!k) return
  const color = mine.sum.mine ? MINE : INK
  arrow(c, px(0), py(0), px(mine.sum.x * k), py(mine.sum.y * k), color)
  if (k === 1) label(c, mine.sum.text, px(mine.sum.x / 2) - 12, py(mine.sum.y / 2) - 12, color, 'right')
  const [ex, ey] = corners.at(-1)!
  const gap = Math.hypot(ex - mine.sum.x, ey - mine.sum.y) * scale
  if (k === 1 && gap > 3) dashed(c, [[px(ex), py(ey)], [px(mine.sum.x), py(mine.sum.y)]], MINE, 3)
}

export function drawSpring(c: C, { w, h, t, skins }: View, { mine }: Look<Spring>) {
  c.fillStyle = '#fbfaf5'
  c.fillRect(0, 0, w, h)
  const size = mine.hand ? w - 110 : h - 150
  const longest = Math.max(mine.given, Math.min(mine.stretch, mine.given * 2.6))
  const natural = size * 0.35
  const scale = (size * 0.65) / longest
  const settle = 1 - Math.exp(-2.5 * t) * Math.cos(7 * t)
  // גם לפני שנרגע הקפיץ לא מתקצר מתחת לאורך הרפוי
  const end = natural + Math.max(-natural * 0.7, Math.min(mine.stretch, longest * 1.2) * scale) * settle
  const mark = natural + mine.given * scale
  c.save()
  if (mine.hand) {
    c.translate(24, h / 2)
    c.rotate(-Math.PI / 2)
  } else c.translate(w / 2, 24)
  // נמתח הרבה מעבר לנדרש: נקרע, והמשקולת נופלת
  const over = mine.stretch / Math.max(1e-9, mine.given) - 1
  const torn = over >= 0.35 && t > 1.2
  const drop = torn ? Math.min(h - 46 - 24 - end, 900 * (t - 1.2) ** 2) : 0
  c.fillStyle = '#8fa1ad'
  c.fillRect(-46, -14, 92, 14)
  c.strokeStyle = INK
  c.lineWidth = 2.5
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(0, 0)
  for (let i = 0; i < (torn ? 5 : 11); i++) c.lineTo(i % 2 ? -13 : 13, 6 + ((end - 12) * (i + 0.5)) / 11)
  if (!torn) c.lineTo(0, end)
  c.stroke()
  dashed(c, [[-54, natural], [54, natural]], INK)
  dashed(c, [[-70, mark], [70, mark]], BLUE, 3)
  c.restore()
  if (mine.hand) {
    // הקפיץ נקרע, ומי שמשך עף אחורה
    const back = Math.min(w - 40 - (24 + end + 12), drop / 3)
    drawThing(c, 'person', 24 + end + 12 + Math.max(0, back), h / 2 + 26, skins)
    label(c, 'רפוי', 24 + natural, h / 2 - 62)
    label(c, 'ההתארכות הנתונה', inside(24 + mark, 70, w - 70), h / 2 + 90, BLUE)
    label(c, mine.load, inside(24 + end, 40, w - 40), h / 2 - 40, MINE)
    if (torn) explosion(c, 24 + end * 0.45, h / 2 + 20, w, h, Math.min(1, (t - 1.2) / 1.4), inside(over * 0.2, 0.05, 0.24))
  } else {
    drawThing(c, 'weight', w / 2, 24 + end + 22 + drop, skins, 1.3)
    label(c, 'רפוי', w / 2 - 60, 24 + natural + 5, INK, 'right')
    // משמאל ומתחת לקו, כדי לא לעלות על מה שכתוב ליד המשקולת
    label(c, 'צריך להגיע לכאן', w / 2 - 30, 24 + mark + 16, BLUE, 'right')
    label(c, mine.load, w / 2 + 22, 24 + end + 18 + drop, INK, 'left')
    const landed = 1.2 + Math.sqrt(Math.max(0, h - 46 - 24 - end) / 900)
    if (torn && t >= landed) explosion(c, w / 2, h - 24, w, h, Math.min(1, (t - landed) / 1.4), inside(over * 0.2, 0.05, 0.24))
  }
}

export { clock }
