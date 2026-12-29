import { withGround } from '../../src/engine/ground'
import type { Scene } from '../../src/engine/scene'
import { grounds } from '../ground'
import { graphScene } from '../../src/engine/scenes'
import { inTurn } from '../../src/engine/sequence'
import { G, withG } from '../../src/physics/dynamics'
import { showAnswer } from '../../src/questions/engine'
import { createRng, type Rng } from '../../src/questions/random'
import type { Choice, Difficulty, Numbers, Step as Line, Template, Verdict } from '../../src/questions/types'
import { template } from '../../src/questions/types'
import type { Level } from '../../src/story/levels'
import { mission, type Chained, type Mission, type Part } from '../../src/story/mission'
import { diagnose, wrongOptions } from '../../src/tasks/chain/diagnose'
import { givensOf, leadText, solve } from '../../src/tasks/chain/engine'
import { q } from '../../src/tasks/chain/say'
import { liveScene, type Extra as Extras } from '../../src/tasks/chain/scene'
import type { Answer, Name, Solved, Start, Step } from '../../src/tasks/chain/types'
import type { Extra } from './question'

/*
 * שאלה מתגלגלת, כמו במבחנים ובמטלות: מתארים את הגוף פעם אחת, וכל סעיף ממשיך מהמקום שבו הקודם נגמר.
 * המספרים, הנוסח, הפתרון, זיהוי הטעויות וההדגמה באים מהמנוע שב־src/tasks/chain, וכאן בוחרים רק מה קורה ומה שואלים.
 */

/** סעיף: מה קורה בו, מה שואלים, באיזו רמה ומה הרמז. uses: תוצאות קודמות שעוזרות, לפי ״סעיף:גודל״, מ־0 */
export interface Section extends Omit<Partial<Step>, 'asks' | 'type'> {
  asks?: string[]
  level: Level
  hint: string
  uses?: string[]
}

export const BODY = {
  car: { text: 'מכונית', gender: 'f' },
  truck: { text: 'משאית', gender: 'f' },
  bus: { text: 'אוטובוס', gender: 'm' },
  train: { text: 'רכבת', gender: 'f' },
  motorcycle: { text: 'אופנוע', gender: 'm' },
  runner: { text: 'רץ', gender: 'm' },
  ball: { text: 'כדור', gender: 'm' },
  stone: { text: 'אבן', gender: 'f' },
  crate: { text: 'ארגז', gender: 'm' },
  sled: { text: 'מזחלת', gender: 'f' },
  weight: { text: 'משקולת', gender: 'f' },
  sack: { text: 'שק', gender: 'm' },
  person: { text: 'אדם', gender: 'm' },
  lift: { text: 'מעלית', gender: 'f' },
} as const satisfies Record<string, Name>

/** הנתונים של כל נושא שלא חייבים לכתוב */
const DEFAULTS: Record<string, Record<string, number>> = {
  line: { x0: 0, v0: 0, a: 0 },
  graph: { x0: 0 },
  meet: { x1: 0, v1: 0, a1: 0, x2: 0, v2: 0, a2: 0, wait: 0 },
  vertical: { h0: 0, v0: 0 },
  throw: { h0: 0, v0: 0, angle: 0, d: 0, u: 0 },
  force: { m: 1, F: 0, angle: 0, B: 0, mus: 0, mu: 0, v0: 0, x0: 0 },
  slope: { m: 1, angle: 30, mus: 0, mu: 0, F: 0, v0: 0 },
  lift: { m: 1, a: 0, v0: 0 },
  rope: { m1: 1, m2: 1, F: 0, mus: 0, mu: 0, v0: 0 },
  pulley: { m1: 1, m2: 1, mus: 0, mu: 0, angle: 0, h: 1, v0: 0 },
  atwood: { m1: 1, m2: 1, h1: 1, h2: 0 },
  stack: { m1: 1, m2: 1, mus: 0, mu: 0, mus0: 0, mu0: 0, onTop: 0, F: 0, L: 0, v1: 0, v2: 0 },
  net: { m: 0, r1: 0, d1: 0, r2: 0, d2: 0, r3: 0, d3: 0, r4: 0, d4: 0 },
  circle: { v0: 0, a: 0, m: 0, mu: 0 },
  'circle-vertical': { v: 0, m: 1 },
  units: { d: 0, du: 0, T: 0, tu: 0, m: 0, mu: 0 },
}
export const start = (topic: string, names: Name[], story: string, values: Record<string, number>, points?: Start['points']): Start => ({
  topic,
  names,
  story,
  values: { ...DEFAULTS[topic], ...values },
  ...(points && { points }),
})

