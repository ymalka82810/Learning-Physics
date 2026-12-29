import { G } from '../physics/dynamics'
import { formatNumber as f } from '../questions/engine'
import { GROUNDS, groundNow } from './ground'
import { arrow, BLUE, drawLandscape, INK, label, RED, ruler, type Scene, type Tried } from './scene'
import { drawThing, hasRocketSkin, SIZE, type ThingName } from './things'
import { BUS_LENGTH, CAR_LENGTH, drawBus, drawCar, drawDrone, drawPerson, drawSkin, drawSled, drawTrain, drawTruck, TRAIN_LENGTH, TRUCK_LENGTH, type Skins, drawBrakeLight, HAS_BRAKE_LIGHT, isSlowing } from './vehicles'

const verdict = (short: boolean) => (short ? 'שלכם: קצר מדי' : 'שלכם: רחוק מדי')

/** דגל על הקרקע, במקום שאליו מגיעים לפי התשובה */
function flag(c: CanvasRenderingContext2D, x: number, ground: number, text: string) {
  c.strokeStyle = INK
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(x, ground + 6)
  c.lineTo(x, ground - 30)
  c.stroke()
  c.fillStyle = RED
  c.beginPath()
  c.moveTo(x, ground - 30)
  c.lineTo(x - 18, ground - 24)
  c.lineTo(x, ground - 18)
  c.fill()
  label(c, text, Math.max(56, Math.min(x, c.canvas?.clientWidth ? c.canvas.clientWidth - 56 : x)), ground - 36, RED)
}

/** מה שמצויר ברקע: לכל ציור המקומות שלו, בפיקסלים */
export interface Around {
  w: number
  h: number
  t: number
  skins: Skins
  ground: number
}

/** תנועה לאורך קו ישר. כמה מהתנועה רואים לפני שעונים נקבע ב־reveal. */
export function moveScene(input: {
  who: 'car' | 'truck' | 'bus' | 'person' | 'sled' | 'train' | 'bike' | 'motorcycle' | 'scooter' | 'crate' | 'box' | 'puck'
  /** נוף וחפצים שהשאלה מזכירה. x הופך מטרים למקום בציור */
  decor?: (c: CanvasRenderingContext2D, at: Around & { x: (meter: number) => number }) => void
  /** כמה מטרים מצוירים משמאל לאפס */
  west?: number
  /** הכוחות שפועלים ברגע t, כשהשאלה כותבת אותם */
  forces?: (t: number) => Force[]
  label: string
  duration: number
  meters: number
  position: (t: number) => number
  /** בלי speed לא מוצגת מהירות, למשל כשהיא התשובה */
  speed?: (t: number) => number
  reveal?: number
  /** false: בלי סרגל מרחק, כשהמקום הוא התשובה */
  marks?: false
  /** הנוף בקצה נמצא לפנינו, והגוף עוצר לפניו: כמה מקום להשאיר, כחלק מהדרך */
  clear?: number
  /** היחידות בסרגל, בתווית המהירות ובשעון, כשאינן מטרים ושניות */
  units?: { distance: string; speed: string; time: string }
  /** רכב שני (מאותו סוג, אלא אם כתוב who), שיוצא מאותה נקודה ונוסע בנתיב שמאחור. המהירות שלו לא כתובה, כי היא בדרך כלל התשובה */
  other?: { position: (t: number) => number; names: [mine: string, theirs: string]; who?: 'car' | 'truck' }
}): Scene {
  const { who, duration, clear = 0, position, speed, units, reveal = 0.4, other, decor, west = 0, forces } = input
  const meters = input.meters * (1 + clear)
  const length = { car: CAR_LENGTH, truck: TRUCK_LENGTH, bus: BUS_LENGTH, person: 16, sled: 34, train: TRAIN_LENGTH, bike: 40, motorcycle: 46, scooter: 34, crate: 40, box: 40, puck: 30 }[who]
  const room = forces ? 96 : 40
  const fastest = speed ? Math.max(speed(0), speed(duration / 2), speed(duration)) : 0
  const start = position(0)
  const covered = position(duration) - start
  /** המקום על הציור של מי שנמצא meter מטרים מתחילת הסרגל */
  const layout = (w: number, h: number) => {
    const margin = length + 8
    const scale = (w - margin - room) / (meters + west)
    return { margin, ground: h - 46, x: (meter: number) => Math.min(w - 6, margin + (meter + west) * scale) }
  }
  const distance = (value: number, from: number): Tried => ({
    unit: 'm',
    value,
    say: (given) => `לפי התשובה שלכם: ${given} מטר`,
    draw(c, { w, h }, given) {
      const { ground, x } = layout(w, h)
      flag(c, x(from + given), ground, verdict(given < value))
    },
    mark(c, { w, h }, meters) {
      const { ground, x } = layout(w, h)
      flag(c, x(from + meters), ground, `${f(meters)} m`)
    },
  })
  const ghost = (c: CanvasRenderingContext2D, w: number, h: number, meter: number, text: string) => {
    const { ground, x } = layout(w, h)
    c.strokeStyle = RED
    c.lineWidth = 2
    c.setLineDash([5, 4])
    c.strokeRect(x(meter) - (who === 'person' ? 8 : length), ground - 34, who === 'person' ? 16 : length, 34)
    c.setLineDash([])
    label(c, text, Math.max(70, Math.min(w - 70, x(meter) - length / 2)), ground - 40, RED)
  }
  const tries: Tried[] = [
    distance(covered, start),
    ...(start !== 0 ? [distance(position(duration), 0)] : []),
    {
      unit: 's',
      value: duration,
      say: (given) => `לפי התשובה שלכם: ${given} שניות`,
      draw(c, { w, h, t }, given) {
        // מקום הגוף בזמן שהתלמיד אמר. אחרי סוף האירוע הוא ממשיך באותו קצב ממוצע
        if (t > 0) ghost(c, w, h, given <= duration ? position(given) : start + (covered * given) / duration, 'כאן לפי הזמן שלכם')
      },
    },
    {
      unit: 'mps',
      value: covered / duration,
      say: (given) => `לפי התשובה שלכם: ${given} מטר לשנייה`,
      draw: (c, { w, h, t }, given) => ghost(c, w, h, start + given * t, 'לפי המהירות שלכם'),
    },
    ...(speed
      ? [
          {
            unit: 'mps2' as const,
            value: (speed(duration) - speed(0)) / duration,
            say: (given: string) => `לפי התשובה שלכם: ${given} מטר לשנייה בריבוע`,
            draw: (c: CanvasRenderingContext2D, { w, h, t }: { w: number; h: number; t: number }, given: number) =>
              ghost(c, w, h, start + speed(0) * t + (given * t * t) / 2, 'לפי התאוצה שלכם'),
          },
          {
            unit: 'mps' as const,
            value: speed(duration),
            say: (given: string) => `לפי התשובה שלכם: מהירות סופית של ${given} מטר לשנייה`,
            draw: (c: CanvasRenderingContext2D, { w, h, t }: { w: number; h: number; t: number }, given: number) =>
              ghost(c, w, h, start + speed(0) * t + ((given - speed(0)) * t * t) / (2 * duration), 'לפי המהירות שלכם'),
          },
        ]
      : []),
  ]
  return {
    tries,
    world: { who, decor, ...(clear && { clear }) },
    duration,
    revealUntil: duration * reveal,
    label: input.label,
    timeUnit: units?.time,
    draw(c, { w, h, t, skins }) {
      const ground = h - 46
      const margin = length + 8
      const scale = (w - margin - room) / (meters + west)
      const zero = margin + west * scale
      const x = zero + position(t) * scale
      drawLandscape(c, w, h, ground)
      decor?.(c, { w, h, t, skins, ground, x: (meter) => zero + meter * scale })
      if (other) {
        const lane = ground - 106
        const theirs = zero + other.position(t) * scale
        c.fillStyle = '#8b8f96'
        c.fillRect(0, lane, w, 8)
        const second = other.who ?? who
        if (second === 'car') drawCar(c, { x: theirs, ground: lane, skins })
        if (second === 'truck') drawTruck(c, { x: theirs, ground: lane, skins })
        // כל שם כתוב ליד הרכב שלו: מעל או מתחת אין מקום
        const beside = (name: string, at: number, road: number) => {
          const ahead = at < w - 140
          label(c, name, ahead ? at + 8 : at - length - 8, road - 10, INK, ahead ? 'left' : 'right')
        }
        beside(other.names[1], theirs, lane)
        beside(other.names[0], x, ground)
      }
      if (who === 'car') drawCar(c, { x, ground, skins })
      if (who === 'truck') drawTruck(c, { x, ground, skins })
      if (who === 'bus') drawBus(c, { x, ground, skins })
      if (who === 'sled') drawSled(c, { x, ground, skins })
      if (who === 'train') drawTrain(c, { x, rail: ground, facing: 'right', variant: 'red', skins })
      if (who === 'bike' || who === 'motorcycle' || who === 'scooter' || who === 'crate' || who === 'box' || who === 'puck') drawThing(c, who, x - length / 2, ground, skins)
      if (HAS_BRAKE_LIGHT.includes(who) && isSlowing(position, t, duration)) drawBrakeLight(c, x - length, ground)
      if (who === 'person') drawPerson(c, { x, ground, stride: position(t) === position(t + 0.01) ? 0 : (t / duration) * 60 })
      if (forces) {
        const acting = forces(t)
        const largest = Math.max(1e-9, ...[0, 0.5, 1].flatMap((part) => forces(duration * part)).map((force) => force.size))
        for (const force of acting) {
          const side = force.to === 'left' ? -1 : 1
          // החץ יוצא מצד הגוף. כשאין מקום עד קצה הציור הוא מתקצר
          const from = x - length / 2 + side * (length / 2 + 1)
          const size = Math.max(14, Math.min((18 + 34 * (force.size / largest)), side < 0 ? from - 4 : w - from - 4))
          const tail = side < 0 ? Math.max(from, size + 4) : Math.min(from, w - size - 4)
          const color = force.color ?? RED
          arrow(c, tail, ground - 20, tail + side * size, ground - 20, color)
          label(c, force.text, tail + side * (size / 2 + 8), ground - 40, color)
        }
      }
      if (speed) {
        const now = Math.max(0, speed(t))
        const from = Math.min(x - length / 2, w - 90)
        arrow(c, from, ground - 58, from + (54 * now) / fastest, ground - 58, BLUE)
        label(c, `${f(now, 1)} ${units?.speed ?? 'm/s'}`, from + 20, ground - 70, BLUE)
      }
      if (input.marks !== false) ruler(c, { x0: zero, pxPerMeter: scale, meters, y: ground + 6, unit: units?.distance })
    },
  }
}

