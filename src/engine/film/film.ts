import { withGround } from '../ground'
import type { Scene, World } from '../scene'
import { withSky } from '../sky'
import { clock, drawAir, drawRound, drawLine, drawPush, drawSpring, drawTriangle, drawVectors, type Look, type View } from './draw'
import { LEVEL_TEXT, levelOf, miss, stamp, type Level } from './results'
import { pushed, type Air, type Line, type Push, type Round, type Shot, type Spring } from './shots'

/** סרטון מוכן: מצויר במסך מלא, מההתחלה עד הסוף */
export interface Film {
  shot: Shot
  /** מה שקורה באמת, או null כשהתשובה נכונה ואין מה להשוות */
  real: Shot | null
  /** משך האירוע, בשניות של הסיפור */
  duration: number
  /** משך הסרטון, בשניות של צפייה */
  length: number
  label: string
  /** מה ראינו, אחרי שהסרטון נגמר */
  say: string
  draw: (c: CanvasRenderingContext2D, view: View) => void
}

/** זמן ארוך בהרבה מהאירוע עצמו לא מוצג עד סופו: מראים אותו עד פי 2.5 */
const LONGEST = 2.5

const far = (a: number, b: number, size: number) => Math.abs(a - b) > 0.004 * Math.max(1e-9, size)

/** האם שני הצילומים נבדלים במשהו שאפשר לראות */
export function differs(mine: Shot, real: Shot): boolean {
  if (mine.kind !== real.kind) return true
  if (mine.kind === 'line' && real.kind === 'line') {
    const T = Math.max(mine.T, real.T)
    const size = Math.max(...[0.25, 0.5, 0.75, 1].map((k) => Math.abs(real.x(real.T * k) - real.x(0))))
    const apart = (a: (t: number) => number, b: (t: number) => number) => [0.25, 0.5, 0.75, 1].some((k) => far(a(Math.min(mine.T, T * k)), b(Math.min(real.T, T * k)), size))
    const others = (mine.others ?? []).some((o, i) => !real.others?.[i] || apart(o.x, real.others[i].x))
    return far(mine.T, real.T, real.T) || far(mine.flag ?? 0, real.flag ?? 0, size) || far(mine.since ?? 0, real.since ?? 0, size) || apart(mine.x, real.x) || others
  }
  if (mine.kind === 'circle' && real.kind === 'circle') {
    const [a, b] = [mine.r ?? mine.R, real.r ?? real.R]
    const moved = [0.25, 0.5, 0.75, 1].some((k) => far(mine.s(mine.T * k), real.s(real.T * k), real.s(real.T)))
    return (a !== b && far(a, b, b)) || far(mine.T, real.T, real.T) || far(mine.mark ?? 0, real.mark ?? 0, real.R) || far(mine.off ?? 0, real.off ?? 0, real.T) || moved
  }
  if (mine.kind === 'air' && real.kind === 'air') {
    const at = (shot: Air, k: number) => shot.at(shot.T * k)
    const size = Math.max(...[0.25, 0.5, 0.75, 1].map((k) => Math.hypot(at(real, k)[0], at(real, k)[1])))
    return far(mine.T, real.T, real.T) || far(mine.height ?? 0, real.height ?? 0, size) || far(mine.flag ?? 0, real.flag ?? 0, size) || [0.25, 0.5, 0.75, 1].some((k) => far(at(mine, k)[0], at(real, k)[0], size) || far(at(mine, k)[1], at(real, k)[1], size))
  }
  if (mine.kind === 'push' && real.kind === 'push') {
    const [a, b] = [pushed(mine), pushed(real)]
    const size = Math.max(...real.forces.map((force) => force.N)) / real.m
    return far(a.along, b.along, size) || far(a.up, b.up, size)
  }
  if (mine.kind === 'triangle' && real.kind === 'triangle') return (['long', 'across', 'up'] as const).some((k) => far(mine[k], real[k], real.long))
  if (mine.kind === 'vectors' && real.kind === 'vectors') return far(mine.sum.x, real.sum.x, Math.hypot(real.sum.x, real.sum.y)) || far(mine.sum.y, real.sum.y, Math.hypot(real.sum.x, real.sum.y))
  if (mine.kind === 'spring' && real.kind === 'spring') return far(mine.stretch, real.stretch, real.given)
  return true
}

const more = (yes: boolean) => (yes ? 'יותר' : 'פחות')

