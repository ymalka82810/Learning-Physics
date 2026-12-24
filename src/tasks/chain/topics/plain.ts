import { field, still } from '../line'
import { by, f, line, n, q, the } from '../say'
import type { AskDef, ChangeDef, Field, Moment, Name, State, Topic } from '../types'

/*
 * נושאים בלי תנועה: וקטורים, כוח שקול ויחידות. הסעיפים שואלים על המצב, או משנים אותו.
 */

const RAD = Math.PI / 180
const LETTERS = ['A', 'B', 'C', 'D']
const UNITS = ['N', 'm', 'm/s', 'm/s²']

/** cos 90° הוא 0, בלי שאריות של חישוב בינארי */
const dusted = (value: number) => (Math.abs(value) < 1e-12 ? 0 : value)
const partX = (s: State, i: number) => s[`r${i}`]! * dusted(Math.cos(s[`d${i}`]! * RAD))
const partY = (s: State, i: number) => s[`r${i}`]! * dusted(Math.sin(s[`d${i}`]! * RAD))
const live = (s: State) => [1, 2, 3, 4].filter((i) => !still(s[`r${i}`]!))
const direction = (x: number, y: number) => {
  const angle = Math.atan2(y, x) / RAD
  return angle < -1e-9 ? angle + 360 : Math.abs(angle)
}
const zero = (v: number) => Math.abs(v) < 1e-9