/** גרף שנמתח עם הזמן. כל נקודה היא [זמן, ערך]. area צובע את השטח שמתחתיו. */
export function graphScene(input: {
  label: string
  points: [number, number][]
  value: string
  area?: boolean
  /** מי שהגרף מתאר. נוסע על כביש מעל הגרף, לפי הנתונים שבו */
  rider?: ThingName
  /** מה שעוד כתוב בשאלה, על אותו כביש: from ו־to הם ההתחלה והסוף שלו */
  decor?: (c: CanvasRenderingContext2D, at: Around & { from: number; to: number }) => void
}): Scene {
  const { points, value, area, rider, decor } = input
  // המקום לפי הזמן: בגרף מקום זה הערך עצמו, ובגרף מהירות זה השטח שמתחתיו
  const speeds = value.startsWith('v')
  const placeAt = (time: number) => {
    let total = 0
    for (const [i, [t1, v1]] of points.entries()) {
      if (i === 0) continue
      const [t0, v0] = points[i - 1]!
      const until = Math.min(time, t1)
      const v = v0 + ((v1 - v0) * (until - t0)) / (t1 - t0)
      if (speeds) total += ((v0 + v) / 2) * (until - t0)
      else total = v
      if (time <= t1) break
    }
    return total
  }
  const places = Array.from({ length: 41 }, (_, i) => placeAt((i / 40) * points.at(-1)![0]))
  const [low, high] = [Math.min(0, ...places), Math.max(...places)]
  const duration = points.at(-1)![0]
  const top = Math.max(...points.map((p) => p[1]))
  return {
    world: { who: rider },
    duration,
    // כל הנתונים כתובים בשאלה, ולכן מותר לראות את כל הגרף
    revealUntil: duration,
    graph: true,
    label: input.label,
    draw(c, { w, h, t, skins, whole }) {
      const x0 = 44
      const y0 = h - 30
      const strip = rider ? 50 : 0
      // עד איפה מצויר הגרף. whole: כולו, כי כל הנתונים שלו נחוצים לשאלה
      const upto = whole ? duration : t
      const px = (time: number) => x0 + (time / duration) * (w - x0 - 34)
      const py = (v: number) => y0 - (v / top) * (h - 78 - strip)
      c.fillStyle = '#fff'
      c.fillRect(0, 0, w, h)
      if (rider) {
        const ground = strip - 6
        const width = SIZE[rider][0] * 0.8
        const [from, to] = [width + 8, w - 50]
        c.fillStyle = '#eaf7fb'
        c.fillRect(0, 0, w, ground)
        c.fillStyle = '#d9b36c'
        c.fillRect(0, ground, w, 6)
        decor?.(c, { w, h, t, skins, ground, from, to })
        const x = from + ((placeAt(t) - low) / Math.max(1e-9, high - low)) * (to - from)
        drawThing(c, rider, x - width / 2, ground, skins, 0.8)
      }
      c.strokeStyle = INK
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x0, 22 + strip)
      c.lineTo(x0, y0)
      c.lineTo(w - 12, y0)
      c.stroke()
      label(c, value, x0 + 6, 21 + strip, INK, 'left')
      label(c, 't [s]', w - 8, y0 - 8, INK, 'right')

      const seen: [number, number][] = []
      for (const [i, point] of points.entries()) {
        if (point[0] <= upto) seen.push(point)
        else {
          const [t0, v0] = points[i - 1]!
          seen.push([upto, v0 + ((point[1] - v0) * (upto - t0)) / (point[0] - t0)])
          break
        }
      }
      // הנקודה של הרגע הנוכחי על הגרף השלם
      const now = whole ? Math.min(t, duration) : upto
      const next = Math.max(1, points.findIndex((p) => p[0] >= now))
      const [[ta, va], [tb, vb]] = [points[next - 1]!, points[next]!]
      const here = tb === ta ? vb : va + ((vb - va) * (now - ta)) / (tb - ta)
      if (area) {
        c.fillStyle = '#cfe3fb'
        c.beginPath()
        c.moveTo(px(0), y0)
        for (const [time, v] of seen) if (time < now) c.lineTo(px(time), py(v))
        c.lineTo(px(now), py(here))
        c.lineTo(px(now), y0)
        c.fill()
      }
      const marked = new Set<number>()
      for (const [time, v] of points.filter((p) => p[0] <= upto)) {
        c.strokeStyle = '#9fb4c2'
        c.lineWidth = 1
        c.setLineDash([4, 4])
        c.beginPath()
        c.moveTo(x0, py(v))
        c.lineTo(px(time), py(v))
        c.lineTo(px(time), y0)
        c.stroke()
        c.setLineDash([])
        label(c, f(time), px(time), y0 + 19)
        if (!marked.has(v) && v > 0) label(c, f(v), x0 - 6, py(v) + 5, INK, 'right')
        marked.add(v)
      }
      c.strokeStyle = BLUE
      c.lineWidth = 3.5
      c.lineJoin = 'round'
      c.beginPath()
      for (const [i, [time, v]] of seen.entries()) i ? c.lineTo(px(time), py(v)) : c.moveTo(px(time), py(v))
      c.stroke()
      if (whole && now < duration) {
        c.fillStyle = BLUE
        c.beginPath()
        c.arc(px(now), py(here), 6, 0, Math.PI * 2)
        c.fill()
      }
    },
  }
}

