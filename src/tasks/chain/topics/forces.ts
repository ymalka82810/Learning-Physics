import type { Step as Line } from '../../../questions/types'
import { extra, quadratic, field, lineAsks, lineEnds, placed, speedChanges, startMotion, still, stopEvent, timeAsks, timeEnds, wholeAsks, type Axis } from '../line'
import { by, f, line, n, q, the } from '../say'
import { did, forceNow, forceThen, labelOf } from '../when'
import type { AskDef, ChangeDef, Moment, Name, State, Topic } from '../types'

const X: Axis = { x: 'x', v: 'v', a: 'a' }
const RAD = Math.PI / 180
const EPS = 1e-9
const dusted = (value: number) => (Math.abs(value) < 1e-12 ? 0 : value)
const cos = (s: State) => dusted(Math.cos((s.angle ?? 0) * RAD))
const sin = (s: State) => Math.sin((s.angle ?? 0) * RAD)
type Use = (key: string, value: number) => number

/*
 * חיכוך. push הוא סכום הכוחות לאורך המשטח בלי החיכוך.
 * במנוחה החיכוך סטטי ושווה לכוח שמנסה להזיז, עד הגבול. בתנועה הוא קינטי ונגד כיוון התנועה.
 */
function grip(push: number, N: number, v: number, mus: number, mu: number): { f: number; rest: boolean } {
  if (!still(v)) return { f: -Math.sign(v) * mu * N, rest: false }
  if (Math.abs(push) <= Math.max(mus, mu) * N + EPS) return { f: -push || 0, rest: true }
  return { f: -Math.sign(push) * mu * N, rest: false }
}
/** התלמיד כותב גודל. הכיוון נשאר */
const sized = (value: number, use: Use, key: string) => (Math.sign(value) || 1) * use(key, Math.abs(value)) || 0

/** חיכוך שעוצר את הגוף משנה את התאוצה, ולכן הקטע נגמר בעצירה. בלי חיכוך הגוף חוזר */
const frictionStop = (s: State, axis: Axis, names: Name[], rough: boolean) => (rough || s.turn === 0 ? stopEvent(s, axis, names) : null)

const roughness = (more = ''): [ReturnType<typeof field>, ReturnType<typeof field>] => [
  field('mus', `מקדם החיכוך הסטטי${more} (כשהגוף במנוחה)`, '', 0.3, { min0: true, gender: 'm' }),
  field('mu', `מקדם החיכוך הקינטי${more} (כשהגוף זז)`, '', 0.2, { min0: true, gender: 'm', note: '0 בשניהם: משטח חלק.' }),
]
const surface = (between: string, mus: number, mu: number) =>
  mus || mu ? [`מקדם החיכוך הסטטי ${between} הוא\u00a0${f(mus)}, והקינטי\u00a0${f(mu)}.`] : [`אין חיכוך ${between}.`]
const mass = (name: Name, m: number) => `מסת ${the(name)} היא ${q(m, 'kg')}.`
const masses = (one: Name, m1: number, two: Name, m2: number) => `${mass(one, m1).slice(0, -1)}, ו${mass(two, m2)}`

const setKey = (key: string, name: string, of: string, unit: string, start: number, text: (value: string, names: Name[], number: number, was?: State) => string, when: (value: string, names: Name[], number: number, was?: State) => string, more = {}): ChangeDef => ({
  id: key,
  name: () => name,
  fields: [field(key, of, unit, start, more)],
  text: (names, values, was) => text(q(values[key]!, unit), names, values[key]!, was),
  when: (names, values, was) => when(q(values[key]!, unit), names, values[key]!, was),
  apply: (s, values) => void (s[key] = values[key]!),
})
const changeSurface = (who = 0): ChangeDef => ({
  id: 'surface',
  name: () => 'המשטח משתנה (חיכוך אחר)',
  fields: roughness(),
  text: (names, { mus, mu }) => `${the(names[who]!)} ${by(names[who]!, 'עובר', 'עוברת', 'עוברים')} למשטח ${mus || mu ? `שמקדם החיכוך הסטטי בו הוא\u00a0${f(mus!)} והקינטי\u00a0${f(mu!)}` : 'חלק'}`,
  when: (names, { mus, mu }) => `${did(names, who, 'עבר', 'עברה', 'עברו')} למשטח ${mus || mu ? 'החדש' : 'החלק'}`,
  apply: (s, values) => Object.assign(s, values),
})
const changeMass = (key = 'm', who = 0, alone = true): ChangeDef => ({
  id: key,
  name: (names) => (alone ? 'המסה משתנה' : `המסה של ${the(names[who]!)} משתנה`),
  fields: [field(key, 'המסה החדשה', 'kg', 5, { positive: true })],
  text: (names, values) => `מסת ${the(names[who]!)} משתנה ל־${q(values[key]!, 'kg')}`,
  when: (names, values) => `שמסת ${the(names[who]!)} השתנתה ל־${q(values[key]!, 'kg')}`,
  apply: (s, values) => void (s[key] = values[key]!),
})

/** תשובה שהיא גודל של כוח, מתוך מה שחושב במצב */
const force = (id: string, name: string, ask: (m: Moment) => string, value: (m: Moment) => number | string, how: (m: Moment) => Line[], more: Partial<AskDef> = {}): AskDef => ({
  id,
  group: 'כוחות',
  name,
  gender: 'm',
  label: () => name,
  ask,
  unit: 'N',
  value,
  how,
  bare: true,
  ...more,
})
const weight = (key = 'm', who = 0, prefix = '') =>
  force(`${prefix}W`, `כוח הכובד${prefix ? ` (גוף ${prefix})` : ''}`, (m) => `מהו גודלו של כוח הכובד הפועל על ${the(m.names[who]!)} בקטע זה?`, (m) => m.before[key]! * m.g, (m) => [line('כוח הכובד:', 'W', 'm · g', `${n(m.before[key]!)} · ${n(m.g)}`, m.before[key]! * m.g, 'N')], prefix ? { label: (m) => `כוח הכובד על ${the(m.names[who]!)}` } : {})

const kind = (m: Moment, rest = 'rest') => (m.before[rest] ? 'הסטטי' : 'הקינטי')
/** גודל החיכוך, עם השם הנכון: סטטי או קינטי */
const friction = (how: (m: Moment) => Line[], more: { id?: string; f?: string; rest?: string; name?: string; where?: string; mus?: string; mu?: string } = {}): AskDef => {
  const { id = 'f', f: key = 'f', rest = 'rest', name = 'כוח החיכוך', where = '', mus = 'mus', mu = 'mu' } = more
  return force(id, name, (m) => `מהו גודלו של כוח החיכוך ${kind(m, rest)}${where} בקטע זה?`, (m) => (m.before[mus] || m.before[mu] ? Math.abs(m.before[key]!) : 'המשטח חלק, ולכן אין כוח חיכוך.'), how, { label: (m) => `כוח החיכוך ${kind(m, rest)}${where}` })
}
/** למה אי אפשר לשאול כמה: אם התלמיד צריך להבין אם הגוף זז, השם מגלה */
const marksOf = (list: [string, boolean][]) => list.reduce((sum, [, on], i) => sum + (on ? 2 ** i : 0), 0)
const which = (list: (m: Moment) => [string, boolean][], who = 0): AskDef => ({
  id: 'which',
  group: 'כוחות',
  name: 'אילו כוחות פועלים (סימון מרשימה)',
  gender: 'm',
  label: () => 'הכוחות שפועלים',
  ask: (m) => `אילו כוחות פועלים על ${the(m.names[who]!)} בקטע זה? סמנו את כולם.`,
  unit: '',
  value: (m) => marksOf(list(m)),
  marks: (m) => list(m).map(([text]) => text),
  how: (m) => [{ text: `פועלים: ${list(m).filter(([, on]) => on).map(([text]) => text).join(', ')}.` }],
  bare: true,
})

/** ״האם הארגז יזוז?״. האתר משווה בין הכוח לחיכוך הסטטי המרבי, וגם ״לא״ היא תשובה */
const subject = (m: Moment) => (m.names.length > 1 ? 'הגופים' : the(m.names[0]!))
const will = (m: Moment, one: string, she: string, many: string) => (m.names.length > 1 ? many : by(m.names[0]!, one, she, many))
const stayed = (m: Moment) => ['a', 'a1', 'a2'].every((key) => still(m.before[key] ?? 0))
const moves: AskDef = {
  id: 'moves',
  group: 'האם זז',
  name: 'האם הגוף יזוז? (כן או לא)',
  gender: 'm',
  label: (m) => `האם ${subject(m)} ${will(m, 'יזוז', 'תזוז', 'יזוזו')}`,
  ask: (m) => `האם ${subject(m)} ${will(m, 'יזוז', 'תזוז', 'יזוזו')}?`,
  unit: '',
  words: ['כן', 'לא'],
  value: (m) => (['v', 'v1', 'v2'].every((key) => still(m.before[key] ?? 0)) ? (stayed(m) ? 1 : 0) : 'הגוף כבר נע בתחילת הסעיף, ולכן אין טעם לשאול אם הוא יזוז.'),
  how: (m) => [{ text: stayed(m) ? `התאוצה היא אפס, ולכן ${subject(m)} לא ${will(m, 'יזוז', 'תזוז', 'יזוזו')}.` : `יש תאוצה, ולכן ${subject(m)} ${will(m, 'יזוז', 'תזוז', 'יזוזו')}.` }],
}