/** וקטורים כלליים, או כוחות שפועלים על גוף */
function arrows(forces: boolean): Topic {
  const what = forces ? 'הכוח השקול' : 'הווקטור השקול'
  const name = (i: number) => (forces ? `F${'₁₂₃₄'[i - 1]}` : LETTERS[i - 1]!)
  const one = (i: number) => (forces ? `הכוח ${name(i)}` : `הווקטור ${name(i)}`)
  const unit = (s: State) => (forces ? 'N' : UNITS[s.unit!]!)
  const sum = (s: State, axis: 'x' | 'y') => `${live(s).map((i) => n((axis === 'x' ? partX : partY)(s, i))).join(' + ') || '0'}`
  const parts = (m: Moment) => [
    line('מחברים את הרכיבים בציר x:', 'Rₓ', sum(m.before, 'x'), '', m.before.X!, unit(m.before)),
    line('ובציר y:', 'Ry', sum(m.before, 'y'), '', m.before.Y!, unit(m.before)),
  ]
  const size = (m: Moment) => line(`גודל ${what} לפי פיתגורס:`, 'R', '√(Rₓ² + Ry²)', `√(${n(m.before.X!)}² + ${n(m.before.Y!)}²)`, m.before.R!, unit(m.before))
  const turn = (x: number, y: number) => [
    ...(zero(x) ? [] : [{ text: 'הזווית לפי היחס בין הרכיבים:', math: `tan θ = ${n(y)} / ${n(x)}` }]),
    { text: 'שמים לב לרביע שבו הווקטור נמצא, ומודדים מהכיוון החיובי של ציר x נגד כיוון השעון:', math: `θ = ${q(direction(x, y), '°')}` },
  ]
  const NONE = `${what} הוא אפס, ולכן אין לו כיוון.`
  const R = 'השקול'
  const asks: AskDef[] = [
    { id: 'R', group: R, name: `גודל ${what}`, gender: 'm', label: () => `גודל ${what}`, ask: () => `מהו גודלו של ${what}?`, unit: (m) => unit(m.before), value: (m) => m.before.R!, how: (m) => [...parts(m), size(m)] },
    { id: 'dir', group: R, name: `כיוון ${what}`, gender: 'm', label: () => `הזווית של ${what} עם ציר x`, ask: () => `מהי הזווית בין ${what} לבין הכיוון החיובי של ציר x, נגד כיוון השעון?`, unit: '°', value: (m) => (zero(m.before.R!) ? NONE : direction(m.before.X!, m.before.Y!)), how: (m) => [...parts(m), ...turn(m.before.X!, m.before.Y!)] },
    ...(['x', 'y'] as const).map(
      (axis): AskDef => ({
        id: `R${axis}`,
        group: R,
        name: `רכיב ${axis} של השקול`,
        gender: 'm',
        label: () => `רכיב ${axis} של ${what}`,
        ask: () => `מהו רכיב ${axis} של ${what}?`,
        unit: (m) => unit(m.before),
        value: (m) => m.before[axis === 'x' ? 'X' : 'Y']!,
        how: (m) => [parts(m)[axis === 'x' ? 0 : 1]!],
      }),
    ),
    {
      id: 'eq',
      group: R,
      name: forces ? 'הכוח שיאזן את כולם' : 'כיוון הווקטור שיאפס את הסכום',
      gender: 'm',
      label: () => (forces ? 'גודל הכוח המאזן' : 'הזווית של הווקטור המאפס'),
      ask: (m) => (forces ? `מפעילים על ${the(m.names[0]!)} כוח נוסף, כך שהכוח השקול עליו מתאפס. מהו גודלו של הכוח הנוסף?` : 'מהי הזווית, נגד כיוון השעון מהכיוון החיובי של ציר x, של וקטור נוסף שיאפס את הסכום?'),
      unit: forces ? 'N' : '°',
      value: (m) => (forces ? m.before.R! : zero(m.before.R!) ? NONE : direction(-m.before.X!, -m.before.Y!)),
      how: (m) => [...parts(m), ...(forces ? [size(m), { text: 'הכוח המאזן שווה לשקול בגודלו, והפוך לו בכיוונו.' }] : [{ text: 'הווקטור המאפס הפוך בכיוונו לשקול.' }, ...turn(-m.before.X!, -m.before.Y!)])],
    },
    ...(forces ? [{ id: 'eqDir', group: R, name: 'כיוון הכוח המאזן', gender: 'm', label: () => 'הזווית של הכוח המאזן', ask: (m: Moment) => `מפעילים על ${the(m.names[0]!)} כוח נוסף, כך שהכוח השקול עליו מתאפס. מהי הזווית של הכוח הנוסף, נגד כיוון השעון מהכיוון החיובי של ציר x?`, unit: '°', value: (m: Moment) => (zero(m.before.R!) ? NONE : direction(-m.before.X!, -m.before.Y!)), how: (m: Moment) => [...parts(m), { text: 'הכוח המאזן הפוך בכיוונו לשקול.' }, ...turn(-m.before.X!, -m.before.Y!)] } as AskDef] : []),
    ...(forces
      ? [
          {
            id: 'a',
            group: 'תאוצה',
            name: 'גודל התאוצה',
            gender: 'm',
            label: () => 'גודל התאוצה',
            ask: (m: Moment) => `מהו גודל התאוצה של ${the(m.names[0]!)}?`,
            unit: 'm/s²',
            value: (m: Moment) => (m.before.m ? m.before.R! / m.before.m : 'לא כתבתם מסה. מוסיפים אותה בנתוני ההתחלה.'),
            how: (m: Moment) => [...parts(m), size(m), line('לפי החוק השני של ניוטון:', 'a', 'ΣF / m', `${n(m.before.R!)} / ${n(m.before.m!)}`, m.before.R! / m.before.m!, 'm/s²')],
          } as AskDef,
        ]
      : []),
    ...[1, 2, 3, 4].flatMap((i) =>
      (['x', 'y'] as const).map(
        (axis): AskDef => ({
          id: `${i}${axis}`,
          group: 'רכיבים',
          name: `רכיב ${axis} של ${name(i)}`,
          gender: 'm',
          label: () => `רכיב ${axis} של ${one(i)}`,
          ask: () => `מהו רכיב ${axis} של ${one(i)}?`,
          unit: (m) => unit(m.before),
          value: (m) => (still(m.before[`r${i}`]!) ? `${one(i)} לא מופיע בשאלה.` : (axis === 'x' ? partX : partY)(m.before, i)),
          how: (m) => [line(`רכיב ${axis}:`, `${name(i)}${axis === 'x' ? 'ₓ' : 'y'}`, `${name(i)} · ${axis === 'x' ? 'cos' : 'sin'} θ`, `${n(m.before[`r${i}`]!)} · ${axis === 'x' ? 'cos' : 'sin'} ${n(m.before[`d${i}`]!)}°`, (axis === 'x' ? partX : partY)(m.before, i), unit(m.before))],
        }),
      ),
    ),
  ]
  const pairs = (i: number, r: number, d: number): Field[] => [
    field(`r${i}`, `הגודל של ${name(i)}`, forces ? 'N' : '', r, { gender: 'm', min0: true, ...(i > 2 && { note: '0: לא קיים.' }) }),
    field(`d${i}`, `הזווית של ${name(i)}`, '°', d, { note: 'מהכיוון החיובי של ציר x, נגד כיוון השעון.' }),
  ]
  const changes: ChangeDef[] = [
    ...[1, 2, 3, 4].map(
      (i): ChangeDef => ({
        id: `set${i}`,
        name: () => `${one(i)} ${i > 2 ? 'נוסף או משתנה' : 'משתנה'}`,
        fields: pairs(i, 10, 90),
        text: (names, values) => {
          if (still(values[`r${i}`]!)) return `${one(i)} מוסר`
          const [size, turned] = [q(values[`r${i}`]!, forces ? 'N' : ''), q(values[`d${i}`]!, '°')]
          return forces ? `פועל על ${the(names[0]!)} ${one(i)}, שגודלו ${size} וכיוונו ${turned}, ושאר הכוחות אינם משתנים` : `גודלו של ${one(i)} הוא ${size}, וכיוונו ${turned}`
        },
        apply: (s, values) => Object.assign(s, values),
      }),
    ),
    {
      id: 'scale',
      name: () => `כל ${forces ? 'הכוחות' : 'הווקטורים'} גדלים או קטנים באותו יחס`,
      fields: [field('k', 'פי כמה', '', 2, { positive: true, note: '0.5: קטנים פי 2.' })],
      text: (_, { k }) => `גודלם של כל ${forces ? 'הכוחות' : 'הווקטורים'} משתנה פי ${f(k!)}`,
      apply: (s, { k }) => [1, 2, 3, 4].forEach((i) => (s[`r${i}`]! *= k!)),
    },
    ...(forces ? [{ id: 'm', name: () => 'המסה משתנה', fields: [field('m', 'המסה החדשה', 'kg', 5, { positive: true })], text: (names: Name[], { m }: Record<string, number>) => `מסת ${the(names[0]!)} משתנה ל־${q(m!, 'kg')}`, apply: (s: State, { m }: Record<string, number>) => void (s.m = m!) } as ChangeDef] : []),
  ]
  return {
    id: forces ? 'net' : 'vectors',
    group: forces ? 'כוחות' : 'וקטורים ויחידות',
    name: forces ? 'כוח שקול' : 'וקטורים',
    about: forces ? 'כמה כוחות בכיוונים שונים: שקול, רכיבים, שיווי משקל ותאוצה.' : 'רכיבים, חיבור, גודל וכיוון, עד ארבעה וקטורים.',
    story: forces ? 'כמה כוחות פועלים על גוף, במישור אחד.' : 'נתונים וקטורים במישור.',
    bodies: forces ? [{ label: 'על איזה גוף פועלים?', start: { text: 'גוף', gender: 'm' } }] : [],
    fields: [
      ...(forces ? [field('m', 'המסה', 'kg', 0, { min0: true, note: '0: לא נתונה.' })] : [field('unit', 'מה הווקטורים מתארים?', '', 1, { gender: 'm', pick: ['כוחות (N)', 'העתקים (m)', 'מהירויות (m/s)', 'תאוצות (m/s²)'] })]),
      ...pairs(1, 30, 0),
      ...pairs(2, 40, 90),
      ...pairs(3, 0, 0),
      ...pairs(4, 0, 0),
    ],
    check: (values) => (live(values).length ? null : `צריך לפחות ${forces ? 'כוח' : 'וקטור'} אחד.`),
    begin: ({ values }) => ({ t: 0, ...values }),
    derive: (s, _, use) => {
      const add = (part: typeof partX) => live(s).reduce((all, i) => all + part(s, i), 0)
      s.X = use('Rx', add(partX))
      s.Y = use('Ry', add(partY))
      s.R = use('R', Math.hypot(s.X, s.Y))
    },
    axes: [],
    changes,
    ends: [],
    asks,
    givens: ({ names, values }) => [
      ...(forces && values.m ? [`מסת ${the(names[0]!)} היא ${q(values.m, 'kg')}.`] : []),
      ...live(values).map((i) => `${one(i)}: גודלו ${q(values[`r${i}`]!, unit(values))}, וכיוונו ${q(values[`d${i}`]!, '°')}.`),
      'הזוויות נמדדות מהכיוון החיובי של ציר x, נגד כיוון השעון.',
    ],
    gravity: false,
    goes: () => '',
    recap: (_, s) => `גודל ${what} הוא ${q(s.R!, unit(s))}`,
  }
}