export interface Force {
  to: 'right' | 'left' | 'up' | 'down'
  size: number
  text: string
  color?: string
  /** הזזה הצידה בפיקסלים, כששני כוחות פועלים באותו כיוון */
  shift?: number
  /** כוח אופקי, גם כשהגוף על מדרון */
  flat?: boolean
  /** זווית מעל כיוון החץ, במעלות: כוח אלכסוני ימינה או שמאלה */
  tip?: number
  /** מגלה את התשובה, ולכן מופיע רק אחרי שעונים */
  late?: boolean
}

/**
 * איך הגופים זזים אחרי שהחצים הופיעו. המצלמה נעה איתם, ולכן מה שזז על המסך הוא הרקע.
 * along: לאורך הרצפה או המדרון, חיובי ימינה. up: במעלית. apart: שני גופים מתרחקים זה מזה, לפי המסות.
 */
export type Motion =
  | { kind: 'along' | 'up'; a?: number; v?: number }
  | { kind: 'apart'; masses: [number, number] }

const MOVE_TIME = 2.5

/** כמה פיקסלים הרקע זז אחרי s שניות. תאוצות קיצוניות נחתכות, כדי שגם הן ייראו */
function travelled({ a = 0, v = 0 }: { a?: number; v?: number }, s: number) {
  const pace = Math.sign(a) * Math.min(6, Math.max(1, Math.abs(a)))
  return v * s + 8 * pace * s * s
}

/** סימנים ושיחים על הרצפה, שזזים אחורה כשהגוף מתקדם. מצויר במערכת שבה הרצפה היא y=0 */
export function groundMarks(c: CanvasRenderingContext2D, from: number, to: number, moved: number) {
  const near = (step: number) => {
    const list = []
    for (let k = Math.ceil((from + moved) / step); k * step - moved <= to; k++) list.push(k * step - moved)
    return list
  }
  const under = groundNow()
  if (under === 'ice' || under === 'snow') {
    // על קרח ושלג אין כביש ושיחים: סימנים בהירים, כדי שעדיין יראו את התנועה
    c.fillStyle = under === 'ice' ? '#fff' : '#b7cbd9'
    for (const x of near(34)) c.fillRect(x, under === 'ice' ? 9 : 6, under === 'ice' ? 14 : 5, under === 'ice' ? 2 : 3)
    return
  }
  if (under === 'moon' || under === 'planet') return
  if (under === 'plank') {
    // חריצים בין הקרשים, בלי שיחים
    c.fillStyle = '#8a5a2b'
    for (const x of near(34)) c.fillRect(x, 2, 2, 14)
    c.fillRect(from, 16, to - from, 3)
    return
  }
  c.fillStyle = under === 'mud' ? '#3f2a14' : '#8a6a45'
  for (const x of near(34)) c.fillRect(x, 5, 16, 3)
  c.fillStyle = '#4f8a4a'
  for (const x of near(136)) {
    c.beginPath()
    c.arc(x - 7, 0, 7, Math.PI, 0)
    c.arc(x + 3, 0, 10, Math.PI, 0)
    c.arc(x + 13, 0, 6, Math.PI, 0)
    c.fill()
  }
}

/** גוף בציור הכוחות. בלי look הוא ארגז */
export interface Body {
  text: string
  forces: Force[]
  /** בלי angle או על מדרון, כל דבר שהשאלה קוראת לו בשם */
  look?: ThingName
}

const halfWidth = (look?: ThingName) => (look === 'person' || look === 'worker' ? 12 : look ? SIZE[look][0] / 2 : 24)
export const FLOORS = { ice: '#dff1f8', water: '#4a9bd4' }

