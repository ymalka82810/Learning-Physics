import { around, circleScene } from '../../engine/circle'
import { arrow, BLUE, drawLandscape, INK, label, type Scene } from '../../engine/scene'
import { flightScene, forcesScene, moveScene, pulleyScene, stackScene, type Force } from '../../engine/scenes'
import { drawThing, type ThingName } from '../../engine/things'
import { G, withG } from '../../physics/dynamics'
import { valueAt } from '../graph'
import { still } from './line'
import { seenPoints } from './topics/graphs'
import { f, q, the } from './say'
import type { Name, Solved, Start, State, Step } from './types'

/*
 * הדגמה חיה לסעיף, עם אותם ציורים כמו בתרגול. כתובים בה רק נתונים שיש בשאלה:
 * אין סרגל ואין מהירות, וכששואלים על זמן רואים רק את תחילת התנועה.
 */

const LOOKS: [RegExp, ThingName][] = [
  [/משאית/, 'truck'], [/אוטובוס/, 'bus'], [/רכבת/, 'train'], [/אופנוע/, 'motorcycle'], [/אופני|רוכב/, 'bike'], [/קורקינט/, 'scooter'], [/מכונית|רכב|מונית/, 'car'],
  [/מזחלת/, 'sled'], [/עגלה|קרון/, 'cart'], [/כדור/, 'ball'], [/אבן|סלע/, 'stone'], [/משקולת/, 'weight'], [/דלי/, 'bucket'], [/שק/, 'sack'], [/מזוודה/, 'suitcase'],
  [/ספר/, 'book'], [/חבית/, 'barrel'], [/ילד/, 'child'], [/רץ|אדם|איש|אישה|אצן|הולך|תלמיד|סטודנט/, 'person'], [/ארגז/, 'crate'], [/תיבה|קופסה|גוף/, 'box'],
]
export const lookOf = (name: Name | undefined): ThingName => LOOKS.find(([word]) => word.test(name?.text ?? ''))?.[1] ?? 'box'
const MOVERS = ['car', 'truck', 'bus', 'person', 'sled', 'train', 'bike', 'motorcycle', 'scooter', 'crate', 'box'] as const
const moverOf = (look: ThingName) => MOVERS.find((m) => m === look) ?? 'box'

const FRICTION = '#7a4a00'
/** שואלים כמה זמן, ולכן לא מראים את הסוף */
const hidesEnd = (step: Step) => (step.asks.some((a) => /^(dt|t|path|x|y|dx|dy)$/.test(a)) ? 0.4 : 1)

/** תוספות לציור, לשאלות של האתר עצמו */
export interface Extra {
  /** נוף וחפצים שהשאלה מזכירה, בציור של תנועה */
  decor?: Parameters<typeof moveScene>[0]['decor']
  /** החפץ שבנוף נמצא לפנינו, ולא מגיעים אליו בסעיף הזה */
  ahead?: boolean
  /** ממה נופלים, כשזה לא מצוק. השאלה לא זורקת שוב באמצע, ולכן כל סעיף ממשיך את אותו מעוף ולא מתחיל חדש */
  from?: Parameters<typeof flightScene>[0]['start'] | 'cliff'
}

function along(position: (t: number) => number, dt: number, name: Name, step: Step, extra: Extra): Scene {
  const from = position(0)
  const at = (t: number) => position(t) - from
  const places = Array.from({ length: 41 }, (_, i) => at((i / 40) * dt))
  const west = Math.max(0, -Math.min(...places))
  const meters = Math.max(0, ...places)
  return moveScene({ who: moverOf(lookOf(name)), label: `הדגמה: ${the(name)} בתנועה`, duration: dt, meters: meters || (west ? 0 : 1), west, position: at, marks: false, reveal: hidesEnd(step), decor: extra.decor, clear: extra.ahead ? 0.4 : 0 })
}

