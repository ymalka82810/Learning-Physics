import { fly, push, round, run, steady, walk, type Pull, type Shot } from '../../src/engine/film/shots'
import { lookOf } from '../../src/tasks/chain/scene'
import type { Solved, Start } from '../../src/tasks/chain/types'

/*
 * שאלה מתגלגלת, גם כזו שנבנתה מהתפריט. התנועה מחושבת מהמצב שבתחילת כל קטע ובסופו, והסרטון מוצג רק אם היא
 * באמת מגיעה למצב שבסופו. כשאין דרך להראות מה התשובה עושה, מראים את האירוע עצמו.
 */

/** נושאים שבהם גוף אחד נע לאורך ציר אחד בתאוצה קבועה */
const ALONG = new Set(['line', 'force', 'slope', 'lift', 'rope', 'pulley', 'graph'])
const AIR = new Set(['vertical', 'throw'])
const PUSHED = new Set(['force', 'slope'])

type Film = (answer: number) => Shot

const close = (a: number, b: number) => Math.abs(a - b) <= 0.01 * Math.max(1, Math.abs(b))
const n2 = (value: number) => Number(value.toFixed(2))

/** המקום לאורך קטע אחד, כשהמהירות משתנה בקצב קבוע. null כשזה לא מתאים למקום שבסוף הקטע */
function piece({ before, after, dt }: Solved, x = 'x', v = 'v') {
  const [x0, v0, v1] = [before[x] ?? 0, before[v] ?? 0, after[v] ?? before[v] ?? 0]
  const a = dt > 0 ? (v1 - v0) / dt : 0
  const at = (t: number) => x0 + v0 * t + (a * t * t) / 2
  return after[x] !== undefined && close(at(dt), after[x]!) ? { x0, v0, a, at, dt } : null
}

/** כל הקטעים עד כאן בזה אחר זה, לפי הזמן מההתחלה */
function joined(all: Solved[], x = 'x', v = 'v') {
  const list = all.filter((s) => s.dt > 0).map((s) => piece(s, x, v))
  if (!list.length || list.some((p) => !p)) return null
  const pieces = list as NonNullable<(typeof list)[number]>[]
  const total = pieces.reduce((sum, p) => sum + p.dt, 0)
  const at = (t: number) => {
    let left = t
    for (const p of pieces.slice(0, -1)) {
      if (left <= p.dt) return p.at(left)
      left -= p.dt
    }
    return pieces.at(-1)!.at(left)
  }
  return { at, total, from: pieces[0]!.x0, v0: pieces[0]!.v0 }
}