/** גוף אחד, שניים או שלושה והכוחות שפועלים עליהם. angle מטה את הרצפה, במעלות. */
export function forcesScene(input: {
  label: string
  bodies: Body[]
  angle?: number
  rope?: boolean
  /** רצפה אחרת, במקום אדמה */
  floor?: keyof typeof FLOORS
  /** שני גופים שנוגעים זה בזה */
  touching?: boolean
  move?: Motion
  /** מי שמפעיל את הכוח: דוחף משמאל או מושך בחבל מימין */
  helper?: 'push' | 'pull'
  /** גוף שלא עומד על רצפה, למשל מנורה תלויה */
  hanging?: boolean
  /** false: מה שלא עומד על רצפה גם לא תלוי בחוט, למשל ספר שלחוץ אל קיר */
  string?: boolean
  /** מה שמצויר מאחורי הגופים: cx ו־cy הם מרכז הגופים */
  decor?: (c: CanvasRenderingContext2D, at: Around & { cx: number; cy: number }) => void
  /** מה שמצויר לפניהם */
  front?: (c: CanvasRenderingContext2D, at: Around & { cx: number; cy: number }) => void
}): Scene {
  const { bodies, angle = 0, rope, touching, move, helper, hanging, string = true, floor, decor, front } = input
  const all = bodies.flatMap((b) => b.forces)
  const largest = Math.max(...all.map((force) => force.size))
  const hidden = all.some((force) => force.late)
  /** מתי מופיעים הכוחות שמגלים את התשובה */
  const lateFrom = 1 + (move ? MOVE_TIME : 0)
  // תאוצה: הרקע זז לפי התנועה האמיתית, ולכן מסגרת מקווקוות מתקדמת או נשארת מאחור לפי ההפרש מהתשובה
  const real = move && move.kind !== 'apart' ? Math.abs(move.a ?? 0) : 0
  const tries: Tried[] = real
    ? [
        {
          unit: 'mps2',
          value: real,
          say: (given) => `לפי התשובה שלכם: ${given} מטר לשנייה בריבוע. המסגרת האדומה זזה לפיה, והגוף לפי התנועה האמיתית`,
          draw(c, { w, h, t }, given) {
            const ground = hanging ? h : h - 52
            const moving = Math.min(MOVE_TIME, Math.max(0, t - 1))
            const up = move!.kind === 'up'
            const ahead = 8 * (given - real) * moving * moving * Math.sign((move as { a: number }).a)
            const offset = Math.max(-(up ? 60 : w / 2 - 40), Math.min(up ? 60 : w / 2 - 40, ahead))
            const tilt = up ? -Math.PI / 2 : (angle * Math.PI) / 180
            const cx = bodies.length > 2 ? w / 2 - 36 : w / 2
            const cy = hanging ? h * 0.55 : angle ? h * 0.52 : ground - 19
            c.strokeStyle = RED
            c.lineWidth = 2.5
            c.setLineDash([5, 4])
            c.strokeRect(cx + offset * Math.cos(tilt) - 26, cy + offset * Math.sin(tilt) - 21, 52, 42)
            c.setLineDash([])
          },
        },
      ]
    : []
  return {
    tries,
    world: { who: bodies[0]!.look ?? 'crate' },
    duration: lateFrom + (hidden ? 1 : 0),
    revealUntil: lateFrom,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      const ground = hanging ? h : h - 52
      drawLandscape(c, w, h, ground)
      const tilt = (angle * Math.PI) / 180
      const moving = Math.min(MOVE_TIME, Math.max(0, t - 1))
      const moved = move && move.kind !== 'apart' ? travelled(move, moving) : 0
      const opened = move?.kind === 'apart' ? 52 * (moving / MOVE_TIME) ** 2 : 0
      const lightness = move?.kind === 'apart' ? move.masses[1] / (move.masses[0] + move.masses[1]) : 0
      const half = (body: Body) => halfWidth(body.look)
      const gap = touching || move?.kind === 'apart' ? half(bodies[0]!) + half(bodies[1]!) + 2 : bodies.length > 2 ? 76 : 104
      const cx = bodies.length > 2 ? w / 2 - 36 : w / 2
      if (move?.kind === 'up') {
        drawElevator(c, cx, ground, moved)
        drawSkin(c, skins, 'elevator', { x: cx, bottom: ground, width: 190, height: ground - 4 })
      }
      else if (!hanging && !angle) {
        c.save()
        c.translate(0, ground)
        if (floor) {
          c.fillStyle = FLOORS[floor]
          c.fillRect(0, 0, w, h - ground)
        } else groundMarks(c, 0, w, moved)
        c.restore()
      }
      const cy = hanging ? h * 0.55 : angle ? h * 0.52 : ground - 19
      const at = (x: number, y: number) =>
        [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)] as const
      if (angle) {
        // המדרון יורד ימינה
        const [lx, ly] = at(-w, 19)
        const [rx, ry] = at(w, 19)
        const under = groundNow()
        c.fillStyle = under === 'snow' ? '#dbe7f0' : under ? GROUNDS[under][0] : '#b98d48'
        c.beginPath()
        c.moveTo(lx, ly)
        c.lineTo(rx, ry)
        c.lineTo(lx, Math.max(ry, h))
        c.fill()
        c.save()
        c.translate(cx, cy)
        c.rotate(tilt)
        c.translate(0, 19)
        groundMarks(c, -w, w, moved)
        c.restore()
      }
      if (hanging && string) {
        c.strokeStyle = INK
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(cx, 0)
        c.lineTo(cx, cy - 19)
        c.stroke()
      }
      decor?.(c, { w, h, t, skins, ground, cx, cy })
      if (helper) {
        const x = cx + (helper === 'push' ? -40 : 112)
        drawPerson(c, { x, ground, stride: moved / 9 })
        c.strokeStyle = INK
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(x, ground - 28)
        c.lineTo(helper === 'push' ? cx - 24 : cx + 24, helper === 'push' ? ground - 28 : cy)
        c.stroke()
      }
      bodies.forEach((body, i) => {
        // כשהם נהדפים, הקל מתרחק יותר
        const pushed = opened * (i === 0 ? -lightness : 1 - lightness)
        const offset = (i - (bodies.length - 1) / 2) * gap + (move?.kind === 'apart' ? pushed : 0)
        const [x, y] = at(offset, 0)
        if (rope && i < bodies.length - 1) {
          c.strokeStyle = INK
          c.lineWidth = 3
          c.beginPath()
          c.moveTo(x + 24, y)
          c.lineTo(x + gap - 24, y)
          c.stroke()
        }
        if (body.look) {
          const [bx, by] = hanging ? [x, y + 19] : angle ? at(offset, 19) : [x, ground]
          drawThing(c, body.look, bx, by, skins, 1, tilt)
        } else {
          c.save()
          c.translate(x, y)
          c.rotate(tilt)
          if (!drawSkin(c, skins, 'box', { x: 0, bottom: 19, width: 48 })) {
            c.fillStyle = '#b98d48'
            c.strokeStyle = '#6e4522'
            c.lineWidth = 2
            c.fillRect(-24, -19, 48, 38)
            c.strokeRect(-24, -19, 48, 38)
          }
          c.restore()
        }
        for (const force of body.forces) {
          const grown = Math.min(1, Math.max(0, force.late ? t - lateFrom : t) * 1.4)
          if (grown === 0) continue
          // המשקל תמיד ישר למטה, גם במדרון. שאר הכוחות ביחס למשטח
          const up = ((force.tip ?? 0) * Math.PI) / 180
          const turn = (force.to === 'down' || force.flat ? 0 : tilt) + (force.to === 'left' ? up : -up)
          const [ux, uy] = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[force.to] as [number, number]
          const dx = ux * Math.cos(turn) - uy * Math.sin(turn)
          const dy = ux * Math.sin(turn) + uy * Math.cos(turn)
          const start = ux ? half(body) + 1 : force.to === 'up' ? (body.look === 'person' ? 32 : body.look ? Math.max(12, SIZE[body.look][1] - 18) : 20) : 0
          const size = (22 + 34 * (force.size / largest)) * grown
          const shift = force.shift ?? 0
          const [ex, ey] = [x + shift + dx * (start + size), y + dy * (start + size)]
          const color = force.color ?? RED
          arrow(c, x + shift + dx * start, y + dy * start, ex, ey, color)
          const middle = start + size * 0.6
          // במדרון הכיתוב עומד לצד החץ, כדי לא לשבת עליו
          if (force.tip) label(c, force.text, ex - 4, ey - 8, color, ux > 0 ? 'left' : 'right')
          else if (ux && turn) label(c, force.text, x + dx * middle + 12 * Math.sin(turn), y + dy * middle - 12 * Math.cos(turn), color, 'left')
          else if (ux) label(c, force.text, x + dx * (start + size * 0.6), y + dy * (start + size * 0.6) - 12, color)
          else label(c, force.text, ex + (shift < 0 ? -9 : 9), ey + (uy > 0 ? 2 : 12), color, shift < 0 ? 'right' : 'left')
        }
        // שני אנשים צמודים: כל כיתוב פונה החוצה
        const tall = body.look === 'car' || body.look === 'truck' || body.look === 'person' || body.look === 'boat'
        const outward = tall && move?.kind === 'apart' ? (i === 0 ? -1 : 1) : 0
        label(c, body.text, x - outward * 8, tall ? ground - 60 : y + 5, INK, outward < 0 ? 'right' : outward > 0 ? 'left' : 'center')
      })
      front?.(c, { w, h, t, skins, ground, cx, cy })
    },
  }
}