/** שני גופים על אותו כביש, מהמקום שבו הם נמצאים בתחילת הקטע */
function pair(names: Name[], s: State, dt: number, step: Step): Scene {
  const place = (i: 1 | 2, t: number) => {
    // הגוף השני יכול לצאת מאוחר יותר
    const time = i === 2 ? Math.max(0, t - Math.max(0, (s.wait ?? 0) - s.t!)) : t
    return s[`x${i}`]! + s[`v${i}`]! * time + (s[`a${i}`]! * time * time) / 2
  }
  const all = Array.from({ length: 41 }, (_, i) => (i / 40) * dt).flatMap((t) => [place(1, t), place(2, t)])
  const [low, high] = [Math.min(...all), Math.max(...all)]
  return {
    duration: dt,
    revealUntil: dt * hidesEnd(step),
    label: `הדגמה: ${names.map(the).join(' ו')} בתנועה`,
    draw(c, { w, h, t, skins }) {
      const ground = h - 30
      drawLandscape(c, w, h, ground)
      const px = (x: number) => 46 + ((x - low) / Math.max(1e-9, high - low)) * (w - 92)
      // לכל אחד נתיב משלו, כדי שלא ייראו כאילו הם באותו מקום
      const lane = ground - 70
      c.fillStyle = '#8b8f96'
      c.fillRect(0, lane, w, 6)
      ;([2, 1] as const).forEach((i) => {
        const road = i === 1 ? ground + 4 : lane
        // בתחילת התנועה כתוב מאיפה כל אחד יוצא, כי זה נתון
        if (!s.t) {
          const from = px(place(i, 0))
          c.strokeStyle = INK
          c.lineWidth = 1.5
          c.setLineDash([4, 4])
          c.beginPath()
          c.moveTo(from, road - 36)
          c.lineTo(from, road + 8)
          c.stroke()
          c.setLineDash([])
          label(c, `x = ${q(place(i, 0), 'm')}`, Math.max(34, Math.min(w - 34, from)), road + 22, INK)
        }
        const x = px(place(i, t))
        drawThing(c, lookOf(names[i - 1]), x, road, skins)
        label(c, names[i - 1]!.text, Math.max(30, Math.min(w - 30, x)), road - 40, INK)
      })
    },
  }
}