export function chainShot(start: Start, all: Solved[], key: string, g: number): Film | null {
  const solved = all.at(-1)
  if (!solved || solved.problem || solved.past) return null
  const { before: s, after, dt } = solved
  const topic = start.topic
  if (PUSHED.has(topic) && ['f', 'N', 'W', 'sum', 'Wx'].includes(key) && s.m! > 0) return forces(start, solved, key, g)
  if (topic === 'units') return units(start, key)
  if (topic === 'net') return net(solved, key)
  if (topic === 'lift' && key === 'N') return lift(solved, g)
  if (topic === 'stack' && (key === 'f' || key === '1a') && s.onTop === 0) return rider(solved, key, g)
  // אין משך זמן: מראים מה הכוחות היו עושים אילו זו הייתה התאוצה
  if (topic === 'force' && key === 'a' && !(dt > 0) && s.m! > 0) return forces(start, solved, key, g)
  if (topic === 'meet') return dt > 0 ? meet(start, all, key) : null
  if (topic === 'circle') return circle(start, solved, key)
  if (!(dt > 0)) return null
  if (AIR.has(topic)) return air(start, all, key, g)
  if (topic === 'atwood') return atwood(start, solved, key, g)
  if (key === 'T' && (topic === 'rope' || topic === 'pulley')) return tension(start, solved, g)
  if (!ALONG.has(topic)) return null

  const now = piece(solved)
  const whole = joined(all)
  if (!now || !whole) return null
  const { x0, v0, a, at: x } = now
  const who = lookOf(start.names[0])
  const move = (path: (t: number) => number, T: number, more = {}) => run(path, T, { who, ...more })
  const faster = (to: number) => (t: number) => x0 + v0 * t + (to * t * t) / 2
  const past = /^(x|v)@([\d.]+)$/.exec(key)
  if (past) {
    const t = Number(past[2])
    if (past[1] === 'x') return (answer) => move(whole.at, t, { flag: answer })
    // המהירות ברגע t: תנועה שמגיעה אליה בקצב קבוע
    return (answer) => move((time) => whole.from + whole.v0 * time + (((answer - whole.v0) / t) * time * time) / 2, t, { real: move(whole.at, t) })
  }
  if (key === 'dt') return (answer) => move(x, answer)
  if (key === 't') return (answer) => move(x, answer - s.t!)
  if (key === 'x') return (answer) => move(x, dt, { flag: answer })
  if (key === 'dx') return (answer) => move(x, dt, { since: x0, flag: x0 + answer })
  if (key === 'dxAll') return (answer) => move(whole.at, whole.total, { since: whole.from, flag: whole.from + answer })
  // דרך היא לא העתק כשהגוף מסתובב באמצע
  if (key === 'path') return (answer) => walk(whole.at, whole.total, answer, { who })
  if (key === 'avgAll') {
    // מהירות ממוצעת: גוף שנוסע בה כל הדרך אמור להגיע לאותו מקום באותו זמן
    const end = whole.at(whole.total)
    const other = (speed: number) => move(steady(speed, whole.from), whole.total, { name: 'בקצב אחיד', goal: end, others: [{ who, name: 'בפועל', x: whole.at }] })
    return (answer) => other(answer)
  }
  if (key === 'a') return (answer) => move(faster(answer), dt)
  if (key === 'v' && close(v0 + a * dt, after.v ?? NaN)) return (answer) => move(faster((answer - v0) / dt), dt)
  if (key === 'gap' && after.x2 !== undefined) {
    const second = piece(solved, 'x2', 'v2')
    const name = start.names[1]
    if (!second) return null
    return (answer) => move(x, dt, { since: second.at(dt), flag: second.at(dt) + answer, others: [{ who: lookOf(name), name: name?.text ?? '', x: second.at }] })
  }
  return null
}

/** שני גופים על אותו כביש */
function meet(start: Start, all: Solved[], key: string): Film | null {
  const one = joined(all, 'x1', 'v1')
  const two = joined(all, 'x2', 'v2')
  const solved = all.at(-1)!
  const now = [piece(solved, 'x1', 'v1'), piece(solved, 'x2', 'v2')]
  if (!one || !two || !now[0] || !now[1]) return null
  const [first, second] = now
  const body = (i: 0 | 1) => ({ who: lookOf(start.names[i]), name: start.names[i]?.text ?? '', x: (i ? second : first).at, same: true, back: (solved.before[i ? 'v2' : 'v1'] ?? 0) < 0 })
  /** mine הוא הגוף ששואלים עליו */
  const show = (mine: 0 | 1, T: number, more = {}) => {
    const own = body(mine)
    return run(own.x, T, { who: own.who, name: own.name, back: own.back, others: [body(mine ? 0 : 1)], ...more })
  }
  const { before: s, dt } = solved
  if (key === 'dt') return (answer) => show(0, answer)
  if (key === 't') return (answer) => show(0, answer - s.t!)
  if (key === '1x') return (answer) => show(0, dt, { flag: answer })
  if (key === '2x') return (answer) => show(1, dt, { flag: answer })
  if (key === 'gap') {
    const side = second.at(dt) >= first.at(dt) ? 1 : -1
    return (answer) => show(0, dt, { since: first.at(dt), flag: first.at(dt) + side * answer })
  }
  return null
}