/** איך מוצאים את החיכוך והתאוצה: האם זז, איזה חיכוך, והחוק השני */
function gripHow(o: { push: number; N: number; v: number; mus: number; mu: number; m: number; f: number; a: number; rest: boolean; M?: string }): Line[] {
  const M = o.M ?? 'm'
  const limit = Math.max(o.mus, o.mu) * o.N
  const lines: Line[] = []
  if (o.mus || o.mu) {
    if (still(o.v)) lines.push(line('הגוף במנוחה, ולכן משווים לחיכוך הסטטי המרבי:', 'fₛ max', 'μₛ · N', `${f(Math.max(o.mus, o.mu))} · ${n(o.N)}`, limit, 'N'))
    if (o.rest) return [...lines, { text: `הכוח שמנסה להזיז הוא ${q(Math.abs(o.push), 'N')}, והוא לא גדול מהמרבי. לכן הגוף נשאר במנוחה, והחיכוך הסטטי שווה לכוח הזה.`, math: `fₛ = ${q(Math.abs(o.push), 'N')}` }, { text: 'התאוצה:', math: `a = ${q(0, 'm/s²')}` }]
    if (still(o.v)) lines.push({ text: `הכוח שמנסה להזיז, ${q(Math.abs(o.push), 'N')}, גדול ממנו. לכן הגוף זז, והחיכוך קינטי.` })
    lines.push(line('החיכוך הקינטי:', 'fₖ', 'μₖ · N', `${f(o.mu)} · ${n(o.N)}`, Math.abs(o.f), 'N'))
  } else if (o.rest) return [{ text: 'הכוחות מתאזנים, ולכן אין תאוצה.', math: `a = ${q(0, 'm/s²')}` }]
  lines.push(line('לפי החוק השני של ניוטון:', 'a', `ΣF / ${M}`, `(${n(o.push)}${o.f ? ` ${o.f < 0 ? '−' : '+'} ${f(Math.abs(o.f))}` : ''}) / ${n(o.m)}`, o.a, 'm/s²'))
  return lines
}