/** מה רואים בסוף, מתוך ההשוואה של שני הצילומים עצמם. בלי לכתוב את התשובה הנכונה */
export function saying(mine: Shot, real: Shot, correct: boolean): string {
  if (mine.say && correct) return mine.say
  if (correct) return 'כך זה קורה, מההתחלה עד הסוף, בדיוק לפי התשובה שלכם.'
  if (mine.kind === 'plain') return mine.say ?? 'זה האירוע מההתחלה עד הסוף. בדקו בו מה לא מתאים לתשובה שלכם.'
  const own = mine.say ? `${mine.say} ` : ''
  if (mine.only && mine.say) return mine.say
  if (!differs(mine, real)) return mine.say ?? 'גם לפי התשובה שלכם זה נראה אותו דבר, אבל המספר עוד לא מדויק.'
  if (mine.kind === 'circle' && real.kind === 'circle') {
    const [a, b] = [mine.r ?? mine.R, real.r ?? real.R]
    if (a !== b && far(a, b, b)) return own + (a > b ? 'לפי התשובה שלכם המסלול רחב מדי, ויוצאים מהמעגל.' : 'לפי התשובה שלכם המסלול צר מדי, ונכנסים אל תוך המעגל.')
    if (mine.mark !== undefined && real.mark !== undefined && far(mine.mark, real.mark, real.mark)) return own + `הדגל האדום הוא התשובה שלכם. הוא ${mine.mark > real.mark ? 'רחוק' : 'קרוב'} מדי.`
    return own + `לפי התשובה שלכם מתקדמים ${more(mine.s(mine.T) > real.s(real.T))} ממה שקורה באמת.`
  }
  if ((mine.kind === 'line' && real.kind === 'line') || (mine.kind === 'air' && real.kind === 'air')) {
    if (mine.kind === 'air' && real.kind === 'air' && mine.height !== undefined && real.height !== undefined && far(mine.height, real.height, Math.abs(real.height)))
      return own + `הקו האדום הוא הגובה שלכם, והוא ${mine.height > real.height ? 'גבוה' : 'נמוך'} מדי.`
    if (mine.flag !== undefined && real.flag !== undefined) {
      const [since, was] = mine.kind === 'line' ? [mine.since, (real as Line).since] : [undefined, undefined]
      const [a, b] = [Math.abs(mine.flag - (since ?? 0)), Math.abs(real.flag - (was ?? 0))]
      if (far(a, b, b)) return own + (since === undefined ? `הדגל האדום הוא התשובה שלכם. הוא ${a > b ? 'רחוק' : 'קרוב'} מדי.` : `הקו האדום הוא התשובה שלכם. הוא ${a > b ? 'ארוך' : 'קצר'} מדי.`)
    }
    if (far(mine.T, real.T, real.T)) {
      if (mine.route) return own + `לפי התשובה שלכם הדרך נגמרת כאן, אבל עוברים ${more(real.T > mine.T)} מזה.`
      return own + (mine.T < real.T ? 'בזמן שכתבתם זה עדיין לא קרה. המשך התנועה מוצג בחצי שקיפות.' : 'עד הזמן שכתבתם זה כבר קרה. זה קורה מוקדם יותר.')
    }
    const end = (shot: Line | Air) => (shot.kind === 'line' ? shot.x(shot.T) - shot.x(0) : shot.at(shot.T)[0] - shot.at(0)[0])
    const [a, b] = [end(mine), end(real)]
    if (mine.kind === 'line' || Math.abs(b) > 1e-9) {
      if (far(a, b, Math.abs(b))) return own + `לפי התשובה שלכם מתקדמים ${more(Math.abs(a) > Math.abs(b) && a * b >= 0)} ממה שקורה באמת.`
      return own + 'לפי התשובה שלכם התנועה שונה ממה שקורה באמת.'
    }
    return own + 'לפי התשובה שלכם התנועה שונה ממה שקורה באמת.'
  }
  if (mine.kind === 'push' && real.kind === 'push') {
    const [a, b] = [pushed(mine), pushed(real)]
    const [still, rests] = [a, b].map((v) => Math.abs(v.along) + Math.abs(v.up) < 1e-9)
    if (rests && !still) return own + (Math.abs(a.up) > Math.abs(a.along) ? `עם הכוח שכתבתם הגוף היה ${a.up > 0 ? 'מתרומם' : 'שוקע'}, ובאמת הוא לא.` : 'עם הכוח שכתבתם הגוף היה מתחיל להאיץ, ובאמת הכוחות מתאזנים.')
    if (still && !rests) return own + 'עם הכוח שכתבתם הכוחות מתאזנים, ובאמת הגוף מאיץ.'
    return own + 'עם מה שכתבתם הגוף היה מאיץ אחרת ממה שקורה באמת.'
  }
  if (mine.kind === 'triangle') return own + 'עם האורך שכתבתם המשולש לא נסגר.'
  if (mine.kind === 'vectors') return own + 'עם הגודל שכתבתם החצים לא נפגשים בסוף.'
  const spring = mine as Spring
  return own + `לפי התשובה שלכם הקפיץ נמתח ${more(spring.stretch > spring.given)} מהנדרש${spring.stretch >= spring.given * 1.35 ? ', ונקרע' : ''}.`
}