/** נפילה וזריקה */
function air(start: Start, all: Solved[], key: string, g: number): Film | null {
  const { before: s, after, dt } = all.at(-1)!
  const flat = start.topic === 'throw'
  const up = flat ? 'vy' : 'v'
  const [y0, v0, vx] = [s.y ?? 0, s[up] ?? 0, flat ? (s.vx ?? 0) : 0]
  const fall = (pull: number, from = y0, speed = v0) => (t: number) => [vx * t, Math.max(0, from + speed * t - (pull * t * t) / 2)] as const
  const at = fall(g)
  if (after.y === undefined || !close(at(dt)[1], after.y)) return null
  const look = lookOf(start.names[0])
  const shot = (more: Partial<Extract<Shot, { kind: 'air' }>> = {}, path = at, T = dt) => fly(path, T, { from: y0, look, ...more })
  const past = /^(y|v)@([\d.]+)$/.exec(key)
  if (past) {
    const t = Number(past[2])
    const first = all.find((p) => p.dt > 0)!.before
    const [h, u] = [first.y ?? 0, first[up] ?? 0]
    const real = fall(g, h, u)
    if (past[1] === 'y') return (answer) => shot({ from: h, height: answer }, real, t)
    // גודל המהירות ברגע t: נפילה בקצב שמגיע אליה
    const down = u - g * t < 0 ? -1 : 1
    return (answer) => shot({ from: h, real: shot({ from: h }, real, t) }, fall((u - down * answer) / t, h, u), t)
  }
  if (key === 'dt') return (answer) => shot({}, at, answer)
  if (key === 't') return (answer) => shot({}, at, answer - s.t!)
  if (key === 'y') return (answer) => shot({ height: answer })
  if (key === 'x' && vx) return (answer) => shot({ flag: answer - (s.x ?? 0) })
  if (key === 'v' && !close(after.y, 0)) {
    const down = (after[up] ?? 0) < 0 ? -1 : 1
    return (answer) => shot({ real: shot() }, fall((v0 - down * answer) / dt))
  }
  if (key === 'v' && y0 > 0) {
    // מהירות הפגיעה: באיזו תאוצה הגוף היה פוגע בקרקע דווקא במהירות הזאת
    return (answer) => {
      const pull = Math.max(0.05, (answer * answer - vx * vx - v0 * v0) / (2 * y0))
      const time = (v0 + Math.sqrt(v0 * v0 + 2 * pull * y0)) / pull
      return shot({ real: shot() }, fall(pull), time)
    }
  }
  return null
}

/** שתי משקולות משני צידי גלגלת */
function atwood(start: Start, solved: Solved, key: string, g: number): Film | null {
  const { before: s, after, dt } = solved
  const i = key.startsWith('2') ? 2 : 1
  const [h0, v0, a] = [s[`h${i}`] ?? 0, s[`v${i}`] ?? 0, s[`a${i}`] ?? 0]
  if (key === 'T') return tension(start, solved, g)
  if (key === '2x' && i === 2) {
    const up = (t: number) => [0, Math.max(0, h0 + v0 * t + (a * t * t) / 2)] as const
    if (!close(up(dt)[1], after.h2 ?? NaN)) return null
    return (answer) => fly(up, dt, { from: h0, height: answer, look: lookOf(start.names[1]) })
  }
  if (!['1a', '2a', '1v', '2v'].includes(key) || a === 0) return null
  const m = s[`m${i}`]!
  const list: Pull[] = [
    { to: 'down', N: m * g, text: 'W' },
    { to: 'up', N: s.T ?? 0, text: 'T' },
  ]
  const sign = Math.sign(a)
  const real = push(m, list, { hanging: true, a: 0, rise: a })
  return (answer) => push(m, list, { hanging: true, a: 0, rise: key.endsWith('a') ? sign * answer : (sign * answer - v0) / dt, real })
}

/** המתיחות שכתבו, במקום האמיתית, על הגוף שהחוט מושך */
function tension(start: Start, { before: s }: Solved, g: number): Film | null {
  if (s.cut || s.loose || !(s.T! > 0)) return null
  const atEnd = start.topic === 'rope'
  // בחוט בין שתי עגלות: העגלה שמאחור. בגלגלת: המשקולת התלויה. באטווד: המשקולת הראשונה
  const m = start.topic === 'atwood' ? s.m1! : s.m2!
  const down = m * g
  const list = (T: number, mine: boolean): Pull[] => {
    const rope: Pull = { to: atEnd ? 'right' : 'up', N: T, text: mine ? `T = ${n2(T)} N` : 'T', mine }
    return atEnd ? [rope, { to: 'down', N: down, text: 'W' }, { to: 'up', N: down, text: 'N' }] : [rope, { to: 'down', N: down, text: 'W' }]
  }
  const more = atEnd ? { v: s.v2 ?? 0 } : { hanging: true }
  // החיכוך על העגלה שמאחור, אם יש, הוא מה שחסר כדי שהתאוצה תצא כמו שחושבה
  const lost = atEnd ? s.T! / m - (s.a2 ?? 0) : 0
  return (answer) => push(m, list(answer, true), atEnd ? { ...more, a: answer / m - lost } : more)
}