/** מה משתנה בתחילת הסעיף */
export const to = (id: string, values: Record<string, number> = {}) => ({ id, values })

/** הזרע של סדר התשובות לבחירה בסעיף. אותו זרע במסך השאלה ובמסך הטעויות */
export const choiceSeed = (section: number) => section * 10 + 1

/** כמות עם היחידה שלה, מבודדת, כדי שלא תתהפך במסכים שמציגים את הטקסט כמו שהוא */
const isolated = (text: string) =>
  text.replace(/(?:[A-Za-zΑ-ω][₀-₉]? = )?(?:(?<![א-ת0-9]־?)[−-])?\d+(?:[.,]\d+)*(?:°|%| [A-Za-z][A-Za-z/²]*)/g, '\u2066$&\u2069')

/** סעיף ששואל ״מה אם״ לא משנה את המצב, וסעיף עם change משנה אותו */
const typeOf = (s: Section): Step['type'] => (s.whatif ? 'whatif' : s.change ? 'change' : 'ask')

const tidy = (value: number) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-6

const answersOf = (solved: Solved, i: number, id: string): Answer[] => {
  if (solved.problem || solved.warn) throw new Error(`${id}, סעיף ${i + 1}: ${solved.problem ?? solved.warn}`)
  return solved.answers
}

/** איך כותבים בפתרון גודל שהמנוע מסביר רק במילים */
const NAMES: Record<string, string> = { 'm/s': '|v|', 'm/s²': 'a', N: 'F' }