/** שני גופים תלויים. שני הצדדים זזים באותו גודל */
function twoHanging(names: Name[], s: State, dt: number, step: Step): Scene {
  const height = (i: 1 | 2, t: number) => Math.max(0, s[`h${i}`]! + s[`v${i}`]! * t + (s[`a${i}`]! * t * t) / 2)
  const top = Math.max(...[1, 2].flatMap((i) => [0, 0.25, 0.5, 0.75, 1].map((k) => height(i as 1 | 2, k * dt))), 0.1)
  return {
    duration: dt,
    revealUntil: dt * hidesEnd(step),
    label: 'הדגמה: שני גופים תלויים על גלגלת',
    draw(c, { w, h, t, skins }) {
      const ground = h - 24
      drawLandscape(c, w, h, ground)
      const [cx, cy, r] = [w / 2, 34, 22]
      c.strokeStyle = INK
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(cx - 60, 6)
      c.lineTo(cx + 60, 6)
      c.moveTo(cx, 6)
      c.lineTo(cx, cy)
      c.stroke()
      c.fillStyle = '#e9e2cf'
      c.beginPath()
      c.arc(cx, cy, r, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      ;([1, 2] as const).forEach((i) => {
        const x = cx + (i === 1 ? r : -r)
        const bottom = ground - (height(i, t) / top) * (ground - cy - r - 60)
        c.lineWidth = 2
        // חוט רפוי לא מצויר מתוח
        c.setLineDash(s.cut ? [4, 5] : [])
        c.beginPath()
        c.moveTo(x, cy)
        c.lineTo(x, bottom - 34)
        c.stroke()
        c.setLineDash([])
        const look = lookOf(names[i - 1])
        drawThing(c, look === 'weight' ? 'weight' : look, x, bottom, skins, look === 'weight' ? 1.5 : 0.8)
        label(c, q(s[`m${i}`]!, 'kg'), x + (i === 1 ? 26 : -26), bottom - 12, INK, i === 1 ? 'left' : 'right')
      })
    },
  }
}

/** הווקטורים הנתונים, מאותה נקודה. השקול לא מצויר, כי הוא התשובה */
function arrowsScene(s: State, forces: boolean): Scene {
  const list = [1, 2, 3, 4].filter((i) => !still(s[`r${i}`] ?? 0))
  const longest = Math.max(1e-9, ...list.map((i) => s[`r${i}`]!))
  return {
    duration: 1,
    revealUntil: 1,
    still: true,
    label: `${forces ? 'הכוחות' : 'הווקטורים'} הנתונים: ${list.map((i) => `${f(s[`r${i}`]!)} בזווית ${f(s[`d${i}`]!)}°`).join(', ')}`,
    draw(c, { w, h }) {
      c.fillStyle = '#fff'
      c.fillRect(0, 0, w, h)
      const [cx, cy] = [w / 2, h / 2]
      c.lineWidth = 1
      arrow(c, 16, cy, w - 16, cy, '#8b98a3')
      arrow(c, cx, h - 12, cx, 12, '#8b98a3')
      label(c, 'x', w - 14, cy - 8)
      label(c, 'y', cx + 14, 20)
      for (const i of list) {
        const angle = (s[`d${i}`]! * Math.PI) / 180
        const size = (Math.min(w, h) / 2 - 34) * (0.35 + (0.65 * s[`r${i}`]!) / longest)
        const [x, y] = [cx + size * Math.cos(angle), cy - size * Math.sin(angle)]
        c.lineWidth = 3
        arrow(c, cx, cy, x, y, BLUE)
        label(c, `${forces ? `F${'₁₂₃₄'[i - 1]}` : 'ABCD'[i - 1]} = ${f(s[`r${i}`]!)}`, x + 18 * Math.cos(angle), y - 14 * Math.sin(angle) + 5, INK, Math.cos(angle) > 0.3 ? 'left' : Math.cos(angle) < -0.3 ? 'right' : 'center')
      }
    },
  }
}

/** כוח נתון: חיובי ימינה */
const pushed = (size: number, text: string): Force => ({ to: size > 0 ? 'right' : 'left', size: Math.abs(size), text })

/** ארגז הוא הציור הרגיל של גוף עם כוחות, וכל דבר אחר מצויר כמו שקוראים לו */
const named = (name: Name | undefined) => (/box|crate/.test(lookOf(name)) ? {} : { look: lookOf(name) })

function build(start: Start, step: Step, solved: Solved, extra: Extra): Scene | null {
  const { names } = start
  const { before: s, dt } = solved
  const [name] = names
  // בלי קטע מראים רגע קצר, כדי לראות אם יש תנועה
  const time = dt > 0 ? dt : 2
  switch (start.topic) {
    case 'line':
      return dt > 0 ? along((t) => s.v! * t + (s.a! * t * t) / 2, dt, name!, step, extra) : null
    case 'graph':
    case 'graphx':
    case 'grapha':
    case 'graphF': {
      const points = seenPoints(start)
      const value = (to: number) => valueAt(points, s.t! + to) ?? 0
      const sum = (rate: (at: number) => number, to: number) => {
        let total = 0
        for (let i = 0; i < 60; i++) total += (rate((to * i) / 60) + rate((to * (i + 1)) / 60)) * (to / 120)
        return total
      }
      /** המקום לפי הזמן שעבר בקטע. מתאוצה ומכוח: קודם המהירות ואז המקום */
      const place = (to: number) => {
        if (start.topic === 'graphx') return value(to)
        if (start.topic === 'graph') return sum(value, to)
        const per = start.topic === 'graphF' ? 1 / s.m! : 1
        return sum((at) => (s.v ?? 0) + per * sum(value, at), to)
      }
      return dt > 0 ? along(place, dt, name!, step, extra) : null
    }
    case 'circle': {
      // s.v ו־s.a הם של תחילת הקטע, והמקום הוא הדרך לאורך המעגל
      const shown = dt > 0 ? dt : (2 * Math.PI * s.R!) / Math.max(1, s.v!)
      const along = dt > 0 || s.v! > 0 ? (t: number) => s.v! * t + (s.a! * t * t) / 2 : () => 0
      const scene = circleScene({ label: `הדגמה: ${the(name!)} במסלול מעגלי`, R: s.R!, s: along, who: moverOf(lookOf(name)), duration: Math.min(8, shown) })
      return { ...scene, revealUntil: scene.duration * hidesEnd(step) }
    }
    case 'circle-vertical':
      return circleScene({ label: `הדגמה: ${the(name!)} במעגל אנכי`, R: s.R!, s: around(s.v!), vertical: true, who: 'cart', duration: Math.min(8, (2 * Math.PI * s.R!) / Math.max(1, s.v!)) })
    case 'meet':
      return dt > 0 ? pair(names, s, dt, step) : null
    case 'vertical':
    case 'throw': {
      const up = start.topic === 'throw' ? s.vy! : s.v!
      if (!(dt > 0 && (s.y! > 0 || up > 0))) return null
      // כמה זמן מהמעוף כבר עבר לפני הסעיף, וממנו הגובה והמהירות ברגע הזריקה
      const past = extra.from ? s.t! : 0
      const total = past + dt
      return flightScene({
        label: `הדגמה: ${the(name!)} באוויר`,
        duration: total,
        from: Math.max(0, s.y! - up * past - (G * past * past) / 2),
        up: up + G * past,
        ...(start.topic === 'throw' && { across: s.vx! }),
        look: lookOf(name),
        start: extra.from === 'cliff' ? undefined : extra.from,
        reveal: hidesEnd(step) < 1 ? Math.max(past / total, past ? 0 : 0.4) : 1,
      })
    }
    case 'force':
    case 'slope': {
      const slope = start.topic === 'slope'
      const F = slope ? -s.F! : s.F!
      const angle = s.angle && !slope ? `, ${f(s.angle)}°` : ''
      const tip = !slope && s.angle ? { tip: s.angle } : {}
      const look = lookOf(name)
      const forces = [...(F ? [{ ...pushed(F, `F = ${q(Math.abs(F), 'N')}${angle}`), ...tip }] : []), ...(s.B ? [pushed(-s.B, q(s.B, 'N'))] : []), ...(s.f ? [{ ...pushed(s.f, 'f'), color: FRICTION }] : []), { to: 'down' as const, size: Math.max(1, Math.abs(F), Math.abs(s.f ?? 0)), text: 'W' }, { to: 'up' as const, size: Math.max(1, Math.abs(F), Math.abs(s.f ?? 0)), text: 'N', color: BLUE }]
      return forcesScene({ label: `הדגמה: ${the(name!)} והכוחות`, ...(slope && s.angle && { angle: s.angle }), bodies: [{ text: q(s.m!, 'kg'), forces, ...(look !== 'box' && look !== 'crate' && { look }) }], move: { kind: 'along', a: s.a!, v: s.v! } })
    }
    case 'lift':
      return forcesScene({ label: `הדגמה: ${the(name!)} ב${names[1]?.text ?? 'מעלית'}`, move: { kind: 'up', a: s.a!, v: s.v! }, bodies: [{ look: lookOf(name), text: q(s.m!, 'kg'), forces: [{ to: 'down', size: 1, text: 'W' }, ...(s.N ? [{ to: 'up' as const, size: 1, text: 'N', color: BLUE }] : [])] }] })
    case 'rope':
      // הקדמי מימין, כי מושכים ימינה
      const rough = (s.mu! > 0 || s.mus! > 0) && (s.v! !== 0 || s.a! !== 0)
      // החיכוך נגד כיוון התנועה
      const drag = rough ? [{ to: (s.v! || s.a!) > 0 ? ('left' as const) : ('right' as const), size: Math.max(1, Math.abs(s.F!) / 3), text: 'f', color: FRICTION }] : []
      return forcesScene({ label: 'הדגמה: שני גופים קשורים', rope: !s.cut, move: { kind: 'along', a: s.a!, v: s.v! }, bodies: [{ ...named(names[1]), text: q(s.m2!, 'kg'), forces: drag }, { ...named(name), text: q(s.m1!, 'kg'), forces: [...(s.F ? [pushed(s.F, `F = ${q(s.F, 'N')}`)] : [{ to: 'down' as const, size: 1, text: 'W' }]), ...drag] }] })
    case 'pulley':
      // הציור הוא של שולחן אופקי, וגוף תלוי שיורד
      return s.cut || s.loose || s.angle || s.v! < 0 || !(s.a! >= 0) ? null : pulleyScene({ label: `הדגמה: ${the(name!)} ו${the(names[1]!)}`, table: q(s.m1!, 'kg'), hanging: q(s.m2!, 'kg'), duration: time, acceleration: s.a!, reveal: hidesEnd(step), load: lookOf(names[1]) })
    case 'atwood':
      return twoHanging(names, s, time, step)
    case 'stack':
      return s.F ? stackScene({ label: `הדגמה: ${the(name!)} על ${the(names[1]!)}`, top: q(s.m1!, 'kg'), bottom: q(s.m2!, 'kg'), pull: `F = ${q(s.F, 'N')}`, pushTop: s.onTop === 1 }) : null
    case 'vectors':
    case 'net':
      return arrowsScene(s, start.topic === 'net')
  }
  return null
}

/** null כשאין מה להראות, למשל בלי תנועה או כשהסעיף לא אפשרי */
export function liveScene(start: Start, step: Step, solved: Solved, g: number, extra: Extra = {}): Scene | null {
  if (step.type === 'whatif' || solved.problem || solved.warn) return null
  const scene = withG(g, () => build(start, step, solved, extra))
  // הציור עצמו מחשב נפילה, ולכן גם הוא רץ עם ה־g של השאלה
  return scene && { ...scene, draw: (c, view) => withG(g, () => scene.draw(c, view)) }
}