/** המרת יחידות: הדרך, הזמן או המהירות, כמו שכתבו אותם */
function units(start: Start, key: string): Film | null {
  const { d, du, T, tu } = start.values
  const meters = d! * (du ? 1000 : 1)
  const seconds = T! * (tu ? 60 : 1)
  if (!(meters > 0 && seconds > 0)) return null
  const v = meters / seconds
  const who = lookOf(start.names[0])
  if (key === 'd-m') return (answer) => run(steady(v), seconds, { who, flag: answer, goal: meters })
  if (key === 'T-s') return (answer) => run(steady(v), answer, { who, goal: meters })
  if (key === 'v') return (answer) => run(steady(answer), seconds, { who, goal: meters })
  if (key === 'vh') return (answer) => run(steady(answer / 3.6), seconds, { who, goal: meters })
  return null
}

/** כוח אחד מהתרשים מוחלף במה שכתבו, ומה שהכוחות עושים מחושב מחדש */
function forces(start: Start, { before: s, after }: Solved, key: string, g: number): Film | null {
  const angle = start.topic === 'slope' ? (s.angle ?? 0) : 0
  const tilt = (angle * Math.PI) / 180
  const tip = start.topic === 'slope' ? 0 : (s.angle ?? 0)
  const F = (start.topic === 'slope' ? -(s.F ?? 0) : (s.F ?? 0)) || 0
  const real = { W: s.m! * g, N: after.N ?? s.N ?? 0, f: s.f ?? after.f ?? 0 }
  if (!(real.N > 0)) return null
  return (answer) => {
    const value = { ...real, ...(key === 'W' || key === 'N' || key === 'f' ? { [key]: answer } : {}) }
    const label = (name: 'W' | 'N' | 'f') => (name === key ? `${name} = ${n2(answer)} N` : name)
    const list: Pull[] = [
      { to: 'down', N: value.W, text: label('W'), mine: key === 'W' },
      { to: 'up', N: value.N, text: label('N'), mine: key === 'N' },
    ]
    if (F) list.push({ to: F > 0 ? 'right' : 'left', N: Math.abs(F), text: `F = ${n2(Math.abs(F))} N`, ...(tip && { tip }) })
    if (s.B) list.push({ to: s.B > 0 ? 'left' : 'right', N: Math.abs(s.B), text: `${n2(Math.abs(s.B))} N` })
    // במצב החיכוך הוא עם סימן, כמו כל כוח: חיובי ימינה (ובמדרון, במורד)
    if (value.f) list.push({ to: (s.f ?? 0) > 0 ? 'right' : 'left', N: Math.abs(value.f), text: label('f'), mine: key === 'f' })
    // בציר הניצב למשטח, כל שינוי מהנורמל או מהמשקל האמיתי מזיז את הגוף
    const up = (value.N - real.N - (value.W - real.W) * Math.cos(tilt)) / s.m!
    let along = (s.a ?? 0) + ((Math.abs(value.f) - Math.abs(real.f)) * Math.sign(s.f ?? 0)) / s.m!
    // הכוח השקול, או רכיב המשקל לאורך המדרון: ההפרש מהאמיתי הוא שמשנה את התנועה
    if (key === 'sum') along = (Math.sign(s.a ?? 1) * answer) / s.m!
    if (key === 'a') along = (Math.sign(s.a || 1) * answer)
    if (key === 'Wx') along = (s.a ?? 0) + (answer - real.W * Math.sin(tilt)) / s.m!
    return push(s.m!, list, { v: s.v ?? 0, angle, a: along, rise: up })
  }
}

/** אדם על מאזניים במעלית: נורמל אחר היה מאיץ אותו אחרת מהמעלית */
function lift({ before: s }: Solved, g: number): Film {
  const m = s.m!
  return (answer) =>
    push(m, [{ to: 'down', N: m * g, text: 'W' }, { to: 'up', N: answer, text: `N = ${n2(answer)} N`, mine: true }], { look: 'person', inside: { up: s.a ?? 0 }, rise: (answer - m * g) / m })
}

/** הגוף העליון: רק החיכוך מאיץ אותו */
function rider({ before: s }: Solved, key: string, g: number): Film | null {
  const m = s.m1!
  if (!(s.f! > 0)) return null
  return (answer) => {
    const f = key === 'f' ? answer : s.f!
    const list: Pull[] = [
      { to: 'down', N: m * g, text: 'W' },
      { to: 'up', N: m * g, text: 'N' },
      { to: 'right', N: f, text: key === 'f' ? `f = ${n2(f)} N` : 'f', mine: key === 'f' },
    ]
    return push(m, list, { v: s.v1 ?? 0, a: key === 'f' ? answer / m : answer })
  }
}