const LENGTH: [string, number][] = [['m', 1], ['km', 1000], ['cm', 0.01], ['mm', 0.001]]
const TIME: [string, number][] = [['s', 1], ['min', 60], ['h', 3600], ['ms', 0.001]]
const MASS: [string, number][] = [['kg', 1], ['g', 0.001], ['ton', 1000]]
const convert = (key: string, group: string, from: (s: State) => [string, number], value: (s: State) => number, [unit, size]: [string, number], word: string): AskDef => ({
  id: `${key}-${unit}`,
  group,
  name: `${word} ב־${unit}`,
  gender: 'm',
  label: () => `${word} ב־${unit}`,
  ask: () => (key === 'd' ? `מהו המרחק ב־${unit}?` : key === 'T' ? `מהו הזמן ב־${unit}?` : `מהי המסה ב־${unit}?`),
  unit,
  value: (m) => (value(m.before) ? (value(m.before) * from(m.before)[1]) / size : 'הנתון הזה לא מופיע בשאלה.'),
  how: (m) => {
    const [name, base] = from(m.before)
    const ratio = base / size
    return name === unit ? [{ text: 'הנתון כבר ביחידה הזאת.' }] : [line(ratio >= 1 ? `בכל ${name} יש ${f(ratio)} ${unit}, ולכן כופלים:` : `ב־${unit} אחד יש ${f(1 / ratio)} ${name}, ולכן מחלקים:`, word, ratio >= 1 ? `${n(value(m.before))} · ${f(ratio)}` : `${n(value(m.before))} / ${f(1 / ratio)}`, '', value(m.before) * ratio, unit)]
  },
})
const speed = (s: State) => (s.d! * LENGTH[s.du!]![1]) / (s.T! * TIME[s.tu!]![1])
const units: Topic = {
  id: 'units',
  group: 'וקטורים ויחידות',
  name: 'המרת יחידות ומהירות',
  about: 'מרחק, זמן ומסה ביחידות שונות, ומהירות ב־m/s וב־km/h.',
  story: 'רכב עובר דרך ישרה במהירות קבועה.',
  bodies: [{ label: 'איזה גוף נע?', start: { text: 'רכב', gender: 'm' } }],
  fields: [
    field('d', 'המרחק', '', 90, { gender: 'm', min0: true }),
    field('du', 'היחידה של המרחק', '', 1, { pick: LENGTH.map(([u]) => u) }),
    field('T', 'הזמן', '', 1, { gender: 'm', min0: true }),
    field('tu', 'היחידה של הזמן', '', 2, { pick: TIME.map(([u]) => u) }),
    field('m', 'המסה', '', 0, { min0: true, note: '0: לא נתונה.' }),
    field('mu', 'היחידה של המסה', '', 0, { pick: MASS.map(([u]) => u) }),
  ],
  check: ({ d, T, m }) => (d || T || m ? null : 'צריך לפחות נתון אחד.'),
  begin: ({ values }) => ({ t: 0, ...values }),
  derive: () => {},
  axes: [],
  changes: [
    { id: 'd', name: () => 'המרחק משתנה', fields: [field('d', 'המרחק החדש, באותה יחידה', '', 180, { positive: true, gender: 'm' })], text: (_, { d }) => `המרחק משתנה ל־${f(d!)}, באותה יחידה`, apply: (s, { d }) => void (s.d = d!) },
    { id: 'T', name: () => 'הזמן משתנה', fields: [field('T', 'הזמן החדש, באותה יחידה', '', 2, { positive: true, gender: 'm' })], text: (_, { T }) => `הזמן משתנה ל־${f(T!)}, באותה יחידה`, apply: (s, { T }) => void (s.T = T!) },
  ],
  ends: [],
  asks: [
    ...([['m/s', 1], ['km/h', 3.6]] as const).map(
      ([unit, k]): AskDef => ({
        id: unit === 'm/s' ? 'v' : 'vh',
        group: 'מהירות',
        name: `מהירות ב־${unit}`,
        gender: 'f',
        label: () => `המהירות ב־${unit}`,
        ask: (m) => `מהי מהירות ${the(m.names[0]!)} ב־${unit}?`,
        unit,
        value: (m) => (m.before.d && m.before.T ? speed(m.before) * k : 'למהירות צריך גם מרחק וגם זמן.'),
        how: (m) => {
          const [d, T] = [m.before.d! * LENGTH[m.before.du!]![1], m.before.T! * TIME[m.before.tu!]![1]]
          return [
            { text: 'קודם הופכים למטרים ולשניות:', math: `d = ${q(d, 'm')}` },
            { text: '', math: `t = ${q(T, 's')}` },
            line('המהירות היא המרחק חלקי הזמן:', 'v', 'd / t', `${n(d)} / ${n(T)}`, d / T, 'm/s'),
            ...(k === 1 ? [] : [line('כדי לעבור ל־km/h כופלים ב־3.6:', 'v', `${n(d / T)} · 3.6`, '', (d / T) * k, 'km/h')]),
          ]
        },
      }),
    ),
    ...LENGTH.map((u) => convert('d', 'מרחק', (s) => LENGTH[s.du!]!, (s) => s.d!, u, 'המרחק')),
    ...TIME.map((u) => convert('T', 'זמן', (s) => TIME[s.tu!]!, (s) => s.T!, u, 'הזמן')),
    ...MASS.map((u) => convert('m', 'מסה', (s) => MASS[s.mu!]!, (s) => s.m!, u, 'המסה')),
  ],
  givens: ({ names: [name], values: { d, du, T, tu, m, mu } }) => [
    ...(d ? [`${the(name!)} ${by(name!, 'עובר', 'עוברת', 'עוברים')} מרחק של ${q(d, LENGTH[du!]![0])}.`] : []),
    ...(T ? [`הזמן הוא ${q(T, TIME[tu!]![0])}.`] : []),
    ...(m ? [`מסת ${the(name!)} היא ${q(m, MASS[mu!]![0])}.`] : []),
  ],
  gravity: false,
  goes: () => '',
}

export const plainTopics: Topic[] = [arrows(false), units, arrows(true)]