/** שאלה מתגלגלת, לתרגול או גם כשלב במפה. הנוסח ב־start.story הוא בלי העלילה, והיא כתובה רק ב־event */
export function chained<N extends Numbers>(o: {
  subtopicId: string
  id: string
  difficulty: Difficulty
  /** רק לשלב במפה */
  title?: string
  event?: string
  win?: string
  fail?: string
  bonus?: boolean
  numbers: (rng: Rng) => N
  /** תשובות עם π אינן עגולות. מעגלים אותן לשתי ספרות, ולא דורשים מספרים עגולים */
  rounded?: boolean
  start: (n: N) => Start
  sections: (n: N) => Section[]
  /** רק כשהמנוע לא מצייר את המצב הזה. at: המקום של הסעיף */
  scene?: (n: N, at: number, solved: Solved) => Scene | undefined
  /** מה עוד מצויר בהדגמה של המנוע: דברים שהשאלה מזכירה, וממה נופלים */
  place?: (n: N, at: number, solved: Solved) => Extras
}): Extra {
  /** מגרילים עד שכל התשובות עגולות. במפה גם אין תשובות שליליות, ובתרגול רק האחרונה חיובית */
  const numbers = (rng: Rng): N => {
    for (let i = 0; i < 2000; i++) {
      const n = o.numbers(rng)
      const solved = withG(10, () => {
        const { start: begin, steps } = chain(n)
        return solve(begin, steps, 10)
      })
      if (solved.some((s) => s.problem || s.warn)) continue
      const values = solved.flatMap((s) => s.answers).filter((a) => !a.words).map((a) => a.value)
      if (values.every((v) => (o.rounded || tidy(v)) && v !== 0) && (o.title ? values.every((v) => v > 0) : values.at(-1)! > 0)) return n
    }
    const { start: begin, steps } = chain(o.numbers(rng))
    throw new Error(`${o.id}: אין מספרים מתאימים. ${solve(begin, steps, 10).map((s) => s.problem ?? s.answers.map((a) => a.value).join(',')).join(' | ')}`)
  }
  const chain = (n: N): Chained => {
    const sections = o.sections(n)
    return {
      start: o.start(n),
      steps: sections.map(({ level: _, hint: __, uses: ___, ...step }): Step => ({ type: typeOf(step as Section), mode: 'type', ...step, asks: step.asks ?? [] })),
      hints: sections.map((s) => s.hint),
    }
  }
  // אותה שאלה נבנית תשובה אחר תשובה, ולכן שומרים את החישוב האחרון
  let last: { key: string; made: Chained & { g: number; solved: Solved[] } } | null = null
  const made = (n: N) => {
    const key = `${G}/${JSON.stringify(n)}`
    if (last?.key !== key) {
      const whole = chain(n)
      last = { key, made: { ...whole, g: G, solved: solve(whole.start, whole.steps, G) } }
    }
    return last!.made
  }
  /** האם בסעיף שאחרי i לא קרה שום דבר חדש */
  const sameState = (n: N, i: number) => {
    const next = made(n).steps[i + 1]!
    // סעיף עם סיום משלו הוא קטע תנועה חדש, גם בלי שינוי
    return next.type !== 'change' && !next.end
  }
  const answer = (n: N, i: number, k: number) => {
    const found = answersOf(made(n).solved[i]!, i, o.id)[k]
    if (!found) throw new Error(`${o.id}, סעיף ${i + 1}: חסרה תשובה ${k + 1}`)
    return found
  }
  /** מה קורה בסעיף, בלי השאלה עצמה */
  const happens = (n: N, i: number) => {
    const { start: begin, steps, solved } = made(n)
    return [leadText(begin, steps[i]!, solved[i]!, i), steps[i]!.note ?? ''].filter(Boolean)
  }
  const intro = (n: N, asked?: Step[]) => {
    const { start: begin, steps, g } = made(n)
    return isolated([begin.story, givensOf(begin, g, asked ?? steps).join(' ')].filter(Boolean).join('\n'))
  }
  const scene = (n: N, i: number): Scene => {
    const { start: begin, steps, solved, g } = made(n)
    const own = o.scene?.(n, i, solved[i]!)
    if (own) return own
    if (begin.points) return graphScene({ label: `גרף המהירות של ה${begin.names[0]!.text}`, value: 'v [m/s]', points: begin.points.map((p) => [p.t, p.v] as [number, number]) })
    // ״מה אם״ מתייחס לסעיף שלפניו, ולכן רואים את אותה הדגמה
    for (let at = i; at >= 0; at--) {
      const live = liveScene(begin, steps[at]!, solved[at]!, g, o.place?.(n, at, solved[at]!))
      if (live) return live
    }
    throw new Error(`${o.id}, סעיף ${i + 1}: אין ציור`)
  }

  /** הפתרון מסתיים תמיד בתוצאה: ״הגודל הוא בלי הסימן״ מקבל שורה משלו, ומשך קטע שלא משתמשים בו לא נכתב */
  const written = (a: Answer): Line[] => {
    const lines = a.how.map((l) => ({ ...l, text: isolated(l.text), math: l.math?.replace(/\(\((−?[\d.,]+)\)\)/g, '($1)').replace(/(= )\((\d[\d.,]*)\)(?= \/)/g, '$1$2') }))
    if (a.words) return lines
    // בלי חיכוך סכום הכוחות הוא כבר הכוח השקול
    if (!lines.some((l) => l.math?.startsWith('fₖ') || l.math?.startsWith('fₛ'))) for (const l of lines) l.math = l.math?.replace(/^F = (?=.*F.* = )/, 'ΣF = ')
    const result = q(a.value, a.unit)
    // בשני גופים הפתרון ממשיך לפעמים לגוף השני. עוצרים בגוף ששואלים עליו
    const reaches = (l: Line) => !!l.math?.endsWith(`= ${result}`)
    // הכוח השקול נמצא כבר בחיבור הכוחות, ואין צורך לחזור אליו דרך התאוצה
    const reached = a.key === 'sum' ? lines.findIndex(reaches) : lines.findLastIndex(reaches)
    if (lines.at(-1)!.math && reached >= 0) lines.length = reached + 1
    const last = lines.at(-1)!
    last.math ??= `${NAMES[a.unit] ?? ''} = ${result}`.replace(/^ = /, '')
    return lines.filter((l, i) => i === lines.length - 1 || !l.text.startsWith('משך הקטע') || lines.slice(i + 1).some((later) => !later.extra && usesNumber(later.math, l.math!.split('= ').at(-1)!.split(' ')[0]!)))
  }

  /** המספר כולו, ולא כחלק ממספר אחר: 5 לא נמצא בתוך 250 */
  const usesNumber = (math: string | undefined, value: string) => !!math && new RegExp(`(?<![\\d.,])${value.replace('.', '\\.')}(?![\\d.,])`).test(math)

  const shown = (value: number) => (o.rounded ? Math.round(value * 10) / 10 : value)
  const sample = numbers(createRng(1))
  const shape = o.sections(sample)
  const counts = made(sample).solved.map((s, i) => answersOf(s, i, o.id).length)
  const keys = shape.map((s, i) => (s.words ? ['words'] : s.whatif ? [s.whatif.how] : s.asks!.length === counts[i] ? s.asks! : Array.from({ length: counts[i]! }, (_, k) => `${s.asks![0]!}#${k}`)))
  const parts = shape.flatMap((section, i) =>
    keys[i]!.map((key, k): Part<N> => {
      const first = answer(sample, i, k)
      const pick = first.words || section.mode === 'choice'
      return {
        id: `${i}:${key}`,
        section: i,
        uses: section.uses,
        weight: section.level,
        unit: first.unit,
        ask: (n) => isolated([...happens(n, i), answer(n, i, k).ask].join('\n')),
        answer: (n) => shown(answer(n, i, k).value),
        hint: (n) => isolated(made(n).hints[i]!),
        solution: (n) => {
          const a = answer(n, i, k)
          const lines = written(a)
          // תשובה מעוגלת: השורה האחרונה נגמרת במספר שמצפים לו
          const last = lines.at(-1)!
          if (o.rounded && !a.words && shown(a.value) !== a.value) last.math = last.math!.replace(/= [^=]*$/, `= ${q(shown(a.value), a.unit)}`)
          return lines
        },
        found: (n) => {
          const a = answer(n, i, k)
          return a.words ? { text: a.words[a.value]! } : { text: `${a.label}:`, math: q(a.value, a.unit) }
        },
        scene: (n) => scene(n, i),
        ...(pick && {
          choices: (n: N): Choice[] => {
            const a = answer(n, i, k)
            if (a.words) return a.words.map((label, value) => ({ label, value }))
            const place = { ...made(n), index: i }
            return [a.value, ...wrongOptions(place, a, choiceSeed(i) + k)].sort((p, r) => p - r).map((value) => ({ value, label: showAnswer(value) }))
          },
        }),
        judge: (n, value): Verdict => {
          // המספר המעוגל שהאתר מציג מתקבל תמיד
          if (o.rounded && Math.abs(value - shown(answer(n, i, k).value)) < 1e-9) return { correct: true }
          const found = diagnose({ ...made(n), index: i }, answer(n, i, k), value, {}, 0.01)
          return found.kind === 'right' || found.kind === 'round' ? { correct: true } : { correct: false, explain: found.kind === 'unknown' ? null : found.student }
        },
      }
    }),
  )
  // כשמציגים אותה כשאלה אחת (חזרה יומית, מבחן), שואלים על המספר האחרון שלא תלוי בסעיף אחר
  const final = parts.findLast((p) => !p.choices && !shape[p.section!]!.whatif)!
  const at = final.section!
  /** רק השאלה האחרונה, כדי שלא ייכתב g שהיא לא צריכה */
  const alone = (n: N) => made(n).steps.slice(0, at + 1).map((step, i): Step => ({ ...step, words: undefined, asks: i === at ? [final.id.replace(/^\d+:|#\d+$/g, '')] : [] }))
  const source: Template = template<N>({
    id: o.id,
    difficulty: o.difficulty,
    numbers,
    text: (n) => [intro(n, alone(n)), ...Array.from({ length: at }, (_, i) => happens(n, i).map(isolated)).flat(), final.ask(n)].join('\n'),
    unit: final.unit,
    answer: final.answer,
    hint: final.hint,
    solution: (n) => {
      const lines: Line[] = parts.slice(0, parts.indexOf(final) + 1).filter((p) => !p.choices).flatMap((p) => p.solution(n))
      // התאוצה, למשל, מחושבת מחדש בכל סעיף. מספיק פעם אחת, והשורה האחרונה תמיד נשארת
      const same = (p: Line, r: Line) => p.text === r.text && p.math === r.math && !p.extra === !r.extra
      return lines.filter((line, i) => i === lines.length - 1 || !lines.slice(0, i).some((earlier) => same(earlier, line)))
    },
    // כל הסעיפים בזה אחר זה, בלי לחזור על אותה הדגמה
    scene: final.scene && ((n: N) => {
      const listed = grounds[o.id]
      // כל קטע על הקרקע שלו
      const all = Array.from({ length: at + 1 }, (_, i) => {
        const ground = Array.isArray(listed) ? listed[parts.findIndex((p) => p.section === i)] : null
        return ground ? withGround(scene(n, i), ground) : scene(n, i)
      })
      return inTurn(all.filter((s, i) => i === all.length - 1 || s.label !== all[i + 1]!.label || !sameState(n, i)))
    }),
    judge: final.judge,
  })
  return {
    subtopicId: o.subtopicId,
    template: source,
    mission: mission<N>({
      subtopicId: o.subtopicId,
      templateId: o.id,
      title: o.title ?? '',
      event: o.event ? [o.event] : [],
      bonus: o.bonus,
      chain,
      sections: { intro: (n) => intro(n), parts },
      win: o.win ?? '',
      fail: o.fail ?? '',
    }) as Mission,
  }
}