/** כמה כוחות במישור אחד, והשקול שלהם */
function net({ before: s }: Solved, key: string): Film | null {
  const parts = [1, 2, 3, 4].flatMap((i) => {
    const [r, d] = [s[`r${i}`] ?? 0, ((s[`d${i}`] ?? 0) * Math.PI) / 180]
    return r ? [{ x: r * Math.cos(d), y: r * Math.sin(d), text: `${n2(r)} N` }] : []
  })
  const [X, Y] = [parts.reduce((t, p) => t + p.x, 0), parts.reduce((t, p) => t + p.y, 0)]
  const R = Math.hypot(X, Y)
  if (!parts.length || !(R > 0)) return null
  if (key === 'R') return (answer) => ({ kind: 'vectors', parts, sum: { x: (X / R) * answer, y: (Y / R) * answer, text: `R = ${n2(answer)} N`, mine: true } })
  if (key === 'Rx') return (answer) => ({ kind: 'vectors', parts, sum: { x: answer, y: Y, text: `Rx = ${n2(answer)} N`, mine: true } })
  // הכוח שמאזן: מצטרף בכיוון ההפוך, ואם הוא נכון לא נשאר שקול
  if (key === 'eq')
    return (answer) => {
      const added = { x: (-X / R) * answer, y: (-Y / R) * answer, text: `${n2(answer)} N`, mine: true }
      return { kind: 'vectors', parts: [...parts, added], sum: { x: X + added.x, y: Y + added.y, text: `${n2(Math.abs(R - answer))} N` } }
    }
  return null
}

/** תנועה במעגל: מהירות, זמן או דרך משנים כמה מתקדמים, ותאוצה או כוח משנים את רדיוס המסלול */
function circle(start: Start, { before: s, after, dt }: Solved, key: string): Film | null {
  const R = after.R!
  const [v0, a] = [s.v!, dt > 0 ? s.a! : 0]
  const way = (t: number) => v0 * t + (a * t * t) / 2
  const who = lookOf(start.names[0])
  const v = after.v!
  const turn = v > 0 ? Math.min(8, (2 * Math.PI * R) / v) : 4
  const go = (speed: number, T: number, more = {}) => round(R, (t) => speed * t, T, { who, ...more })
  if (key === 'w' && v > 0) return (answer) => go(answer * R, turn)
  if (key === 'T' && v > 0) return (answer) => go((2 * Math.PI * R) / Math.max(1e-3, answer), turn)
  if (key === 'freq' && v > 0) return (answer) => go(2 * Math.PI * R * answer, turn)
  // רדיוס המסלול כשהתאוצה אל המרכז היא זו שכתבו: r = v² / a
  if ((key === 'ar' || key === 'F') && v > 0) return (answer) => go(v, turn, { r: answer > 1e-9 ? (v * v) / (key === 'F' ? answer / after.m! : answer) : Infinity })
  if (!(dt > 0)) return null
  if (key === 's') return (answer) => round(R, way, dt, { who, mark: answer })
  if (key === 'sAll') return (answer) => round(R, way, dt, { who, mark: answer - s.x! })
  if (key === 'angle') return (answer) => round(R, way, dt, { who, mark: answer * R })
  // העתק הוא מיתר: מסמנים את המקום על המעגל שהמיתר אליו באורך שכתבו
  const arc = (length: number, whole: number) => {
    const turn = 2 * R * Math.asin(Math.min(1, Math.abs(length) / (2 * R)))
    return (whole % (2 * Math.PI * R)) > Math.PI * R ? 2 * Math.PI * R - turn : turn
  }
  if (key === 'disp') return (answer) => round(R, way, dt, { who, mark: arc(answer, way(dt)) })
  if (key === 'dispAll') return (answer) => round(R, way, dt, { who, mark: arc(answer, after.x!) - s.x! })
  if (key === 'avgSpeed') return (answer) => round(R, (t) => answer * t, dt, { who, mark: way(dt) })
  if (key === 'avgVel') return (answer) => round(R, way, dt, { who, mark: arc(answer * dt, way(dt)) })
  if (key === 'dt' || key === 't') return (answer) => round(R, way, Math.max(0, key === 't' ? answer - s.t! : answer), { who, mark: way(dt) })
  if (key === 'v') return (answer) => round(R, (t) => v0 * t + (((answer - v0) / dt) * t * t) / 2, dt, { who })
  return null
}