const net: AskDef = force('sum', 'הכוח השקול', (m) => `מהו גודלו של הכוח השקול הפועל על ${the(m.names[0]!)} בקטע זה?`, (m) => Math.abs(m.before.m! * m.before.a!), (m) => [line('לפי החוק השני של ניוטון:', 'ΣF', 'm · a', `${n(m.before.m!)} · ${n(m.before.a!)}`, Math.abs(m.before.m! * m.before.a!), 'N')], { bare: false })
const motionAsks = [...timeAsks, ...lineAsks(X), ...wholeAsks()]
const goes = (names: Name[], first: boolean, s: State) =>
  s.rest ? `${the(names[0]!)} ${by(names[0]!, 'נשאר', 'נשארת', 'נשארים')} במנוחה` : `${the(names[0]!)} ${first ? by(names[0]!, 'נע', 'נעה', 'נעים') : `${still(s.v!) ? by(names[0]!, 'מתחיל', 'מתחילה', 'מתחילים') : by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`}`

/* ---------- משטח אופקי ---------- */
/** כשפועלים שני כוחות, כל אחד נקרא לפי הגודל שלו */
const force1 = (was: State) => `הכוח של ${q(Math.abs(was.F!), 'N')}`
const crate: Name = { text: 'ארגז', gender: 'm' }
const pushOf = (s: State) => s.F! * cos(s) - s.B!
const normalHow = (m: Moment | { before: State; g: number }) => {
  const s = m.before
  return s.angle && s.F
    ? line('הכוח הנורמלי, לפי שיווי משקל בציר האנכי:', 'N', 'm · g − F · sin θ', `${n(s.m!)} · ${n(m.g)} − ${n(s.F)} · sin ${n(s.angle)}°`, s.N!, 'N')
    : line('הכוח הנורמלי, לפי שיווי משקל בציר האנכי:', 'N', 'm · g', `${n(s.m!)} · ${n(m.g)}`, s.N!, 'N')
}
const flatHow = (s: State, g: number): Line[] => [
  ...(s.mus || s.mu ? [normalHow({ before: s, g })] : []),
  ...((s.angle && s.F) || s.B ? [line('סכום הכוחות לאורך המשטח, בלי החיכוך:', 'F', `${s.angle ? 'F · cos θ' : 'F'}${s.B ? ' − F₂' : ''}`, `${n(s.F!)}${s.angle ? ` · cos ${n(s.angle)}°` : ''}${s.B ? ` − ${n(s.B)}` : ''}`, pushOf(s), 'N')] : []),
  ...gripHow({ push: pushOf(s), N: s.N!, v: s.v!, mus: s.mus!, mu: s.mu!, m: s.m!, f: s.f!, a: s.a!, rest: !!s.rest }),
]
const flat: Topic = {
  id: 'force',
  group: 'כוחות',
  name: 'כוחות על משטח אופקי',
  about: 'כוח אופקי או בזווית, מסה וחיכוך. מהכוחות יוצאת התאוצה, וממנה התנועה.',
  story: 'ארגז מונח על משטח אופקי.',
  bodies: [{ label: 'על איזה גוף פועלים?', start: crate }],
  fields: [
    field('m', 'המסה', 'kg', 10, { positive: true }),
    field('F', 'הכוח', 'N', 40, { gender: 'm', note: 'מינוס: בכיוון השלילי.' }),
    field('angle', 'זווית הכוח מעל האופק', '°', 0, { note: '0: כוח אופקי. מינוס: דוחף כלפי מטה.' }),
    field('B', 'כוח נגדי, בכיוון ההפוך', 'N', 0, { min0: true, gender: 'm', note: '0: אין.' }),
    ...roughness(),
    field('v0', 'המהירות ההתחלתית', 'm/s', 0, { state: 'v', note: '0: במנוחה.' }),
    field('x0', 'המיקום ההתחלתי', 'm', 0, { state: 'x', gender: 'm' }),
  ],
  check: ({ angle }) => (Math.abs(angle!) > 90 ? 'הזווית צריכה להיות בין −90° ל־90°.' : null),
  begin: ({ values: { m, F, angle, B, mus, mu, v0, x0 } }) => ({ t: 0, x: x0!, v: v0!, a: 0, from: x0!, path: 0, m: m!, F: F!, angle: angle!, B: B!, mus: mus!, mu: mu! }),
  derive: (s, g, use) => {
    s.N = use('N', s.m! * g - s.F! * sin(s))
    const { f, rest } = grip(pushOf(s), s.N, s.v!, s.mus!, s.mu!)
    s.f = sized(f, use, 'f')
    s.rest = rest ? 1 : 0
    s.a = use('a', rest ? 0 : (pushOf(s) + s.f) / s.m!)
  },
  sane: (s) => (s.N! < -EPS ? `הרכיב האנכי של הכוח גדול ממשקל הגוף, ולכן הגוף מתרומם מהמשטח. הקטינו את הכוח או את הזווית.` : null),
  axes: [['x', 'v', 'a']],
  event: (s, names) => frictionStop(s, X, names, !!s.mu),
  changes: [
    setKey('F', 'גודל הכוח משתנה', 'הכוח החדש', 'N', 60, (_, __, F, was) => (was?.B ? (F ? forceNow(force1(was), F) : `${force1(was)} מפסיק לפעול, והכוח של ${q(was.B, 'N')} ממשיך לפעול`) : forceNow('הכוח', F)), (_, __, F, was) => forceThen(was?.B ? force1(was) : 'הכוח', F), { gender: 'm', note: '0: הכוח מפסיק לפעול.' }),
    setKey('angle', 'כיוון הכוח משתנה', 'הזווית החדשה מעל האופק', '°', 30, (value) => `כיוון הכוח משתנה לזווית של ${value} מעל האופק`, (value) => `שכיוון הכוח השתנה לזווית של ${value}`),
    changeSurface(),
    changeMass(),
    setKey('B', 'כוח נגדי מתחיל לפעול או משתנה', 'הכוח הנגדי', 'N', 10, (value, _, B, was) => (B ? `מתחיל לפעול כוח נגדי שגודלו ${value}` : was?.B && was.F ? `הכוח של ${q(was.B, 'N')} מפסיק לפעול, והכוח של ${q(Math.abs(was.F), 'N')} ממשיך לפעול` : 'הכוח הנגדי מפסיק לפעול'), (_, __, B, was) => (B ? 'שהחל לפעול הכוח הנגדי' : was?.B && was.F ? `שהכוח של ${q(was.B, 'N')} הפסיק לפעול` : 'שהכוח הנגדי הפסיק לפעול'), { gender: 'm', min0: true }),
  ],
  ends: lineEnds(X),
  asks: [
    moves,
    ...motionAsks,
    net,
    force('N', 'הכוח הנורמלי', (m) => `מהו גודלו של הכוח הנורמלי הפועל על ${the(m.names[0]!)} בקטע זה?`, (m) => m.before.N!, (m) => [normalHow(m)]),
    weight(),
    friction((m) => flatHow(m.before, m.g).slice(0, -1)),
    force('fmax', 'החיכוך הסטטי המרבי', () => 'מהו גודלו המרבי של כוח החיכוך הסטטי בקטע זה?', (m) => m.before.mus! * m.before.N!, (m) => [normalHow(m), line('החיכוך הסטטי המרבי:', 'fₛ max', 'μₛ · N', `${f(m.before.mus!)} · ${n(m.before.N!)}`, m.before.mus! * m.before.N!, 'N')]),
    which((m) => [
      ['כוח הכובד', true],
      ['הכוח הנורמלי', m.before.N! > EPS],
      ['הכוח F', !still(m.before.F!)],
      ['חיכוך סטטי', !!m.before.rest && !still(m.before.f!)],
      ['חיכוך קינטי', !m.before.rest && !still(m.before.f!)],
      ['כוח בכיוון התנועה, שנשאר מהדחיפה', false],
    ]),
  ],
  // משפטים מחוברים, כמו בבגרות, ולא משפט קצר לכל נתון
  givens: ({ names: [name], values: { m, F, angle, B, mus, mu, v0, x0 } }) => {
    const rough = !!(mus || mu)
    const it = by(name!, 'הוא', 'היא', 'הם')
    const onIt = by(name!, 'עליו', 'עליה', 'עליהם')
    const smooth = by(name!, 'בינו', 'בינה', 'בינם')
    const speed = by(name!, 'מהירותו', 'מהירותה', 'מהירותם')
    const tilt = angle ? ` בזווית ${q(Math.abs(angle), '°')} ${angle > 0 ? 'מעל האופק' : 'מתחת לאופק'}` : ''
    const main = `כוח${angle ? '' : ' אופקי'} שגודלו ${q(F!, 'N')}${tilt}`
    const acting =
      F && B && !angle
        ? `פועלים ${onIt} שני כוחות אופקיים בכיוונים מנוגדים: ${q(F, 'N')} ו־${q(B, 'N')}`
        : F && B
        ? `פועלים ${onIt} שני כוחות בכיוונים מנוגדים: ${main}, וכוח אופקי שגודלו ${q(B, 'N')}`
        : F
          ? `פועל ${onIt} ${main}`
          : B
            ? `פועל ${onIt} כוח אופקי שגודלו ${q(B, 'N')}, בכיוון השלילי`
            : `לא פועל ${onIt} כוח אופקי`
    const moving = v0 ? `${speed} ההתחלתית היא ${q(v0, 'm/s')}` : `${it} ${by(name!, 'נמצא', 'נמצאת', 'נמצאים')} במנוחה`
    return [
      `${mass(name!, m!).slice(0, -1)}${rough ? '.' : `, ואין חיכוך ${smooth} לבין המשטח.`}`,
      ...(rough ? surface(`בין ${the(name!)} למשטח`, mus!, mu!) : []),
      `${moving}, ו${acting}.`,
      ...(x0 ? [`המיקום ההתחלתי הוא x₀ = ${q(x0, 'm')}.`] : []),
    ]
  },
  how: flatHow,
  gravity: true,
  goes,
}

/* ---------- מעלית ---------- */
const LIFT: Axis = { x: 'x', v: 'v', a: 'a', who: 1 }
const lift: Topic = {
  id: 'lift',
  group: 'כוחות',
  name: 'מעלית',
  about: 'מה מראים המאזניים כשהמעלית מאיצה, מאטה, נעה במהירות קבועה או נופלת.',
  story: 'אדם עומד על מאזניים בתוך מעלית. הכיוון החיובי הוא כלפי מעלה.',
  bodies: [
    { label: 'מי נמצא במעלית?', start: { text: 'אדם', gender: 'm' } },
    { label: 'במה הוא נמצא?', start: { text: 'מעלית', gender: 'f' } },
  ],
  fields: [
    field('m', 'המסה', 'kg', 70, { positive: true }),
    field('a', 'תאוצת המעלית', 'm/s²', 2, { note: 'מינוס: כלפי מטה. 0: מהירות קבועה או מנוחה.' }),
    field('v0', 'מהירות המעלית', 'm/s', 0, { state: 'v', note: 'מינוס: יורדת.' }),
  ],
  begin: ({ values: { m, a, v0 } }) => ({ t: 0, x: 0, v: v0!, a: a!, from: 0, path: 0, m: m! }),
  derive: (s, g, use) => {
    s.a = use('a', s.cut ? -g : s.a!)
    s.N = use('N', s.m! * (g + s.a))
  },
  sane: (s) => (s.N! < -1e-6 ? 'תאוצה כזו כלפי מטה גדולה מתאוצת הנפילה, והאדם היה מתנתק מהרצפה. בחרו תאוצה קטנה מ־g.' : null),
  axes: [['x', 'v', 'a']],
  event: (s, names) => stopEvent(s, LIFT, names),
  changes: [
    ...speedChanges(LIFT),
    {
      id: 'cut',
      name: () => 'הכבל נקרע',
      fields: [],
      text: (names) => `הכבל של ${the(names[1]!)} נקרע`,
      when: () => 'שהכבל נקרע',
      apply: (s) => Object.assign(s, { cut: 1, turn: 1 }),
      allowed: (s) => (s.cut ? 'הכבל כבר נקרע.' : null),
    },
  ],
  ends: lineEnds(LIFT),
  asks: [
    ...timeAsks,
    ...lineAsks(LIFT),
    ...wholeAsks(1),
    force('N', 'הכוח הנורמלי (קריאת המאזניים)', (m) => `מהו גודלו של הכוח הנורמלי הפועל על ${the(m.names[0]!)} בקטע זה?`, (m) => Math.abs(m.before.N!), (m) => [{ text: `על ${the(m.names[0]!)} פועלים הנורמלי למעלה וכוח הכובד למטה:`, math: 'N − m · g = m · a' }, line('ולכן:', 'N', 'm · (g + a)', `${n(m.before.m!)} · (${n(m.g)} + ${n(m.before.a!)})`, Math.abs(m.before.N!), 'N')], { label: () => 'הכוח הנורמלי', bare: false }),
    weight(),
    { ...net, label: () => 'הכוח השקול' },
  ],
  givens: ({ names: [who, box], values: { m, a, v0 } }) => [mass(who!, m!), ...startMotion(box!, v0!, a!)],
  gravity: true,
  goes: ([, box], first, s) => (still(s.v!) && still(s.a!) ? `${the(box!)} ${by(box!, 'נשאר', 'נשארת', 'נשארים')} במנוחה` : `${the(box!)} ${first ? by(box!, 'נע', 'נעה', 'נעים') : still(s.v!) ? `${by(box!, 'מתחיל', 'מתחילה', 'מתחילים')} לנוע` : `${by(box!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`}`),
  recap: ([, box], s) => `${by(box!, 'מהירותו', 'מהירותה', 'מהירותם')} של ${the(box!)} היא ${q(s.v!, 'm/s')}`,
}
lift.changes.forEach((change) => {
  if (change.id === 'cut') return
  const { allowed } = change
  change.allowed = (s, values) => (s.cut ? 'הכבל נקרע, והמעלית נופלת חופשית.' : (allowed?.(s, values) ?? null))
})

/* ---------- מישור משופע ---------- */
const downhill = (s: State, g: number) => s.m! * g * sin(s) - s.F!
const slopeNormal = (m: { before: State; g: number }) => (m.before.angle ? line('הכוח הנורמלי, בציר הניצב למישור:', 'N', 'm · g · cos θ', `${n(m.before.m!)} · ${n(m.g)} · cos ${f(m.before.angle)}°`, m.before.N!, 'N') : line('הכוח הנורמלי:', 'N', 'm · g', `${n(m.before.m!)} · ${n(m.g)}`, m.before.N!, 'N'))
const slopeHow = (s: State, g: number): Line[] => [
  ...(s.angle ? [line('רכיב כוח הכובד לאורך המישור:', 'Wₓ', 'm · g · sin θ', `${n(s.m!)} · ${n(g)} · sin ${f(s.angle)}°`, s.m! * g * sin(s), 'N')] : []),
  ...(s.F ? [line('פחות הכוח שפועל במעלה המישור:', 'F', 'Wₓ − F', `${n(s.m! * g * sin(s))} − ${n(s.F)}`, downhill(s, g), 'N')] : []),
  ...(s.mus || s.mu ? [slopeNormal({ before: s, g })] : []),
  ...gripHow({ push: downhill(s, g), N: s.N!, v: s.v!, mus: s.mus!, mu: s.mu!, m: s.m!, f: s.f!, a: s.a!, rest: !!s.rest }),
]
const along = (m: Moment) => m.before.m! * m.g * sin(m.before)
const needs = (id: string, name: string, ask: (m: Moment) => string, sign: 1 | -1, key: 'mus' | 'mu'): AskDef =>
  force(id, name, ask, (m) => Math.max(0, along(m) + sign * m.before[key]! * m.before.N!), (m) => [
    line('רכיב כוח הכובד לאורך המישור:', 'Wₓ', 'm · g · sin θ', `${n(m.before.m!)} · ${n(m.g)} · sin ${f(m.before.angle!)}°`, along(m), 'N'),
    slopeNormal(m),
    line(sign > 0 ? 'החיכוך פועל במורד המישור, ולכן:' : 'החיכוך עוזר להחזיק, ולכן:', 'F', `Wₓ ${sign > 0 ? '+' : '−'} ${key === 'mu' ? 'μₖ' : 'μₛ'} · N`, `${n(along(m))} ${sign > 0 ? '+' : '−'} ${f(m.before[key]!)} · ${n(m.before.N!)}`, Math.max(0, along(m) + sign * m.before[key]! * m.before.N!), 'N'),
  ])
const slope: Topic = {
  id: 'slope',
  group: 'כוחות',
  name: 'מישור משופע',
  about: 'החלקה במורד, דחיפה במעלה, רכיבי המשקל וחיכוך. אפשר להמשיך למשטח אופקי.',
  story: 'ארגז נמצא על מישור משופע. הכיוון החיובי הוא במורד המישור.',
  bodies: [{ label: 'איזה גוף על המישור?', start: crate }],
  fields: [
    field('m', 'המסה', 'kg', 10, { positive: true }),
    field('angle', 'זווית המישור', '°', 30, { min0: true }),
    ...roughness(),
    field('F', 'כוח במעלה המישור', 'N', 0, { gender: 'm', note: '0: אין. מינוס: דוחף במורד.' }),
    field('v0', 'המהירות ההתחלתית', 'm/s', 0, { state: 'v', note: 'חיובית: במורד. מינוס: במעלה.' }),
  ],
  check: ({ angle }) => (angle! >= 90 ? 'זווית המישור צריכה להיות קטנה מ־90°.' : null),
  begin: ({ values: { m, angle, mus, mu, F, v0 } }) => ({ t: 0, x: 0, v: v0!, a: 0, from: 0, path: 0, m: m!, angle: angle!, mus: mus!, mu: mu!, F: F! }),
  derive: (s, g, use) => {
    s.N = use('N', s.m! * g * cos(s))
    const { f, rest } = grip(downhill(s, g), s.N, s.v!, s.mus!, s.mu!)
    s.f = sized(f, use, 'f')
    s.rest = rest ? 1 : 0
    s.a = use('a', rest ? 0 : (downhill(s, g) + s.f) / s.m!)
  },
  axes: [['x', 'v', 'a']],
  event: (s, names) => frictionStop(s, X, names, !!s.mu),
  changes: [
    setKey('F', 'הכוח משתנה, מתחיל או מפסיק', 'הכוח במעלה המישור', 'N', 60, (_, __, F) => forceNow('הכוח במעלה המישור', F), (_, __, F) => forceThen('הכוח במעלה המישור', F), { gender: 'm', note: '0: הכוח מפסיק לפעול.' }),
    changeSurface(),
    setKey('angle', 'זווית המישור משתנה', 'הזווית החדשה', '°', 45, (value) => `זווית המישור משתנה ל־${value}`, (value) => `שזווית המישור השתנתה ל־${value}`, { min0: true }),
    changeMass(),
    {
      id: 'flat',
      name: (names) => `${by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} למשטח אופקי`,
      fields: roughness(),
      text: (names, { mus, mu }) => `${the(names[0]!)} ${by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} למשטח אופקי ${mus || mu ? `שמקדם החיכוך הסטטי בו הוא\u00a0${f(mus!)} והקינטי\u00a0${f(mu!)}` : 'חלק'}`,
      when: (names) => `${did(names, 0, 'הגיע', 'הגיעה', 'הגיעו')} למשטח האופקי`,
      allowed: (s) => (s.v! < -EPS ? 'הגוף נע במעלה המישור, ולכן לא יגיע למשטח שבתחתית.' : null),
      apply: (s, values) => Object.assign(s, values, { angle: 0, F: 0 }),
    },
  ],
  ends: lineEnds(X),
  asks: [
    moves,
    ...motionAsks,
    net,
    force('N', 'הכוח הנורמלי', (m) => `מהו גודלו של הכוח הנורמלי הפועל על ${the(m.names[0]!)} בקטע זה?`, (m) => m.before.N!, (m) => [slopeNormal(m)]),
    weight(),
    force('Wx', 'רכיב הכובד לאורך המישור', () => 'מהו גודלו של רכיב כוח הכובד לאורך המישור בקטע זה?', along, (m) => [line('רכיב כוח הכובד לאורך המישור:', 'Wₓ', 'm · g · sin θ', `${n(m.before.m!)} · ${n(m.g)} · sin ${f(m.before.angle!)}°`, along(m), 'N')]),
    force('Wy', 'רכיב הכובד הניצב למישור', () => 'מהו גודלו של רכיב כוח הכובד הניצב למישור בקטע זה?', (m) => m.before.m! * m.g * cos(m.before), (m) => [line('רכיב כוח הכובד הניצב למישור:', 'Wy', 'm · g · cos θ', `${n(m.before.m!)} · ${n(m.g)} · cos ${f(m.before.angle!)}°`, m.before.m! * m.g * cos(m.before), 'N')]),
    friction((m) => slopeHow(m.before, m.g).slice(0, -1)),
    needs('hold', 'הכוח המזערי שמחזיק את הגוף במנוחה', (m) => `מהו הכוח המזערי, במעלה המישור, שיחזיק את ${the(m.names[0]!)} במנוחה?`, -1, 'mus'),
    needs('pull', 'הכוח שמעלה את הגוף במהירות קבועה', (m) => `איזה כוח, במעלה המישור, דרוש כדי להעלות את ${the(m.names[0]!)} במהירות קבועה?`, 1, 'mu'),
    which((m) => [
      ['כוח הכובד', true],
      ['הכוח הנורמלי', true],
      ['הכוח F', !still(m.before.F!)],
      ['חיכוך סטטי', !!m.before.rest && !still(m.before.f!)],
      ['חיכוך קינטי', !m.before.rest && !still(m.before.f!)],
      ['כוח החלקה, בנוסף לכובד', false],
    ]),
  ],
  givens: ({ names: [name], values: { m, angle, mus, mu, F, v0 } }) => [
    mass(name!, m!),
    `זווית המישור מעל האופק היא ${q(angle!, '°')}.`,
    ...surface(`בין ${the(name!)} למישור`, mus!, mu!),
    ...(F ? [`כוח שגודלו ${q(Math.abs(F), 'N')} פועל על ${the(name!)} ב${F > 0 ? 'מעלה' : 'מורד'} המישור.`] : []),
    v0 ? `המהירות ההתחלתית היא ${q(Math.abs(v0), 'm/s')} ב${v0 < 0 ? 'מעלה' : 'מורד'} המישור.` : `${the(name!)} ${by(name!, 'משוחרר', 'משוחררת', 'משוחררים')} ממנוחה.`,
  ],
  how: slopeHow,
  gravity: true,
  goes,
}

/* ---------- שני גופים וחוט ---------- */
const ROPE2: Axis = { x: 'x2', v: 'v2', a: 'a2', who: 1 }
/** הגוף האחורי מאט אחרי הניתוק ונעצר לפני סוף הקטע */
const slideTime = (s: State, dt: number) => (s.a2! * s.v2! < -EPS ? Math.min(dt, -s.v2! / s.a2!) : dt)
const total = (s: State) => s.m1! + s.m2!
const totalMass = (s: State) => extra([line('המסה של שני הגופים יחד:', 'm', 'm₁ + m₂', `${n(s.m1!)} + ${n(s.m2!)}`, total(s), 'kg')])
const ropeHow = (s: State, g: number): Line[] => {
  if (s.cut) return gripHow({ push: s.F!, N: s.m1! * g, v: s.v!, mus: s.mus!, mu: s.mu!, m: s.m1!, f: s.f!, a: s.a!, rest: !!s.rest, M: 'm₁' })
  return [
    { text: 'החוט מתוח, ולכן לשני הגופים אותה תאוצה. מתייחסים אליהם כאל גוף אחד:', math: `m = ${n(s.m1!)} + ${n(s.m2!)} = ${q(total(s), 'kg')}` },
    ...gripHow({ push: s.F!, N: total(s) * g, v: s.v!, mus: s.mus!, mu: s.mu!, m: total(s), f: s.f!, a: s.a!, rest: !!s.rest }),
  ]
}
const two = (asks: AskDef[], i: number) => asks.map((ask) => ({ ...ask, name: `${ask.name} (גוף ${i + 1})`, label: (m: Moment) => labelOf(ask.label(m), m.names[i]!) }))
const NO_ROPE = 'החוט לא מתוח, ולכן אין בו מתיחות.'
const rope: Topic = {
  id: 'rope',
  group: 'כמה גופים',
  name: 'שני גופים הקשורים בחוט',
  about: 'גוף גורר גוף: תאוצה משותפת, מתיחות בחוט, ומה קורה כשהחוט נקרע.',
  story: 'שני ארגזים קשורים בחוט על משטח אופקי. כוח אופקי מושך את הארגז הקדמי.',
  bodies: [
    { label: 'הגוף הקדמי (שמושכים אותו)', start: { text: 'ארגז הקדמי', gender: 'm' } },
    { label: 'הגוף האחורי', start: { text: 'ארגז האחורי', gender: 'm' } },
  ],
  fields: [
    field('m1', 'המסה של הגוף הקדמי', 'kg', 6, { positive: true }),
    field('m2', 'המסה של הגוף האחורי', 'kg', 4, { positive: true }),
    field('F', 'הכוח על הגוף הקדמי', 'N', 50, { min0: true, gender: 'm' }),
    ...roughness(),
    field('v0', 'המהירות ההתחלתית', 'm/s', 0, { min0: true, state: 'v', note: '0: במנוחה.' }),
  ],
  begin: ({ values: { m1, m2, F, mus, mu, v0 } }) => ({ t: 0, x: 0, v: v0!, a: 0, x2: 0, v2: v0!, a2: 0, from: 0, path: 0, m1: m1!, m2: m2!, F: F!, mus: mus!, mu: mu!, cut: 0 }),
  derive: (s, g, use) => {
    const M = s.cut ? s.m1! : total(s)
    const { f, rest } = grip(s.F!, M * g, s.v!, s.mus!, s.mu!)
    s.f = f
    s.rest = rest ? 1 : 0
    s.a = use('a', rest ? 0 : (s.F! + f) / M)
    s.a2 = s.cut ? (still(s.v2!) ? 0 : -s.mu! * g) : s.a
    s.T = s.cut ? 0 : s.m2! * (s.a + (rest ? 0 : s.mu! * g))
  },
  axes: [],
  move: (s, dt) => {
    s.x! += s.v! * dt + (s.a! * dt * dt) / 2
    s.path! += s.v! * dt + (s.a! * dt * dt) / 2
    s.v! += s.a! * dt
    const own = slideTime(s, dt)
    s.x2! += s.v2! * own + (s.a2! * own * own) / 2
    s.v2 = own < dt ? 0 : s.v2! + s.a2! * own
    s.t! += dt
  },
  event: (s, names) => stopEvent(s, X, names),
  changes: [
    {
      id: 'cut',
      name: () => 'החוט נקרע',
      fields: [],
      text: () => 'החוט נקרע',
      when: () => 'שהחוט נקרע',
      allowed: (s) => (s.cut ? 'החוט כבר נקרע.' : null),
      apply: (s) => void (s.cut = 1),
    },
    setKey('F', 'גודל הכוח משתנה', 'הכוח החדש', 'N', 60, (_, __, F) => forceNow('הכוח', F), (_, __, F) => forceThen('הכוח', F), { gender: 'm', min0: true, note: '0: הכוח מפסיק לפעול.' }),
    { ...changeSurface(), text: (_, { mus, mu }) => `הגופים עוברים למשטח ${mus || mu ? `שמקדם החיכוך הסטטי בו הוא\u00a0${f(mus!)} והקינטי\u00a0${f(mu!)}` : 'חלק'}`, when: (_, { mus, mu }) => `שהגופים עברו למשטח ${mus || mu ? 'החדש' : 'החלק'}` },
    changeMass('m1', 0, false),
    changeMass('m2', 1, false),
  ],
  ends: lineEnds(X),
  asks: [
    moves,
    ...timeAsks,
    force('T', 'המתיחות בחוט', () => 'מהי המתיחות בחוט בקטע זה?', (m) => (m.before.cut ? NO_ROPE : m.before.rest && m.before.mus ? 'הגופים במנוחה ויש חיכוך, ולכן המתיחות לא נקבעת מהנתונים.' : m.before.T!), (m) => [line('מסתכלים רק על הגוף האחורי, שהחוט מושך אותו:', 'T', m.before.mu ? 'm₂ · a + μₖ · m₂ · g' : 'm₂ · a', m.before.mu ? `${n(m.before.m2!)} · ${n(m.before.a!)} + ${f(m.before.mu)} · ${n(m.before.m2!)} · ${n(m.g)}` : `${n(m.before.m2!)} · ${n(m.before.a!)}`, m.before.T!, 'N')], { gender: 'f', bare: false }),
    ...two(lineAsks(X), 0),
    ...two(lineAsks(ROPE2, { prefix: '2', full: false }), 1).map((ask): AskDef => ({
      ...ask,
      bare: true,
      how: (m) => {
        const own = slideTime(m.before, m.dt)
        const first = m.before.cut && !still(m.before.v2!) ? [line('אחרי שהחוט נקרע רק החיכוך פועל לאורך המשטח:', 'a', '−μₖ · g', `−${f(m.before.mu!)} · ${n(m.g)}`, m.before.a2!, 'm/s²')] : m.before.cut ? [] : ropeHow(m.before, m.g)
        const stops = own < m.dt ? [line('הגוף נעצר לפני סוף הקטע, לאחר:', 't', 'v₀ / |a|', `${n(m.before.v2!)} / ${n(-m.before.a2!)}`, own, 's')] : []
        return [...first, ...stops, ...ask.how({ ...m, dt: own })]
      },
    })),
    {
      id: 'gap',
      group: 'מיקום והעתק',
      name: 'בכמה גדל המרחק ביניהם',
      gender: 'm',
      label: () => 'כמה גדל המרחק ביניהם מתחילת התנועה',
      ask: () => 'בכמה גדל המרחק בין הגופים מתחילת התנועה עד סוף הקטע?',
      unit: 'm',
      value: (m) => m.after.x! - m.after.x2!,
      how: (m) => [line('ההפרש בין ההעתקים:', 'd', 'Δx₁ − Δx₂', `${n(m.after.x!)} − ${n(m.after.x2!)}`, m.after.x! - m.after.x2!, 'm')],
      timed: true,
    },
  ],
  givens: ({ names: [one, back], values: { m1, m2, F, mus, mu, v0 } }) => [
    masses(one!, m1!, back!, m2!),
    `כוח אופקי שגודלו ${q(F!, 'N')} מושך את ${the(one!)}.`,
    'מסת החוט זניחה.',
    ...surface('בין הגופים למשטח', mus!, mu!),
    v0 ? `המהירות ההתחלתית של הגופים היא ${q(v0, 'm/s')}.` : 'הגופים נמצאים במנוחה.',
  ],
  how: ropeHow,
  gravity: true,
  goes: (_, first, s) => (s.rest ? 'הגופים נשארים במנוחה' : first ? 'הגופים נעים' : still(s.v!) ? 'הגופים מתחילים לנוע' : 'הגופים ממשיכים לנוע'),
  recap: (names, s) => (s.cut ? `${placed(names[0]!, s.x!, s.v!)}. ${placed(names[1]!, s.x2!, s.v2!)}` : `הגופים עברו ${q(s.x!, 'm')}, ומהירותם ${q(s.v!, 'm/s')}`),
}

/* ---------- גלגלת: גוף על שולחן או על מישור, וגוף תלוי ---------- */
const HANG: Axis = { x: 'h', v: 'v2', a: 'a2', who: 1 }
const pullUp = (s: State, g: number) => (s.cut ? 0 : s.m2! * g) - s.m1! * g * sin(s)
const pulleyHow = (s: State, g: number): Line[] => {
  const M = s.cut ? s.m1! : total(s)
  return [
    ...(s.angle ? [line('רכיב הכובד של הגוף שעל המישור:', 'Wₓ', 'm₁ · g · sin θ', `${n(s.m1!)} · ${n(g)} · sin ${f(s.angle)}°`, s.m1! * g * sin(s), 'N')] : []),
    ...(s.cut ? [] : totalMass(s)),
    ...(s.cut ? [] : [{ text: `החוט מתוח, ולשני הגופים אותה תאוצה. הכוח שמנסה להזיז את המערכת:`, math: `m₂ · g${s.angle ? ' − Wₓ' : ''} = ${q(pullUp(s, g), 'N')}` }]),
    ...(s.mus || s.mu ? [line('הכוח הנורמלי על הגוף שעל המשטח:', 'N', s.angle ? 'm₁ · g · cos θ' : 'm₁ · g', `${n(s.m1!)} · ${n(g)}${s.angle ? ` · cos ${f(s.angle)}°` : ''}`, s.N!, 'N')] : []),
    ...gripHow({ push: pullUp(s, g), N: s.N!, v: s.v!, mus: s.mus!, mu: s.mu!, m: M, f: s.f!, a: s.a!, rest: !!s.rest, M: s.cut ? 'm₁' : '(m₁ + m₂)' }),
  ]
}
const toFloor = (y: number, v: number, a: number) => (y <= EPS ? null : still(a) ? (v < -EPS ? -y / v : null) : v * v - 2 * a * y < 0 ? null : ([(-v - Math.sqrt(v * v - 2 * a * y)) / a, (-v + Math.sqrt(v * v - 2 * a * y)) / a].filter((t) => t > EPS).sort((p, r) => p - r)[0] ?? null))
const fallHow = (y: string, v: string, a: string) => (s: State, _: number, dt: number): Line[] => [
  { text: 'בפגיעה ברצפה הגובה הוא 0:', math: `0 = ${n(s[y]!)} + ${n(s[v]!)} · t + (${n(s[a]!)} · t²) / 2` },
  ...quadratic(s[a]! / 2, s[v]!, s[y]!, dt),
  { text: 'פותרים, ולוקחים את הזמן החיובי:', math: `t = ${q(dt, 's')}` },
]
const pulley: Topic = {
  id: 'pulley',
  group: 'כמה גופים',
  name: 'גלגלת: גוף על משטח וגוף תלוי',
  about: 'שולחן או מישור משופע, מתיחות, פגיעה ברצפה וקריעת החוט.',
  story: 'ארגז מונח על שולחן, וקשור בחוט שעובר על גלגלת למשקולת תלויה.',
  bodies: [
    { label: 'הגוף שעל המשטח', start: crate },
    { label: 'הגוף התלוי', start: { text: 'משקולת', gender: 'f' } },
  ],
  fields: [
    field('m1', 'המסה של הגוף שעל המשטח', 'kg', 6, { positive: true }),
    field('m2', 'המסה של הגוף התלוי', 'kg', 4, { positive: true }),
    ...roughness(),
    field('angle', 'זווית המשטח', '°', 0, { min0: true, note: '0: שולחן אופקי. אחרת מישור משופע, והגלגלת בראשו.' }),
    field('h', 'הגובה של הגוף התלוי מעל הרצפה', 'm', 2, { positive: true, gender: 'm' }),
    field('v0', 'המהירות ההתחלתית', 'm/s', 0, { state: 'v', note: '0: משוחררים ממנוחה. חיובית: התלוי יורד.' }),
  ],
  check: ({ angle }) => (angle! >= 90 ? 'זווית המשטח צריכה להיות קטנה מ־90°.' : null),
  begin: ({ values: { m1, m2, mus, mu, angle, h, v0 } }) => ({ t: 0, x: 0, v: v0!, a: 0, from: 0, path: 0, h: h!, v2: -v0!, a2: 0, m1: m1!, m2: m2!, mus: mus!, mu: mu!, angle: angle!, cut: 0, loose: 0 }),
  derive: (s, g, use) => {
    // הגוף התלוי על הרצפה: החוט רפוי, והגוף שעל המשטח ממשיך לבד
    const landed = s.h! <= EPS && (s.cut || s.v! > -EPS)
    if (landed && (s.v2! < -EPS || !still(s.v!))) s.cut = 1
    s.N = use('N', s.m1! * g * cos(s))
    const { f, rest } = grip(pullUp(s, g), s.N, s.v!, s.mus!, s.mu!)
    s.f = sized(f, use, 'f')
    s.rest = rest ? 1 : 0
    s.a = use('a', rest ? 0 : (pullUp(s, g) + s.f) / (s.cut ? s.m1! : total(s)))
    s.a2 = s.cut ? (landed ? 0 : -g) : -s.a
    s.v2 = s.cut ? (landed ? 0 : s.v2!) : -s.v!
    s.T = s.cut ? 0 : s.m2! * (g - s.a)
  },
  axes: [
    ['x', 'v', 'a'],
    ['h', 'v2', 'a2'],
  ],
  event: (s, names) => {
    const stop = frictionStop(s, X, names, !!s.mu)
    const floor = toFloor(s.h!, s.v2!, s.a2!)
    return floor !== null && (!stop || floor <= stop.dt) ? { dt: floor, say: `${the(names[1]!)} ${by(names[1]!, 'מגיע', 'מגיעה', 'מגיעים')} לרצפה לאחר ${q(floor, 's')} מתחילת הקטע. בחרו ״בהגעה לרצפה״ או זמן קטן יותר, ואחר כך המשיכו בסעיף נוסף.` } : stop
  },
  changes: [
    { id: 'cut', name: () => 'החוט נקרע', fields: [], text: () => 'החוט נקרע', when: () => 'שהחוט נקרע', allowed: (s) => (s.cut ? 'החוט כבר לא מתוח.' : null), apply: (s) => Object.assign(s, { v2: -s.v!, cut: 1 }) },
    changeMass('m2', 1, false),
    changeMass('m1', 0, false),
    changeSurface(),
  ],
  ends: [
    {
      id: 'floor',
      name: 'בהגעה לרצפה',
      group: 'לפי מיקום',
      dt: (s) => toFloor(s.h!, s.v2!, s.a2!) ?? (s.h! <= EPS ? 'הגוף התלוי כבר על הרצפה.' : 'הגוף התלוי לא יורד, ולכן לא יגיע לרצפה.'),
      text: (names) => `עד ${by(names[1]!, `ש${the(names[1]!)} מגיע`, `ש${the(names[1]!)} מגיעה`, `ש${the(names[1]!)} מגיעים`)} לרצפה`,
      when: (names) => `${did(names, 1, 'הגיע', 'הגיעה', 'הגיעו')} לרצפה`,
      how: fallHow('h', 'v2', 'a2'),
    },
    ...lineEnds(X),
  ],
  asks: [
    moves,
    ...timeAsks,
    force('T', 'המתיחות בחוט', () => 'מהי המתיחות בחוט בקטע זה?', (m) => (m.before.cut ? NO_ROPE : m.before.T!), (m) => [line('מסתכלים רק על הגוף התלוי:', 'T', 'm₂ · (g − a)', `${n(m.before.m2!)} · (${n(m.g)} − ${n(m.before.a!)})`, m.before.T!, 'N')], { gender: 'f', bare: false }),
    force('N', 'הכוח הנורמלי על הגוף שעל המשטח', (m) => `מהו גודלו של הכוח הנורמלי הפועל על ${the(m.names[0]!)} בקטע זה?`, (m) => m.before.N!, (m) => [line('הכוח הנורמלי:', 'N', m.before.angle ? 'm₁ · g · cos θ' : 'm₁ · g', `${n(m.before.m1!)} · ${n(m.g)}${m.before.angle ? ` · cos ${f(m.before.angle)}°` : ''}`, m.before.N!, 'N')], { label: () => 'הכוח הנורמלי' }),
    friction((m) => pulleyHow(m.before, m.g).slice(0, -1)),
    weight('m2', 1, '2'),
    ...two(lineAsks(X), 0),
    ...two(lineAsks(HANG, { prefix: '2', full: false }), 1).map((ask): AskDef => ({
      ...ask,
      ...(ask.id === '2x' && { name: 'הגובה מעל הרצפה (גוף 2)', label: (m: Moment) => `הגובה של ${the(m.names[1]!)} בסוף הקטע`, ask: (m: Moment) => `באיזה גובה מעל הרצפה ${by(m.names[1]!, 'נמצא', 'נמצאת', 'נמצאים')} ${the(m.names[1]!)} בסוף הקטע?` }),
      ...(ask.id === '2v' && { name: 'גודל המהירות (גוף 2)', gender: 'm' as const, label: (m: Moment) => `גודל המהירות של ${the(m.names[1]!)} בסוף הקטע`, ask: (m: Moment) => `מהו גודל המהירות של ${the(m.names[1]!)} בסוף הקטע?`, value: (m: Moment) => Math.abs(m.after.v2!), sets: undefined }),
      ...(ask.id === '2a' && { name: 'גודל התאוצה (גוף 2)', gender: 'm' as const, label: (m: Moment) => `גודל התאוצה של ${the(m.names[1]!)}`, ask: (m: Moment) => `מהו גודל התאוצה של ${the(m.names[1]!)} בקטע זה?`, value: (m: Moment) => Math.abs(m.before.a2!) }),
    })),
  ],
  givens: ({ names: [one, hung], values: { m1, m2, mus, mu, angle, h, v0 } }) => [
    masses(one!, m1!, hung!, m2!),
    ...(angle ? [`${the(one!)} ${by(one!, 'נמצא', 'נמצאת', 'נמצאים')} על מישור משופע בזווית ${q(angle, '°')}.`] : []),
    ...surface(`בין ${the(one!)} למשטח`, mus!, mu!),
    `${the(hung!)} ${by(hung!, 'נמצא', 'נמצאת', 'נמצאים')} בגובה ${q(h!, 'm')} מעל הרצפה.`,
    'מסת החוט והגלגלת זניחות.',
    v0 ? `ברגע ההתחלה מהירות הגופים היא ${q(Math.abs(v0), 'm/s')}, ו${the(hung!)} ${v0 > 0 ? by(hung!, 'יורד', 'יורדת', 'יורדים') : by(hung!, 'עולה', 'עולה', 'עולים')}.` : 'המערכת משוחררת ממנוחה.',
  ],
  how: pulleyHow,
  gravity: true,
  goes: (names, first, s) => (s.cut ? goes(names, first, s) : s.rest ? 'המערכת נשארת במנוחה' : first ? 'המערכת נעה' : still(s.v!) ? 'המערכת מתחילה לנוע' : 'המערכת ממשיכה לנוע'),
  recap: (names, s) => `${the(names[0]!)} ${by(names[0]!, 'עבר', 'עברה', 'עברו')} ${q(s.x!, 'm')}, ו${by(names[0]!, 'מהירותו', 'מהירותה', 'מהירותם')} ${q(s.v!, 'm/s')}. ${the(names[1]!)} ${by(names[1]!, 'נמצא', 'נמצאת', 'נמצאים')} בגובה ${q(s.h!, 'm')}`,
}

/* ---------- מכונת אטווד ---------- */
const A1: Axis = { x: 'h1', v: 'v1', a: 'a1', who: 0 }
const A2: Axis = { x: 'h2', v: 'v2', a: 'a2', who: 1 }
const atwoodHow = (s: State, g: number): Line[] =>
  s.cut
    ? [{ text: 'החוט לא מתוח, ועל גוף באוויר פועל רק כוח הכובד:', math: `a = −g = ${q(-g, 'm/s²')}` }]
    : [
        ...totalMass(s),
        { text: 'החוט מתוח, ולשני הגופים אותו גודל תאוצה. הכוח שמניע את המערכת הוא הפרש המשקלים:', math: `(m₁ − m₂) · g = ${q((s.m1! - s.m2!) * g, 'N')}` },
        line('לפי החוק השני של ניוטון:', 'a', '|m₁ − m₂| · g / (m₁ + m₂)', `${f(Math.abs(s.m1! - s.m2!))} · ${n(g)} / ${n(total(s))}`, Math.abs(s.a1!), 'm/s²'),
      ]
const heights = (axis: Axis, i: number) =>
  two(lineAsks(axis, { prefix: String(i + 1), full: false }), i).map((ask): AskDef => {
    const id = ask.id.slice(1)
    if (id === 'x') return { ...ask, group: 'גובה', name: `הגובה מעל הרצפה (גוף ${i + 1})`, label: (m) => `הגובה של ${the(m.names[i]!)} בסוף הקטע`, ask: (m) =>
      // כשזה הגוף שעלה ונעצר, שואלים בשמו, ולא ״בשיא הגובה של הגוף שעולה״
      m.before[axis.v]! > 1e-9 && still(m.after[axis.v]!)
        ? `מהו הגובה המרבי מעל הרצפה שאליו ${by(m.names[i]!, 'מגיע', 'מגיעה', 'מגיעים')} ${the(m.names[i]!)}?`
        : `באיזה גובה מעל הרצפה ${by(m.names[i]!, 'נמצא', 'נמצאת', 'נמצאים')} ${the(m.names[i]!)} בסוף הקטע?` }
    if (id === 'v') return { ...ask, name: `גודל המהירות (גוף ${i + 1})`, gender: 'm', label: (m) => `גודל המהירות של ${the(m.names[i]!)} בסוף הקטע`, ask: (m) => `מהו גודל המהירות של ${the(m.names[i]!)} בסוף הקטע?`, value: (m) => Math.abs(m.after[axis.v]!), sets: undefined }
    if (id === 'a') return { ...ask, name: `גודל התאוצה (גוף ${i + 1})`, gender: 'm', label: (m) => `גודל התאוצה של ${the(m.names[i]!)}`, ask: (m) => `מהו גודל התאוצה של ${the(m.names[i]!)} בקטע זה?`, value: (m) => Math.abs(m.before[axis.a]!) }
    return { ...ask, group: 'גובה' }
  })
const atwood: Topic = {
  id: 'atwood',
  group: 'כמה גופים',
  name: 'שני גופים תלויים על גלגלת',
  about: 'תאוצה, מתיחות, מתי מגיעים לרצפה, ולאיזה גובה עולה הגוף השני.',
  story: 'שני גופים תלויים משני צידי גלגלת, וקשורים ביניהם בחוט.',
  bodies: [
    { label: 'הגוף הראשון', start: { text: 'משקולת הימנית', gender: 'f' } },
    { label: 'הגוף השני', start: { text: 'משקולת השמאלית', gender: 'f' } },
  ],
  fields: [
    field('m1', 'המסה של הגוף הראשון', 'kg', 6, { positive: true }),
    field('m2', 'המסה של הגוף השני', 'kg', 4, { positive: true }),
    field('h1', 'הגובה של הראשון מעל הרצפה', 'm', 2, { min0: true, gender: 'm' }),
    field('h2', 'הגובה של השני מעל הרצפה', 'm', 0, { min0: true, gender: 'm', note: '0: על הרצפה.' }),
  ],
  check: ({ m1, m2, h1, h2 }) => ((m1! > m2! && !h1) || (m2! > m1! && !h2) ? 'הגוף הכבד כבר על הרצפה, ולכן שום דבר לא יזוז.' : null),
  begin: ({ values: { m1, m2, h1, h2 } }) => ({ t: 0, m1: m1!, m2: m2!, h1: h1!, h2: h2!, v1: 0, v2: 0, a1: 0, a2: 0, cut: 0 }),
  derive: (s, g, use) => {
    const down = (y: number, v: number) => y <= EPS && v < EPS
    // הגוף שירד הגיע לרצפה, והחוט רפוי
    if (!s.cut && !still(s.v1!) && (down(s.h1!, s.v1!) || down(s.h2!, s.v2!))) s.cut = 1
    if (s.cut) {
      for (const i of ['1', '2']) {
        const ground = down(s[`h${i}`]!, s[`v${i}`]!)
        if (ground) s[`v${i}`] = 0
        s[`a${i}`] = ground ? 0 : -g
      }
      s.T = 0
      return
    }
    const size = Math.abs(s.m1! - s.m2!) * (g / total(s))
    s.a1 = -Math.sign(s.m1! - s.m2!) * use('1a', size) || 0
    s.a2 = -s.a1 || 0
    s.T = s.m2! * (g + s.a2)
  },
  axes: [
    ['h1', 'v1', 'a1'],
    ['h2', 'v2', 'a2'],
  ],
  event: (s, names) => {
    const hits = [toFloor(s.h1!, s.v1!, s.a1!), toFloor(s.h2!, s.v2!, s.a2!)]
    const i = hits[1] !== null && (hits[0] === null || hits[1]! < hits[0]!) ? 1 : 0
    const dt = hits[i]
    return dt == null ? null : { dt, say: `${the(names[i]!)} ${by(names[i]!, 'מגיע', 'מגיעה', 'מגיעים')} לרצפה לאחר ${q(dt, 's')} מתחילת הקטע. בחרו ״בהגעה לרצפה״ או זמן קטן יותר.` }
  },
  changes: [
    { id: 'cut', name: () => 'החוט נקרע', fields: [], text: () => 'החוט נקרע', when: () => 'שהחוט נקרע', allowed: (s) => (s.cut ? 'החוט כבר לא מתוח.' : null), apply: (s) => void (s.cut = 1) },
    changeMass('m1', 0, false),
    changeMass('m2', 1, false),
  ],
  ends: [
    {
      id: 'floor',
      name: 'בהגעה לרצפה',
      group: 'לפי מקום',
      dt: (s) => {
        const hits = [toFloor(s.h1!, s.v1!, s.a1!), toFloor(s.h2!, s.v2!, s.a2!)].filter((t) => t !== null)
        return hits.length ? Math.min(...hits) : 'אף גוף לא יורד אל הרצפה.'
      },
      text: () => 'עד שגוף מגיע לרצפה',
      when: () => 'שגוף הגיע לרצפה',
      how: (s, value, dt) => (Math.abs((toFloor(s.h1!, s.v1!, s.a1!) ?? Infinity) - dt) < 1e-6 ? fallHow('h1', 'v1', 'a1') : fallHow('h2', 'v2', 'a2'))(s, value, dt),
    },
    {
      id: 'peak',
      name: 'בשיא הגובה של הגוף שעולה',
      group: 'לפי מקום',
      dt: (s) => {
        const up = s.v1! > EPS ? '1' : '2'
        return s[`v${up}`]! > EPS && s[`a${up}`]! < -EPS ? -s[`v${up}`]! / s[`a${up}`]! : 'אין גוף שעולה ומאט, ולכן אין שיא גובה.'
      },
      text: () => 'עד לשיא הגובה של הגוף שעולה',
      when: () => 'ההגעה לשיא הגובה של הגוף שעולה',
      how: (s, _, dt) => {
        const up = s.v1! > EPS ? '1' : '2'
        return [line('בשיא הגובה המהירות היא 0, ולכן:', 't', 'v₀ / |a|', `${n(s[`v${up}`]!)} / ${n(-s[`a${up}`]!)}`, dt, 's')]
      },
    },
    ...timeEnds,
  ],
  asks: [
    ...timeAsks,
    force('T', 'המתיחות בחוט', () => 'מהי המתיחות בחוט בקטע זה?', (m) => (m.before.cut ? NO_ROPE : m.before.T!), (m) => [line('מסתכלים רק על הגוף השני:', 'T', 'm₂ · (g + a₂)', `${n(m.before.m2!)} · (${n(m.g)} + ${n(m.before.a2!)})`, m.before.T!, 'N')], { gender: 'f', bare: false }),
    ...heights(A1, 0),
    ...heights(A2, 1),
    weight('m1', 0, '1'),
    weight('m2', 1, '2'),
  ],
  givens: ({ names: [one, other], values: { m1, m2, h1, h2 } }) => [
    masses(one!, m1!, other!, m2!),
    ...[
      [one!, h1!],
      [other!, h2!],
    ].map(([name, h]) => `${the(name as Name)} ${by(name as Name, 'נמצא', 'נמצאת', 'נמצאים')} ${h ? `בגובה ${q(h as number, 'm')} מעל הרצפה` : 'על הרצפה'}.`),
    'מסת החוט והגלגלת זניחות.',
    'המערכת משוחררת ממנוחה.',
  ],
  how: atwoodHow,
  gravity: true,
  goes: (_, first, s) => (s.cut ? 'הגופים ממשיכים לנוע כשהחוט רפוי' : still(s.a1!) && still(s.v1!) ? 'המערכת נשארת במנוחה' : first ? 'המערכת נעה' : still(s.v1!) ? 'המערכת מתחילה לנוע' : 'המערכת ממשיכה לנוע'),
  recap: (names, s) => [0, 1].map((i) => `${the(names[i]!)} ${by(names[i]!, 'נמצא', 'נמצאת', 'נמצאים')} בגובה ${q(s[`h${i + 1}`]!, 'm')}, ו${by(names[i]!, 'מהירותו', 'מהירותה', 'מהירותם')} ${q(Math.abs(s[`v${i + 1}`]!), 'm/s')}`).join('. '),
}

/* ---------- גוף על גוף ---------- */
const TOP: Axis = { x: 'x1', v: 'v1', a: 'a1', who: 0 }
const LOW: Axis = { x: 'x2', v: 'v2', a: 'a2', who: 1 }
const slipping = (s: State) => !still(s.v1! - s.v2!)
/** העליון ביחס לתחתון */
const slid = (s: State) => s.x1! - s.x2!
const edgeTime = (s: State): number | null => {
  if (!s.L || s.gone) return null
  const [d, v, a] = [slid(s), s.v1! - s.v2!, s.a1! - s.a2!]
  const times = [s.L, -s.L].flatMap((edge) => {
    if (still(a)) return still(v) ? [] : [(edge - d) / v]
    const disc = v * v - 2 * a * (d - edge)
    return disc < 0 ? [] : [(-v - Math.sqrt(disc)) / a, (-v + Math.sqrt(disc)) / a]
  })
  return times.filter((t) => t > EPS).sort((p, r) => p - r)[0] ?? null
}
/** מתי המהירויות משתוות */
const evenTime = (s: State) => {
  const [v, a] = [s.v1! - s.v2!, s.a1! - s.a2!]
  return !s.gone && v * a < -EPS ? -v / a : null
}
const stackHow = (s: State, g: number): Line[] => {
  if (s.gone) return gripHow({ push: s.onTop ? 0 : s.F!, N: s.m2! * g, v: s.v2!, mus: s.mus0!, mu: s.mu0!, m: s.m2!, f: s.f0!, a: s.a2!, rest: !!s.rest0, M: 'm₂' })
  const max = s.mus! * s.m1! * g
  const lines: Line[] = []
  if (s.mu0 || s.mus0) lines.push(line(`החיכוך עם הרצפה, ${s.rest0 ? 'סטטי' : 'קינטי'}:`, s.rest0 ? 'f₀ ≤ μₛ · N' : 'f₀ = μₖ · N', s.rest0 ? '' : `${f(s.mu0!)} · ${n(total(s) * g)}`, '', Math.abs(s.f0!), 'N'))
  lines.push(...totalMass(s))
  if (s.rest) {
    lines.push(line('מניחים שהגופים נעים יחד, כגוף אחד:', 'a', 'ΣF / (m₁ + m₂)', `(${n(s.F!)}${s.f0 ? ` − ${f(Math.abs(s.f0))}` : ''}) / ${n(total(s))}`, s.a1!, 'm/s²'))
    lines.push(line('בודקים: החיכוך הסטטי שדרוש לעליון הוא', 'fₛ', s.onTop ? 'F − m₁ · a' : 'm₁ · a', '', Math.abs(s.f!), 'N'))
    lines.push(line('והמרבי הוא', 'fₛ max', 'μₛ · m₁ · g', `${f(s.mus!)} · ${n(s.m1!)} · ${n(g)}`, max, 'N'))
    lines.push({ text: 'הדרוש לא גדול מהמרבי, ולכן ההנחה נכונה.' })
    return lines
  }
  if (!slipping(s)) lines.push(line('כדי שינועו יחד דרוש חיכוך סטטי גדול מהמרבי, ולכן הם מחליקים. המרבי:', 'fₛ max', 'μₛ · m₁ · g', `${f(s.mus!)} · ${n(s.m1!)} · ${n(g)}`, max, 'N'))
  lines.push(line('ביניהם פועל חיכוך קינטי:', 'fₖ', 'μₖ · m₁ · g', `${f(s.mu!)} · ${n(s.m1!)} · ${n(g)}`, Math.abs(s.f!), 'N'))
  const plus = (value: number) => (still(value) ? '' : ` ${value < 0 ? '−' : '+'} ${f(Math.abs(value))}`)
  lines.push(line('הגוף העליון:', 'a₁', 'ΣF₁ / m₁', `(${s.onTop ? f(s.F!) : '0'}${plus(s.f!)}) / ${n(s.m1!)}`, s.a1!, 'm/s²'))
  lines.push(line('הגוף התחתון:', 'a₂', 'ΣF₂ / m₂', `(${s.onTop ? '0' : f(s.F!)}${plus(-s.f!)}${plus(s.f0!)}) / ${n(s.m2!)}`, s.a2!, 'm/s²'))
  return lines
}
const GONE = 'הגוף העליון כבר נפל, ולכן אי אפשר לשאול עליו.'
const together = (m: Moment): number => {
  const s = m.before
  const [floor, max] = [total(s) * m.g, s.mus! * s.m1! * m.g]
  if (!s.onTop) return total(s) * s.mus! * m.g + s.mu0! * floor
  if (max <= Math.max(s.mus0!, s.mu0!) * floor + EPS) return max
  return ((max - s.mu0! * s.m1! * m.g) * total(s)) / s.m2!
}
const stackChanges: ChangeDef[] = [
  setKey('F', 'גודל הכוח משתנה', 'הכוח החדש', 'N', 60, (_, __, F) => forceNow('הכוח', F), (_, __, F) => forceThen('הכוח', F), { gender: 'm', min0: true, note: '0: הכוח מפסיק לפעול.' }),
  { ...changeSurface(), name: () => 'החיכוך בין הגופים משתנה', text: (_, { mus, mu }) => `החיכוך בין הגופים משתנה: המקדם הסטטי ל־${f(mus!)} והקינטי ל־${f(mu!)}`, when: () => 'שהחיכוך בין הגופים השתנה' },
  changeMass('m1', 0, false),
  changeMass('m2', 1, false),
]
const stack: Topic = {
  id: 'stack',
  group: 'כמה גופים',
  name: 'גוף על גוף',
  about: 'נעים יחד או מחליקים? חיכוך ביניהם, הכוח המרבי, ומתי העליון נופל.',
  story: 'ארגז מונח על קרש, והקרש מונח על רצפה אופקית.',
  bodies: [
    { label: 'הגוף העליון', start: crate },
    { label: 'הגוף התחתון', start: { text: 'קרש', gender: 'm' } },
  ],
  fields: [
    field('m1', 'המסה של הגוף העליון', 'kg', 2, { positive: true }),
    field('m2', 'המסה של הגוף התחתון', 'kg', 8, { positive: true }),
    ...roughness(' בין הגופים'),
    field('mus0', 'מקדם החיכוך הסטטי עם הרצפה', '', 0, { min0: true, gender: 'm' }),
    field('mu0', 'מקדם החיכוך הקינטי עם הרצפה', '', 0, { min0: true, gender: 'm', note: '0 בשניהם: רצפה חלקה.' }),
    field('onTop', 'על איזה גוף פועל הכוח?', '', 0, { gender: 'm', pick: ['על התחתון', 'על העליון'] }),
    field('F', 'הכוח האופקי', 'N', 60, { min0: true, gender: 'm' }),
    field('L', 'כמה העליון יכול להחליק עד שהוא נופל', 'm', 0, { min0: true, note: '0: לא שואלים על נפילה.' }),
    field('v1', 'המהירות ההתחלתית של העליון', 'm/s', 0, { note: '0: במנוחה.' }),
    field('v2', 'המהירות ההתחלתית של התחתון', 'm/s', 0, { note: '0: במנוחה.' }),
  ],
  begin: ({ values }) => ({ t: 0, x1: 0, x2: 0, a1: 0, a2: 0, gone: 0, ...(values as Record<'v1' | 'v2' | 'm1' | 'm2' | 'mus' | 'mu' | 'mus0' | 'mu0' | 'onTop' | 'F' | 'L', number>) }),
  derive: (s, g, use) => {
    const N0 = (s.gone ? s.m2! : total(s)) * g
    const [Ftop, Flow] = s.onTop ? [s.F!, 0] : [0, s.F!]
    const floor = (push: number, v: number) => grip(push, N0, v, s.mus0!, s.mu0!)
    if (s.gone) {
      const { f, rest } = floor(Flow, s.v2!)
      Object.assign(s, { f: 0, rest: 0, f0: f, rest0: rest ? 1 : 0, a1: 0, v1: 0, a2: use('2a', rest ? 0 : (Flow + f) / s.m2!) })
      return
    }
    const max = s.mus! * s.m1! * g
    let sign = Math.sign(s.v2! - s.v1!)
    if (!slipping(s)) {
      const under = floor(s.F!, s.v2!)
      const a = under.rest ? 0 : (s.F! + under.f) / total(s)
      const need = s.m1! * a - Ftop
      if (Math.abs(need) <= Math.max(max, s.mu! * s.m1! * g) + EPS) {
        s.f0 = under.f
        s.rest0 = under.rest ? 1 : 0
        s.rest = 1
        s.f = sized(need, use, 'f')
        s.a1 = use('1a', a)
        s.a2 = use('2a', a)
        return
      }
      sign = Math.sign(need)
    }
    s.rest = 0
    s.f = sign * use('f', s.mu! * s.m1! * g)
    const under = floor(Flow - s.f, s.v2!)
    s.f0 = under.f
    s.rest0 = under.rest ? 1 : 0
    s.a1 = use('1a', (Ftop + s.f) / s.m1!)
    s.a2 = use('2a', under.rest ? 0 : (Flow - s.f + under.f) / s.m2!)
  },
  axes: [
    ['x1', 'v1', 'a1'],
    ['x2', 'v2', 'a2'],
  ],
  event: (s, names) => {
    const all = [
      [edgeTime(s), `${the(names[0]!)} ${by(names[0]!, 'נופל', 'נופלת', 'נופלים')} מ${the(names[1]!)}`, `כש${the(names[0]!)} ${by(names[0]!, 'נופל', 'נופלת', 'נופלים')}`],
      [evenTime(s), 'שני הגופים מגיעים לאותה מהירות, וההחלקה נגמרת', 'כשההחלקה נגמרת'],
      ...[TOP, LOW].map((axis) => [(axis === LOW ? s.mu0 : s.mu) && !(axis === TOP && s.gone) ? (stopEvent(s, axis, names)?.dt ?? null) : null, `${the(names[axis.who!]!)} ${by(names[axis.who!]!, 'נעצר', 'נעצרת', 'נעצרים')}`, 'בעצירה']),
    ].filter((e): e is [number, string, string] => typeof e[0] === 'number')
    const first = all.sort((p, r) => p[0] - r[0])[0]
    return first ? { dt: first[0], say: `לאחר ${q(first[0], 's')} מתחילת הקטע ${first[1]}. סיימו את הקטע ״${first[2]}״ או בזמן קטן יותר.` } : null
  },
  changes: stackChanges,
  ends: [
    ...timeEnds,
    { id: 'fall', name: 'כשהעליון נופל', group: 'לפי מיקום', dt: (s) => edgeTime(s) ?? (s.L ? 'העליון לא מחליק, ולכן לא נופל.' : 'לא כתבתם כמה העליון יכול להחליק עד שהוא נופל. מוסיפים את זה בנתוני ההתחלה.'), text: (names) => `עד ש${the(names[0]!)} ${by(names[0]!, 'נופל', 'נופלת', 'נופלים')} מ${the(names[1]!)}`, when: (names) => `${did(names, 0, 'נפל', 'נפלה', 'נפלו')} מ${the(names[1]!)}`, how: (s, _, dt) => [{ text: 'מסתכלים על התנועה של העליון ביחס לתחתון. התאוצה היחסית:', math: `a = |a₁ − a₂| = ${q(Math.abs(s.a1! - s.a2!), 'm/s²')}` }, { text: `פותרים עבור החלקה של ${q(s.L!, 'm')}:`, math: `t = ${q(dt, 's')}` }] },
    { id: 'even', name: 'כשההחלקה נגמרת', group: 'לפי מהירות', dt: (s) => evenTime(s) ?? 'המהירויות של שני הגופים לא משתוות.', text: () => 'עד ששני הגופים נעים באותה מהירות', when: () => 'ששני הגופים הגיעו לאותה מהירות', how: (s, _, dt) => [line('הפרש המהירויות חלקי הפרש התאוצות:', 't', '|v₁ − v₂| / |a₁ − a₂|', `${f(Math.abs(s.v1! - s.v2!))} / ${f(Math.abs(s.a1! - s.a2!))}`, dt, 's')] },
    { ...lineEnds(LOW).find((end) => end.id === 'stop')!, name: 'בעצירה של התחתון', text: (names) => `עד לעצירה של ${the(names[1]!)}`, when: (names) => `העצירה של ${the(names[1]!)}` },
  ],
  asks: [
    moves,
    ...timeAsks,
    friction((m) => stackHow(m.before, m.g).filter((l) => !/a₁|a₂/.test(l.math ?? '')), { name: 'כוח החיכוך בין הגופים', where: ' בין הגופים' }),
    friction((m) => stackHow(m.before, m.g).slice(0, 1), { id: 'f0', f: 'f0', rest: 'rest0', mus: 'mus0', mu: 'mu0', name: 'כוח החיכוך עם הרצפה', where: ' בין הגוף התחתון לרצפה' }),
    force('Fmax', 'הכוח המרבי שבו הם נעים יחד', () => 'מהו הכוח המרבי שבו הגופים נעים יחד, בלי החלקה ביניהם?', (m) => (m.before.gone ? GONE : together(m)), (m) => [
      line('החיכוך הסטטי המרבי בין הגופים:', 'fₛ max', 'μₛ · m₁ · g', `${f(m.before.mus!)} · ${n(m.before.m1!)} · ${n(m.g)}`, m.before.mus! * m.before.m1! * m.g, 'N'),
      m.before.onTop ? { text: 'הוא הכוח היחיד שמאיץ את התחתון (פחות החיכוך עם הרצפה), וממנו התאוצה המשותפת. כותבים את החוק השני לשני הגופים יחד:', math: `F = ${q(together(m), 'N')}` } : { text: 'הוא הכוח היחיד שמאיץ את העליון, ולכן התאוצה המשותפת המרבית היא μₛ · g. כותבים את החוק השני לשני הגופים יחד:', math: `F = (m₁ + m₂) · μₛ · g${m.before.mu0 ? ' + f₀' : ''} = ${q(together(m), 'N')}` },
    ]),
    which(
      (m) => [
        ['כוח הכובד', true],
        ['הכוח הנורמלי', true],
        ['הכוח F', !!m.before.onTop && !still(m.before.F!)],
        ['חיכוך סטטי', !!m.before.rest && !still(m.before.f!)],
        ['חיכוך קינטי', !m.before.rest && !still(m.before.f!)],
      ],
    ),
    ...[TOP, LOW].flatMap((axis, i) =>
      two(lineAsks(axis, { prefix: String(i + 1), full: false }), i).map((ask): AskDef => (i ? ask : { ...ask, value: (m) => (m.before.gone ? GONE : ask.value(m)) })),
    ),
    {
      id: 'slid',
      group: 'מיקום והעתק',
      name: 'כמה העליון החליק על התחתון',
      gender: 'm',
      label: () => 'ההחלקה של העליון ביחס לתחתון',
      ask: (m) => `כמה ${by(m.names[0]!, 'החליק', 'החליקה', 'החליקו')} ${the(m.names[0]!)} על ${the(m.names[1]!)} מתחילת התנועה עד סוף הקטע?`,
      unit: 'm',
      value: (m) => (m.before.gone ? GONE : Math.abs(slid(m.after))),
      how: (m) => [line('ההפרש בין ההעתקים:', 'd', '|Δx₁ − Δx₂|', `|${n(m.after.x1!)} − ${n(m.after.x2!)}|`, Math.abs(slid(m.after)), 'm')],
      timed: true,
    },
  ],
  givens: ({ names: [top, low], values }) => [
    masses(top!, values.m1!, low!, values.m2!),
    ...surface('בין הגופים', values.mus!, values.mu!),
    ...surface(`בין ${the(low!)} לרצפה`, values.mus0!, values.mu0!),
    ...(values.F ? [`כוח אופקי שגודלו ${q(values.F, 'N')} פועל על ${the(values.onTop ? top! : low!)}.`] : []),
    ...(values.v1 || values.v2 ? [`המהירות ההתחלתית של ${the(top!)} היא ${q(values.v1!, 'm/s')}, ושל ${the(low!)} ${q(values.v2!, 'm/s')}.`] : ['הגופים נמצאים במנוחה.']),
    ...(values.L ? [`${the(top!)} ${by(top!, 'נופל', 'נופלת', 'נופלים')} אחרי החלקה של ${q(values.L, 'm')} על ${the(low!)}.`] : []),
  ],
  how: stackHow,
  gravity: true,
  goes: (names, first, s) => (s.gone ? goes([names[1]!], first, { rest: s.rest0!, v: s.v2! }) : s.rest && s.rest0 && still(s.v2!) ? 'הגופים נשארים במנוחה' : first ? 'הגופים נעים' : still(s.v1!) && still(s.v2!) ? 'הגופים מתחילים לנוע' : 'הגופים ממשיכים לנוע'),
  recap: (names, s) => (s.gone ? placed(names[1]!, s.x2!, s.v2!) : `${placed(names[0]!, s.x1!, s.v1!)}. ${placed(names[1]!, s.x2!, s.v2!)}`),
}
// נפילה מהקצה משאירה את התחתון לבד
stack.move = (s, dt) => {
  const edge = edgeTime(s)
  for (const { x, v, a } of [TOP, LOW]) {
    s[x]! += s[v]! * dt + (s[a]! * dt * dt) / 2
    s[v]! += s[a]! * dt
  }
  s.t! += dt
  if (edge !== null && dt >= edge - 1e-7) s.fell = 1
}
const stackDerive = stack.derive
stack.derive = (s, g, use) => {
  if (s.fell) s.gone = 1
  stackDerive(s, g, use)
}

export const forceTopics: Topic[] = [flat, slope, lift, rope, pulley, atwood, stack]