/** פיר ותא של מעלית. הקומות יורדות כשהתא עולה */
export function drawElevator(c: CanvasRenderingContext2D, cx: number, ground: number, moved: number) {
  c.fillStyle = '#c9d3da'
  c.fillRect(cx - 104, 0, 208, ground)
  c.fillStyle = '#8fa1ad'
  for (let y = (moved % 58) - 58; y < ground; y += 58) c.fillRect(cx - 104, y, 208, 5)
  c.fillStyle = '#f7fafb'
  c.fillRect(cx - 84, 8, 168, ground - 8)
  c.strokeStyle = INK
  c.lineWidth = 3
  c.strokeRect(cx - 84, 8, 168, ground - 8)
}

/** מבט מלמעלה על שני קטעים או שני כוחות בניצב. האלכסון, שהוא התשובה, מופיע רק אחרי שעונים. */
export function planScene(input: {
  label: string
  /** מסלול: הקטעים בזה אחר זה. כוחות: שניהם יוצאים מאותה נקודה */
  kind: 'path' | 'forces'
  east: number
  north: number
  unit: string
  result: number
  /** מסלול: מי שעובר אותו */
  rider?: ThingName
  /** כוחות: מה נגרר ומי מושך */
  towed?: { load: ThingName; by: ThingName }
}): Scene {
  const { kind, east, north, unit, result, rider, towed } = input
  return {
    duration: 3,
    revealUntil: 2,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      c.fillStyle = kind === 'path' ? '#dcefd2' : '#bfe3f5'
      c.fillRect(0, 0, w, h)
      const scale = Math.min((w - 130) / east, (h - 80) / north)
      const x0 = (w - east * scale) / 2
      const y0 = h - 40
      const [x1, y1] = [x0 + east * scale, y0 - north * scale]
      const first = Math.min(1, t)
      const second = Math.min(1, Math.max(0, t - 1))
      if (rider) {
        // צומת: שני כבישים שנפגשים בפינה
        c.fillStyle = '#c9d3da'
        c.fillRect(0, y0 - 7, w, 14)
        c.fillRect(x1 - 7, 0, 14, h)
      }
      if (towed) {
        drawThing(c, towed.by, x1 + 26, y0 + 12, skins, 0.8)
        drawThing(c, towed.by, x0 + 2, y1 + 4, skins, 0.8)
      }
      arrow(c, x0, y0, x0 + (x1 - x0) * first, y0, BLUE)
      const from = kind === 'path' ? x1 : x0
      arrow(c, from, y0, from, y0 - (y0 - y1) * second, BLUE)
      if (first === 1) label(c, `${f(east)} ${unit}`, (x0 + x1) / 2, y0 + 22, BLUE)
      if (second === 1) label(c, `${f(north)} ${unit}`, from + (kind === 'path' ? 8 : -8), (y0 + y1) / 2, BLUE, kind === 'path' ? 'left' : 'right')
      if (t > 2) {
        const grown = Math.min(1, t - 2)
        arrow(c, x0, y0, x0 + (x1 - x0) * grown, y0 - (y0 - y1) * grown, RED)
        // בצד שבו אין כיתוב של אחד הניצבים
        const side = kind === 'path' ? -1 : 1
        if (grown === 1) label(c, `${f(result)} ${unit}`, (x0 + x1) / 2 + side * 10, (y0 + y1) / 2 + side * 10, RED, kind === 'path' ? 'right' : 'left')
      }
      c.fillStyle = INK
      c.beginPath()
      c.arc(x0, y0, 6, 0, Math.PI * 2)
      c.fill()
      if (towed) drawThing(c, towed.load, x0 - 8, y0 + 10, skins, 0.8)
      if (rider) {
        const [rx, ry] = first < 1 ? [x0 + (x1 - x0) * first, y0] : [x1, y0 - (y0 - y1) * second]
        drawThing(c, rider, rx, ry + 2, skins, 0.8)
      }
    },
  }
}

/** חללית בחלל הריק: המנוע פועל ואז נכבה. בלי סרגל, כי המרחק הוא התשובה. */
export function spaceScene(input: { label: string; a: number; thrust: number; coast: number }): Scene {
  const { a, thrust, coast } = input
  const duration = thrust + coast
  const position = (t: number) => (t <= thrust ? (a * t * t) / 2 : (a * thrust * thrust) / 2 + a * thrust * (t - thrust))
  return {
    duration,
    revealUntil: thrust + coast * 0.3,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      c.fillStyle = '#10233d'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff'
      for (let i = 0; i < 40; i++) c.fillRect((i * 97) % w, (i * 53) % h, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5)
      const x = 60 + (position(t) / position(duration)) * (w - 90)
      const y = h / 2
      const on = t < thrust
      if (on) {
        c.fillStyle = '#ff9a2e'
        c.beginPath()
        c.moveTo(x - 44, y - 8)
        c.lineTo(x - 62 - (Math.floor(t * 20) % 2) * 8, y)
        c.lineTo(x - 44, y + 8)
        c.fill()
      }
      // הסקין של הרקטה מצויר שוכב, כשהחרטום ימינה
      if (hasRocketSkin(skins)) drawThing(c, 'rocket', x - 48, y, skins, 1.8, Math.PI / 2)
      else {
        c.fillStyle = '#e9eef1'
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x - 14, y - 14, x - 44, y - 11)
        c.lineTo(x - 44, y + 11)
        c.quadraticCurveTo(x - 14, y + 14, x, y)
        c.fill()
        c.fillStyle = RED
        c.fillRect(x - 46, y - 18, 10, 36)
      }
      // שני חלקים, כי עברית ונוסחה באותה שורה מתערבבות בציור
      if (on) {
        label(c, 'המנוע פועל', w / 2, h - 18, INK, 'left')
        label(c, `a = ${f(a)} m/s²`, w / 2 - 14, h - 18, INK, 'right')
      } else label(c, 'המנוע כבוי', w / 2, h - 18)
    },
  }
}