const capped = <K extends Line | Air | Round>(mine: K, real: K): K => {
  const T = Number.isFinite(mine.T) ? Math.max(0, mine.T) : 0
  return { ...mine, T: Math.min(T, Math.max(real.T * LONGEST, 1e-6)) }
}

export function makeFilm(input: {
  /** ההדגמה של השאלה, שממנה נלקחים הדמות, הנוף ומזג האוויר */
  scene: Scene
  shotOf: (answer: number) => Shot
  given: number
  answer: number
  correct: boolean
  /** יש תשובות שהתלמיד עוד לא מצא, ולכן אין סרגל ואין זמן במספרים */
  bare: boolean
  /** בחירה מתוך משפטים: המספר הוא רק המקום ברשימה, ואין ״כמה רחוק״ */
  choice?: boolean
}): Film {
  const { scene } = input
  const film = build(input)
  if (film.shot.kind === 'plain') return film
  // אותה קרקע ואותו מזג אוויר כמו בהדגמה של השאלה
  const under = { ...scene, draw: film.draw, duration: film.duration, tries: undefined }
  const grounded = scene.ground ? withGround(under, scene.ground) : under
  return { ...film, draw: (scene.sky ? withSky(grounded, scene.sky) : grounded).draw }
}

function build(input: Parameters<typeof makeFilm>[0]): Film {
  const { scene, shotOf, answer, correct, bare } = input
  const world: World = scene.world ?? {}
  const right = shotOf(answer)
  // תשובה מעוגלת שהתקבלה מוצגת כמו התשובה המדויקת
  let mine = correct ? right : shotOf(input.given)
  const truth = right.real ?? right
  // משפט שלם משלו (only) כבר אומר כמה זה חמור
  const level: Level | null = !correct && mine.kind !== 'plain' && !mine.only && differs(mine, truth) && !input.choice
    ? // לפי כמה התשובה עצמה רחוקה. כשהתשובה הנכונה היא אפס, לפי מה שרואים
      levelOf(answer ? Math.abs((input.given - answer) / answer) : miss(mine, truth))
    : null
  const say = `${level ? `${LEVEL_TEXT[level]}${level === 1 ? '' : '.'} ` : ''}${saying(mine, truth, correct)}`
  if (mine.kind === 'plain')
    return {
      shot: mine, real: null, say, label: scene.label,
      duration: scene.duration,
      length: lengthOf(scene.duration, scene.timeUnit === undefined),
      draw: (c, view) => scene.draw(c, { ...view, t: Math.min(scene.duration, view.t) }),
    }
  if (mine.kind === 'line') mine = capped(mine, truth.kind === 'line' ? truth : mine)
  if (mine.kind === 'air') mine = capped(mine, truth.kind === 'air' ? truth : mine)
  if (mine.kind === 'circle') mine = capped(mine, truth.kind === 'circle' ? truth : mine)
  const real = differs(mine, truth) ? truth : null
  const timed = mine.kind === 'line' || mine.kind === 'air' || mine.kind === 'circle'
  const event = timed ? Math.max((mine as Line).T, ((real ?? mine) as Line).T) : mine.kind === 'push' ? 4 : 3.6
  // אחרי נחיתה במקום הלא נכון נשאר זמן לראות אותה
  const duration = mine.kind === 'air' && level ? event * 1.25 : event
  const look = { mine, real, world, bare }
  return {
    shot: mine,
    real,
    say,
    label: scene.label,
    duration,
    length: timed ? lengthOf(duration, (mine as Line).unit === undefined && scene.timeUnit === undefined) : duration,
    draw(c, view) {
      c.save()
      if (mine.kind === 'line') drawLine(c, view, look as Look<Line>)
      if (mine.kind === 'air') drawAir(c, view, look as Look<Air>)
      if (mine.kind === 'circle') drawRound(c, view, look as Look<Round>)
      if (mine.kind === 'push') drawPush(c, view, look as Look<Push>)
      if (mine.kind === 'triangle') drawTriangle(c, view, look as Look<typeof mine>)
      if (mine.kind === 'vectors') drawVectors(c, view, look as Look<typeof mine>)
      if (mine.kind === 'spring') drawSpring(c, view, look as Look<typeof mine>)
      if (timed) clock(c, view.w, view.t, event, null)
      // החותמת עולה כשמה שרואים כבר קרה
      if (level) stamp(c, view.w, level, (view.t - 0.8 * duration) / (0.2 * duration))
      c.restore()
    },
  }
}

/** עד שבע שניות השעון אמיתי. אירוע קצר מאוד מואט וארוך מואץ, כדי שיהיה אפשר לעקוב */
const lengthOf = (duration: number, inSeconds: boolean) => (inSeconds ? Math.min(7, Math.max(3, duration)) : 6)