/** שני ארגזים, אחד על השני. הכוח מושך את התחתון, החיכוך ביניהם גורר את העליון, ושניהם מאיצים יחד. pushTop: דוחפים את העליון, והחיכוך גורר את התחתון */
export function stackScene(input: {
  label: string
  top: string
  bottom: string
  pull: string
  pushTop?: boolean
  /** מה מונח למעלה, ועל מה: בלי אלה זה ארגז על לוח */
  load?: ThingName
  carrier?: 'truck' | 'cart'
  /** הרצפה היא קרח */
  ice?: boolean
}): Scene {
  return {
    duration: 1 + MOVE_TIME,
    revealUntil: 1 + MOVE_TIME,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 46
      drawLandscape(c, w, h, ground)
      c.save()
      c.translate(0, ground)
      if (input.ice) {
        c.fillStyle = FLOORS.ice
        c.fillRect(0, 0, w, h - ground)
      } else groundMarks(c, 0, w, travelled({ a: 2 }, Math.max(0, t - 1)))
      c.restore()
      const x = w / 2 - 20
      const grown = Math.min(1, t * 1.4)
      if (input.carrier === 'truck') {
        // משטח של משאית, עם התא בקצה הימני
        c.fillStyle = '#8fa1ad'
        c.fillRect(x - 64, ground - 34, 128, 16)
        c.fillStyle = '#0a5cbd'
        c.beginPath()
        c.roundRect(x + 66, ground - 62, 34, 46, [6, 14, 4, 0])
        c.fill()
        c.fillStyle = '#eaf7fb'
        c.fillRect(x + 80, ground - 55, 15, 14)
        for (const at of [-44, -18, 82]) drawWheel(c, x + at, ground - 10, 10)
      }
      if (input.carrier === 'cart') {
        c.fillStyle = '#8fa1ad'
        c.fillRect(x - 60, ground - 34, 120, 18)
        for (const at of [-38, 38]) drawWheel(c, x + at, ground - 9, 9)
      }
      for (const [left, top, width, height] of [
        ...(input.carrier ? [] : [[x - 60, ground - 34, 120, 34] as const]),
        [x - 28, ground - 72, 56, 38] as const,
      ]) {
        if (input.load && top < ground - 40) {
          drawThing(c, input.load, x, ground - 34, skins)
          continue
        }
        if (drawSkin(c, skins, 'box', { x: left + width / 2, bottom: top + height, width, height })) continue
        c.fillStyle = '#b98d48'
        c.fillRect(left, top, width, height)
        c.strokeStyle = '#6e4522'
        c.lineWidth = 2
        c.strokeRect(left, top, width, height)
      }
      label(c, input.bottom, x, ground - 12)
      label(c, input.top, x, ground - 48)
      const low = { from: x + 60, y: ground - 17, label: x + 92 }
      const high = { from: x + 28, y: ground - 56, label: x + 74 }
      const [force, friction] = input.pushTop ? [high, low] : [low, high]
      arrow(c, force.from, force.y, force.from + 56 * grown, force.y, RED)
      label(c, input.pull, force.label, force.y - 10, RED)
      arrow(c, friction.from, friction.y, friction.from + 40 * grown, friction.y, BLUE)
      label(c, 'f', friction.label, friction.y - 4, BLUE)
    },
  }
}

function drawWheel(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.fillStyle = INK
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#9aa7b2'
  c.beginPath()
  c.arc(x, y, r * 0.4, 0, Math.PI * 2)
  c.fill()
}

/** ארגז על שולחן, קשור דרך גלגלת לארגז תלוי. שניהם זזים יחד */
export function pulleyScene(input: {
  label: string
  table: string
  hanging: string
  duration: number
  acceleration: number
  reveal?: number
  /** מה תלוי, ומעל מה */
  load?: ThingName
  well?: boolean
  /** הגוף התלוי כבר על הרצפה, והגוף שעל השולחן ממשיך לבד במהירות הזאת. loose: החוט רפוי, cut: החוט נקרע */
  alone?: { speed: number; string: 'loose' | 'cut' }
}): Scene {
  const { duration, acceleration, reveal = 0.4, alone } = input
  /** איזה חלק מהדרך כבר עבר הגוף שעל השולחן */
  const part = (t: number) => {
    const way = (time: number) => (alone?.speed ?? 0) * time + 0.5 * acceleration * time * time
    const done = way(t) / Math.max(1e-9, way(duration))
    return alone ? 0.5 + done / 2 : done
  }
  return {
    duration,
    revealUntil: duration * reveal,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 24
      drawLandscape(c, w, h, ground)
      const edge = w * 0.68
      const top = h * 0.45
      const x = 60 + (edge - 120) * part(t)
      const y = alone ? ground - 36 : top + 8 + (ground - top - 46) * part(t)
      c.fillStyle = '#8a6a45'
      c.fillRect(0, top, edge, 8)
      c.fillRect(edge - 16, top, 10, ground - top)
      if (input.well) drawThing(c, 'well', edge + 18, h - 2, skins, 1.2)
      c.strokeStyle = INK
      c.lineWidth = 2
      c.beginPath()
      if (alone?.string === 'cut') {
        // שני הקצוות של החוט אחרי שנקרע
        c.moveTo(x + 24, top - 18)
        c.quadraticCurveTo(x + 36, top - 18, x + 38, top - 2)
        c.moveTo(edge + 18, y)
        c.quadraticCurveTo(edge + 32, y - 14, edge + 40, ground - 2)
      } else {
        c.moveTo(x + 24, top - 18)
        if (alone) c.quadraticCurveTo((x + edge) / 2 + 15, top + 2, edge + 6, top - 18)
        else c.lineTo(edge + 6, top - 18)
        c.arc(edge + 6, top - 6, 12, -Math.PI / 2, 0)
        c.lineTo(edge + 18, y)
      }
      c.stroke()
      c.beginPath()
      c.arc(edge + 6, top - 6, 12, 0, Math.PI * 2)
      c.stroke()
      for (const [left, up, text] of [
        [x - 24, top - 36, input.table],
        [edge - 6, y, input.hanging],
      ] as const) {
        if (input.load && text === input.hanging) drawThing(c, input.load, left + 24, up + 36, skins, 1.2)
        else if (!drawSkin(c, skins, 'box', { x: left + 24, bottom: up + 36, width: 48, height: 36 })) {
          c.fillStyle = '#d9a35b'
          c.fillRect(left, up, 48, 36)
          c.strokeRect(left, up, 48, 36)
        }
        label(c, text, left + 24, up + 23)
      }
    },
  }
}

/** קו מידה עם חצים בשני הקצוות */
function measure(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2]
  arrow(c, mx, my, x1, y1, INK)
  arrow(c, mx, my, x2, y2, INK)
}

/** הגוף שמופל: נופל ישר לאורך המצוק, עם קו מקווקו אל הגוף שנזרק שמראה את הגבהים של שניהם */
function drawDropped(c: CanvasRenderingContext2D, skins: Skins, at: {
  edge: number
  y: number
  t: number
  duration: number
  thrown: readonly [number, number]
  py: (time: number) => number
  look?: ThingName
}) {
  const { edge, y, t, duration, thrown, py } = at
  const x = edge + 10
  c.fillStyle = '#7a3fb0'
  for (let time = 0; time <= t; time += duration / 8) {
    c.beginPath()
    c.arc(x, py(time), 3, 0, Math.PI * 2)
    c.fill()
  }
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.setLineDash([3, 4])
  c.beginPath()
  c.moveTo(x, y - 7)
  c.lineTo(thrown[0], thrown[1] - 7)
  c.stroke()
  c.setLineDash([])
  if (at.look) drawThing(c, at.look, x, y, skins)
  else if (!drawSkin(c, skins, 'ball', { x, bottom: y, width: 18 })) {
    c.fillStyle = '#9b5fd0'
    c.strokeStyle = '#3f1d5e'
    c.lineWidth = 2
    c.fillRect(x - 8, y - 14, 16, 14)
    c.strokeRect(x - 8, y - 14, 16, 14)
  }
  // אותו אורך כמו החץ האנכי של הגוף שנזרק: אותה מהירות כלפי מטה
  arrow(c, x, y, x, y + (t / duration) * 38, BLUE)
  if (t > 0.4) label(c, 'הופל', x + 14, y - 1, INK, 'left')
}

/** כדור פורח שהסל שלו בגובה y. מצויר שקוף מעט, כדי שהשק יבלוט */
function drawBalloon(c: CanvasRenderingContext2D, x: number, y: number) {
  c.globalAlpha = 0.85
  c.strokeStyle = INK
  c.lineWidth = 1.5
  c.beginPath()
  c.moveTo(x - 28, y - 30)
  c.lineTo(x - 24, y - 12)
  c.moveTo(x - 8, y - 30)
  c.lineTo(x - 12, y - 12)
  c.stroke()
  c.fillStyle = '#e8a23a'
  c.beginPath()
  c.arc(x - 18, y - 42, 18, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  c.fillStyle = '#8a6a45'
  c.fillRect(x - 26, y - 12, 16, 11)
  c.globalAlpha = 1
}

/** מה שעומדים עליו לפני שיוצאים: מצוק, בניין, מגדל, פיגום או באר */
export function drawStart(c: CanvasRenderingContext2D, start: 'roof' | 'tower' | 'scaffold' | 'well' | undefined, edge: number, top: number, ground: number) {
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  if (start === 'roof') {
    box(0, top, edge, ground - top, '#e3cfae')
    box(0, top, edge, 6, '#b4533a')
    for (let y = top + 16; y < ground - 14; y += 24) for (let x = 12; x < edge - 16; x += 24) box(x, y, 11, 13, '#8fd0f5')
  } else if (start === 'tower') {
    box(edge - 54, top, 54, ground - top, '#a9b0b8')
    for (let x = edge - 54; x < edge; x += 18) box(x, top - 7, 10, 7, '#a9b0b8')
    for (let y = top + 18; y < ground - 12; y += 30) box(edge - 32, y, 10, 14, '#3d4a55')
  } else if (start === 'scaffold') {
    c.strokeStyle = '#8a6a45'
    c.lineWidth = 3
    c.beginPath()
    for (const x of [edge - 56, edge - 6]) {
      c.moveTo(x, top)
      c.lineTo(x, ground)
    }
    for (let y = ground; y > top + 4; y -= 26) {
      c.moveTo(edge - 56, y)
      c.lineTo(edge - 6, Math.max(top, y - 26))
    }
    c.stroke()
    box(edge - 62, top, 62, 6, '#b98d48')
  } else if (start === 'well') {
    // באר: קירות אבן משני צידי הדרך של האבן, ומים בתחתית
    box(0, top, edge, ground - top, '#8a6a45')
    box(edge, top, 52, ground - top, '#3d4a55')
    box(edge, ground - 12, 52, 12, '#4a9bd4')
    for (const x of [edge - 8, edge + 52]) for (let y = top - 6; y < ground; y += 10) box(x, y, 8, 8, '#a9b0b8')
  } else {
    box(0, top, edge, ground - top, '#8a6a45')
    box(0, top, edge, 6, '#6fa35c')
  }
}

/** גוף באוויר: נפילה, זריקה ישר למעלה או זריקה אופקית. הסימנים מאחוריו מצוירים כל פרק זמן שווה. */
export function flightScene(input: {
  label: string
  duration: number
  /** גובה המצוק שממנו יוצאים. 0 פירושו זריקה מהקרקע */
  from?: number
  /** המהירות ההתחלתית כלפי מעלה */
  up?: number
  /** המהירות האופקית */
  across?: number
  /** מה כתוב ליד הגובה וליד המרחק. מה ששואלים עליו נכתב כסימן שאלה */
  height?: string
  range?: string
  reveal?: number
  /** כמה מטרים אופקית נכנסים בציור, עם סרגל. בלעדיו הנחיתה תמיד בקצה, ואי אפשר לנחש לפיה */
  span?: number
  /** גוף שני שמופל מאותה נקודה ובאותו רגע, בלי מהירות התחלתית */
  dropped?: boolean
  /** יוצאים מכדור פורח שעולה במהירות ההתחלתית, ולא ממצוק */
  balloon?: boolean
  /** רחפן שטס אופקית ומשחרר, במקום אדם על מצוק */
  drone?: boolean
  /** מה עף: בלי זה מצוירת חבילה, או הסקין של גוף נופל */
  look?: ThingName
  /** ממה יוצאים, כשזה לא מצוק */
  start?: 'roof' | 'tower' | 'scaffold' | 'well'
  /** מה שעוד כתוב בשאלה. land הוא המקום שבו נוחתים */
  decor?: (c: CanvasRenderingContext2D, at: Around & { edge: number; land: number; y: (meters: number) => number }) => void
}): Scene {
  const { duration, from = 0, up = 0, across = 0, height, range, reveal = 0.4, span, dropped, balloon, drone, look, start, decor } = input
  /** כמה מהרוחב תופסת התנועה עד הנחיתה */
  const reach = span ? (across * duration) / span : 1
  const peak = from + (up * up) / (2 * G)
  // כדור פורח ממשיך לעלות, ולכן קנה המידה כולל את הגובה שלו, ומעליו נשאר מקום לבלון
  const highest = balloon ? from + up * duration : peak
  const top = balloon ? 80 : 58
  const layout = (w: number, h: number) => {
    const ground = h - 46
    const edge = from ? 92 : across ? 40 : w / 2
    return {
      ground,
      px: (time: number) => Math.min(w - 6, across ? edge + ((w - edge - 34) * reach * time) / duration : edge + (from ? 24 : 0)),
      height: (meters: number) => Math.max(8, ground - ((ground - top) * meters) / highest),
    }
  }
  /** מסלול מקווקו של מי שנזרק לפי התשובה */
  const path = (c: CanvasRenderingContext2D, point: (time: number) => readonly [number, number], until: number) => {
    c.strokeStyle = RED
    c.lineWidth = 2.5
    c.setLineDash([5, 4])
    c.beginPath()
    for (let i = 0; i <= 30; i++) c.lineTo(...point((until * i) / 30))
    c.stroke()
    c.setLineDash([])
  }
  const tries: Tried[] = [
    {
      unit: 's',
      value: duration,
      say: (given) => `לפי התשובה שלכם: ${given} שניות`,
      draw(c, { w, h }, given) {
        const { px, height } = layout(w, h)
        const time = Math.min(given, duration)
        const y = height(Math.max(0, from + up * time - (G * time * time) / 2))
        c.strokeStyle = RED
        c.lineWidth = 2
        c.setLineDash([5, 4])
        c.strokeRect(px(time) - 9, y - 16, 18, 18)
        c.setLineDash([])
        label(c, given < duration ? 'כאן לפי הזמן שלכם' : 'כבר על הקרקע', Math.max(70, Math.min(w - 70, px(time))), y - 22, RED)
      },
    },
    ...(across
      ? [
          {
            unit: 'm' as const,
            value: across * duration,
            say: (given: string) => `לפי התשובה שלכם: ${given} מטר`,
            draw(c: CanvasRenderingContext2D, { w, h }: { w: number; h: number }, given: number) {
              const { ground, px } = layout(w, h)
              flag(c, px(given / across), ground, verdict(given < across * duration))
            },
            mark(c: CanvasRenderingContext2D, { w, h }: { w: number; h: number }, meters: number) {
              const { ground, px } = layout(w, h)
              flag(c, px(meters / across), ground, `${f(meters)} m`)
            },
          },
          {
            unit: 'mps' as const,
            value: across,
            say: (given: string) => `לפי התשובה שלכם: ${given} מטר לשנייה`,
            draw(c: CanvasRenderingContext2D, { w, h }: { w: number; h: number }, given: number) {
              const { ground, px, height } = layout(w, h)
              const point = (time: number) => [px((time * given) / across), height(from + up * time - (G * time * time) / 2)] as const
              path(c, point, duration)
              flag(c, px((duration * given) / across), ground, verdict(given < across))
            },
          },
        ]
      : []),
    ...[from, peak]
      .filter((value, i, all) => value > 0 && all.indexOf(value) === i)
      .map((value) => ({
        unit: 'm' as const,
        value,
        say: (given: string) => `לפי התשובה שלכם: ${given} מטר`,
        draw(c: CanvasRenderingContext2D, { w, h }: { w: number; h: number }, given: number) {
          const y = layout(w, h).height(given)
          c.strokeStyle = RED
          c.lineWidth = 2
          c.setLineDash([6, 4])
          c.beginPath()
          c.moveTo(0, y)
          c.lineTo(w, y)
          c.stroke()
          c.setLineDash([])
          label(c, 'הגובה שלכם', w - 8, y - 6, RED, 'right')
        },
      })),
    ...(up
      ? [
          {
            unit: 'mps' as const,
            value: up,
            say: (given: string) => `לפי התשובה שלכם: ${given} מטר לשנייה`,
            draw(c: CanvasRenderingContext2D, { w, h }: { w: number; h: number }, given: number) {
              const { px, height } = layout(w, h)
              const x = px(0) + 30
              const peak = height(from + (given * given) / (2 * G))
              path(c, (time) => [x, height(from + given * time - (G * time * time) / 2)], given / G)
              label(c, 'עד לכאן', x + 8, peak + 4, RED, 'left')
            },
          },
        ]
      : []),
  ]
  return {
    tries,
    world: { who: look ?? 'parcel', from, start: balloon ? 'balloon' : drone ? 'drone' : (start ?? (from ? 'cliff' : 'hand')), sky: decor },
    duration,
    revealUntil: duration * reveal,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 46
      drawLandscape(c, w, h, ground)
      const edge = from ? 92 : across ? 40 : w / 2
      const px = (time: number) => (across ? edge + ((w - edge - 34) * reach * time) / duration : edge + (from ? 24 : 0))
      const py = (time: number) => ground - ((ground - top) * (from + up * time - (G * time * time) / 2)) / highest
      if (balloon) drawBalloon(c, edge + 24, py(0) - (ground - top) * ((up * t) / highest))
      // הרחפן ממשיך לטוס באותה מהירות, ולכן הוא תמיד מעל החבילה
      else if (drone) drawDrone(c, { x: px(t), y: py(0) - 16 })
      else if (from) {
        drawStart(c, start, edge, py(0), ground)
        drawPerson(c, { x: edge - 16, ground: py(0), stride: 0 })
        // כלי השיגור עומד על שפת המצוק, ורק כשזורקים אופקית
        if (across) drawSkin(c, skins, 'launcher', { x: edge - 36, bottom: py(0), width: 34 })
      } else drawPerson(c, { x: edge - 22, ground, stride: 0 })
      decor?.(c, { w, h, t, skins, ground, edge, land: px(duration), y: (meters) => ground - ((ground - top) * meters) / highest })
      if (height) {
        const x = from ? 26 : edge + 44
        measure(c, x, from ? py(0) + 8 : 58, x, ground)
        label(c, height, x + 9, (py(from ? 0 : up / G) + ground) / 2 + 5, INK, 'left')
      }
      if (span) ruler(c, { x0: edge, pxPerMeter: (w - edge - 34) / span, meters: span, y: ground + 6 })
      if (range) {
        measure(c, edge, ground + 14, px(duration), ground + 14)
        label(c, range, (edge + px(duration)) / 2, ground + 36)
      }
      c.fillStyle = BLUE
      for (let i = 0; (i * duration) / 8 <= t; i++) {
        c.beginPath()
        c.arc(px((i * duration) / 8), py((i * duration) / 8), 3, 0, Math.PI * 2)
        c.fill()
      }
      if (dropped) drawDropped(c, skins, { look, edge, y: py(t), t, duration, thrown: [px(t), py(t)], py })
      const [x, y] = [px(t), py(t)]
      c.fillStyle = '#e2452b'
      c.strokeStyle = '#6e1f12'
      c.lineWidth = 2
      if (look) drawThing(c, look, x, y, skins)
      else if (!drawSkin(c, skins, 'ball', { x, bottom: y, width: 18 })) {
        c.fillRect(x - 8, y - 14, 16, 14)
        c.strokeRect(x - 8, y - 14, 16, 14)
      }
      if (across) arrow(c, x + 10, y - 7, x + 44, y - 7, BLUE)
      const speed = up - G * t
      const fastest = Math.max(up, G * duration - up)
      const size = (Math.abs(speed) / fastest) * 38
      if (speed > 0) arrow(c, x, y - 16, x, y - 16 - size, BLUE)
      else arrow(c, x, y, x, y + size, BLUE)
      if (dropped) label(c, 'נזרק', x, y - 20, INK)
    },
  }
}
