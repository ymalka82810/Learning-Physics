import { field, lineAsks, lineEnds, speedChanges, startMotion, still, stopEvent, timeAsks, timeEnds, type Axis } from '../line'
import { by, f, line, n, q, the } from '../say'
import type { AskDef, ChangeDef, EndDef, Name, State, Topic } from '../types'

/*
 * תנועה מעגלית. במעגל אופקי המיקום x הוא הדרך לאורך המעגל, והתאוצה a היא המשיקית.
 * במעגל אנכי אין כאן תנועה: המהירות בנקודה נתונה, כי שינוי המהירות לאורך המסלול דורש אנרגיה.
 */

const X: Axis = { x: 'x', v: 'v', a: 'a' }
const car: Name = { text: 'רכב', gender: 'm' }
const wagon: Name = { text: 'קרון', gender: 'm' }

const radius = field('R', 'רדיוס המסלול', 'm', 20, { positive: true, gender: 'm' })
const mass = field('m', 'המסה', 'kg', 2, { min0: true, note: '0: לא נתונה.' })

const newRadius: ChangeDef = {
  id: 'radius',
  name: () => 'הרדיוס משתנה',
  fields: [field('R', 'הרדיוס החדש', 'm', 40, { positive: true, gender: 'm' })],
  text: (names, { R }) => `${the(names[0]!)} ${by(names[0]!, 'עובר', 'עוברת', 'עוברים')} למסלול שרדיוסו ${q(R!, 'm')}`,
  apply: (s, { R }) => void (s.R = R!),
}
const newMass: ChangeDef = {
  id: 'm',
  name: () => 'המסה משתנה',
  fields: [field('m', 'המסה החדשה', 'kg', 5, { positive: true })],
  text: (names, { m }) => `מסת ${the(names[0]!)} משתנה ל־${q(m!, 'kg')}`,
  apply: (s, { m }) => void (s.m = m!),
}

/** התאוצה הצנטריפטלית בסוף הקטע, עם שורת החישוב שלה */
const radial = (s: State) => (s.v! * s.v!) / s.R!
const radialLine = (s: State) => line('התאוצה הצנטריפטלית, אל מרכז המעגל:', 'aᵣ', 'v² / R', `${n(s.v!)}² / ${n(s.R!)}`, radial(s), 'm/s²')
const speedLine = (before: State, after: State, dt: number) =>
  still(dt) || still(before.a!) ? [] : [line('המהירות בסוף הקטע:', 'v', 'v₀ + aₜ · t', `${n(before.v!)} + ${n(before.a!)} · ${n(dt)}`, after.v!, 'm/s')]

const ask = (id: string, group: string, name: string, unit: string, text: (who: Name) => string, value: AskDef['value'], how: AskDef['how']): AskDef => ({
  id,
  group,
  name,
  gender: 'f',
  label: () => name,
  ask: (m) => text(m.names[0]!),
  unit,
  value,
  how,
})

const AROUND = 'תנועה במעגל'
const FORCE = 'תאוצה וכוח'
const STOPPED = 'הגוף במנוחה, ולכן אין זמן מחזור.'

/** ההעתק הוא המיתר: הקו הישר מהנקודה שבה התחילו אל הנקודה שבה נמצאים */
export const chord = (R: number, way: number) => 2 * R * Math.abs(Math.sin(way / (2 * R)))
const chordLines = (R: number, way: number, sym: string) => [
  line('חצי הזווית שעברו סביב המרכז, ברדיאנים:', 'γ', 'Δs / (2 · R)', `${n(way)} / (2 · ${n(R)})`, way / (2 * R), 'rad'),
  line('ההעתק הוא המיתר, הקו הישר בין נקודת ההתחלה לנקודת הסוף:', sym, '2 · R · |sin(γ)|', `2 · ${n(R)} · |sin(${n(way / (2 * R))})|`, chord(R, way), 'm'),
]
const wayLine = (m: { before: State; after: State; dt: number }) => line('הדרך לאורך המעגל:', 'Δs', 'v₀ · t + (aₜ · t²) / 2', `${n(m.before.v!)} · ${n(m.dt)} + (${n(m.before.a!)} · ${n(m.dt)}²) / 2`, m.after.x! - m.before.x!, 'm')
const PLACE = 'דרך והעתק'
/** שמות של חלקי סיבוב, כדי שלא ייכתב ״0.5 סיבובים״ */
const rounds = (value: number) => ({ 0.25: 'רבע סיבוב', 0.5: 'חצי סיבוב', 0.75: 'שלושה רבעי סיבוב', 1: 'סיבוב אחד', 1.5: 'סיבוב וחצי' })[value] ?? `${f(value)} סיבובים`

const turns: EndDef = {
  id: 'turns',
  name: 'לאחר מספר סיבובים',
  group: 'לפי מיקום',
  unit: 'סיבובים',
  start: 2,
  dt: (s, value) => {
    if (!(value > 0)) return 'מספר הסיבובים צריך להיות גדול מאפס.'
    const way = value * 2 * Math.PI * s.R!
    if (still(s.a!)) return still(s.v!) ? 'הגוף נמצא במנוחה, ולכן לא יסתובב.' : way / s.v!
    const disc = s.v! * s.v! + 2 * s.a! * way
    return disc < 0 ? 'הגוף ייעצר לפני שישלים את הסיבובים.' : (Math.sqrt(disc) - s.v!) / s.a!
  },
  text: (_, value) => `לאורך ${rounds(value)}`,
  when: (names, value) => `ש${the(names[0]!)} ${by(names[0]!, 'השלים', 'השלימה', 'השלימו')} ${rounds(value)}`,
  how: (s, value, dt) => [
    line('הדרך היא מספר הסיבובים כפול ההיקף:', 'Δs', 'N · 2 · π · R', `${n(value)} · 2 · π · ${n(s.R!)}`, value * 2 * Math.PI * s.R!, 'm'),
    { text: still(s.a!) ? 'במהירות קבועה הזמן הוא הדרך חלקי המהירות:' : 'בתאוצה משיקית קבועה, Δs = v₀ · t + (aₜ · t²) / 2, ומוצאים את הזמן:', math: `t = ${q(dt, 's')}` },
  ],
}

const flat: Topic = {
  id: 'circle',
  group: 'תנועה מעגלית',
  name: 'תנועה במעגל אופקי',
  about: 'זמן מחזור, מהירות זוויתית, תאוצה צנטריפטלית ומשיקית, שקול הכוחות ומהירות מרבית בסיבוב.',
  story: 'רכב נוסע במסלול מעגלי אופקי.',
  bodies: [{ label: 'איזה גוף נע?', start: car }],
  fields: [
    radius,
    field('v0', 'המהירות ההתחלתית', 'm/s', 10, { min0: true, state: 'v', note: '0: יוצא ממנוחה.' }),
    field('a', 'התאוצה המשיקית', 'm/s²', 0, { min0: true, note: '0: גודל המהירות קבוע.' }),
    mass,
    field('mu', 'מקדם החיכוך הסטטי', '', 0.5, { min0: true, gender: 'm', note: '0: לא נתון.' }),
  ],
  begin: ({ values: { R, v0, a, m, mu } }) => ({ t: 0, x: 0, v: v0!, a: a!, R: R!, m: m!, mu: mu! }),
  derive: (s, _, use) => void (s.a = use('a', s.a!)),
  axes: [['x', 'v', 'a']],
  event: (s, names) => stopEvent(s, X, names),
  changes: [...speedChanges(X), newRadius, newMass],
  ends: [...timeEnds, turns, ...lineEnds(X).filter((e) => e.id === 'speed' || e.id === 'stop')],
  asks: [
    ...timeAsks.filter((a) => a.id === 'dt' || a.id === 't'),
    ...lineAsks(X, { full: false }).filter((a) => a.id === 'v'),
    { ...ask('s', AROUND, 'הדרך לאורך המסלול בקטע', 'm', (who) => `איזו דרך ${by(who, 'עובר', 'עוברת', 'עוברים')} ${the(who)} בקטע זה?`, (m) => m.after.x! - m.before.x!, (m) => [line('הדרך לאורך המעגל:', 'Δs', 'v₀ · t + (aₜ · t²) / 2', `${n(m.before.v!)} · ${n(m.dt)} + (${n(m.before.a!)} · ${n(m.dt)}²) / 2`, m.after.x! - m.before.x!, 'm')]), timed: true },
    { ...ask('angle', AROUND, 'הזווית שעוברים בקטע', 'rad', (who) => `איזו זווית ${by(who, 'עובר', 'עוברת', 'עוברים')} ${the(who)} סביב המרכז בקטע זה, ברדיאנים?`, (m) => (m.after.x! - m.before.x!) / m.after.R!, (m) => [wayLine(m), line('הדרך חלקי הרדיוס:', 'θ', 'Δs / R', `${n(m.after.x! - m.before.x!)} / ${n(m.after.R!)}`, (m.after.x! - m.before.x!) / m.after.R!, 'rad')]), timed: true },
    { ...ask('disp', PLACE, 'גודל ההעתק בקטע', 'm', (who) => `מהו גודל ההעתק של ${the(who)} בקטע זה?`, (m) => chord(m.after.R!, m.after.x! - m.before.x!), (m) => [wayLine(m), ...chordLines(m.after.R!, m.after.x! - m.before.x!, '|Δr|')]), timed: true },
    { ...ask('sAll', PLACE, 'הדרך מתחילת התנועה', 'm', (who) => `איזו דרך ${by(who, 'עבר', 'עברה', 'עברו')} ${the(who)} מתחילת התנועה עד סוף הקטע?`, (m) => m.after.x!, (m) => [wayLine(m), { text: 'מחברים את הדרך של כל הקטעים:', math: `Δs = ${q(m.after.x!, 'm')}` }]), timed: true },
    { ...ask('dispAll', PLACE, 'גודל ההעתק מתחילת התנועה', 'm', (who) => `מהו גודל ההעתק של ${the(who)} מתחילת התנועה עד סוף הקטע?`, (m) => chord(m.after.R!, m.after.x!), (m) => [{ text: 'הדרך מתחילת התנועה:', math: `Δs = ${q(m.after.x!, 'm')}` }, ...chordLines(m.after.R!, m.after.x!, '|Δr|')]), timed: true },
    { ...ask('avgSpeed', PLACE, 'הדרך חלקי הזמן בקטע', 'm/s', (who) => `מהי המהירות הממוצעת של ${the(who)} בקטע זה, לפי הדרך?`, (m) => (m.after.x! - m.before.x!) / m.dt, (m) => [wayLine(m), line('הדרך חלקי הזמן:', 'v', 'Δs / t', `${n(m.after.x! - m.before.x!)} / ${n(m.dt)}`, (m.after.x! - m.before.x!) / m.dt, 'm/s')]), timed: true },
    { ...ask('avgVel', PLACE, 'גודל המהירות הממוצעת בקטע', 'm/s', (who) => `מהו גודל המהירות הממוצעת של ${the(who)} בקטע זה, לפי ההעתק?`, (m) => chord(m.after.R!, m.after.x! - m.before.x!) / m.dt, (m) => [wayLine(m), ...chordLines(m.after.R!, m.after.x! - m.before.x!, '|Δr|'), line('ההעתק חלקי הזמן:', 'v', '|Δr| / t', `${n(chord(m.after.R!, m.after.x! - m.before.x!))} / ${n(m.dt)}`, chord(m.after.R!, m.after.x! - m.before.x!) / m.dt, 'm/s')]), timed: true },
    ask('w', AROUND, 'המהירות הזוויתית', 'rad/s', (who) => `מהי המהירות הזוויתית של ${the(who)}?`, (m) => m.after.v! / m.after.R!, (m) => [...speedLine(m.before, m.after, m.dt), line('המהירות הזוויתית:', 'ω', 'v / R', `${n(m.after.v!)} / ${n(m.after.R!)}`, m.after.v! / m.after.R!, 'rad/s')]),
    ask('T', AROUND, 'זמן המחזור', 's', (who) => `מהו זמן המחזור של ${the(who)}?`, (m) => (still(m.after.v!) ? STOPPED : (2 * Math.PI * m.after.R!) / m.after.v!), (m) => [...speedLine(m.before, m.after, m.dt), line('ההיקף חלקי המהירות:', 'T', '(2 · π · R) / v', `(2 · π · ${n(m.after.R!)}) / ${n(m.after.v!)}`, (2 * Math.PI * m.after.R!) / m.after.v!, 's')]),
    ask('freq', AROUND, 'התדירות', 'Hz', (who) => `מהי תדירות הסיבוב של ${the(who)}?`, (m) => m.after.v! / (2 * Math.PI * m.after.R!), (m) => [...speedLine(m.before, m.after, m.dt), line('מספר הסיבובים בשנייה:', 'f\u2060', 'v / (2 · π · R)', `${n(m.after.v!)} / (2 · π · ${n(m.after.R!)})`, m.after.v! / (2 * Math.PI * m.after.R!), 'Hz')]),
    ask('ar', FORCE, 'התאוצה הצנטריפטלית', 'm/s²', (who) => `מהי התאוצה הצנטריפטלית של ${the(who)}?`, (m) => radial(m.after), (m) => [...speedLine(m.before, m.after, m.dt), radialLine(m.after)]),
    ask('F', FORCE, 'שקול הכוחות אל המרכז', 'N', (who) => `מהו שקול הכוחות שפועל על ${the(who)} אל מרכז המעגל?`, (m) => m.after.m! * radial(m.after), (m) => [...speedLine(m.before, m.after, m.dt), radialLine(m.after), line('לפי החוק השני:', 'ΣF\u2060', 'm · aᵣ', `${n(m.after.m!)} · ${n(radial(m.after))}`, m.after.m! * radial(m.after), 'N')]),
    ask('total', FORCE, 'גודל התאוצה הכוללת', 'm/s²', (who) => `מהו גודל התאוצה הכוללת של ${the(who)}?`, (m) => Math.hypot(radial(m.after), m.after.a!), (m) => [...speedLine(m.before, m.after, m.dt), radialLine(m.after), line('שתי התאוצות מאונכות זו לזו:', 'a', '√(aᵣ² + aₜ²)', `√(${n(radial(m.after))}² + ${n(m.after.a!)}²)`, Math.hypot(radial(m.after), m.after.a!), 'm/s²')]),
    ask('vmax', FORCE, 'המהירות המרבית בלי להחליק', 'm/s', (who) => `מהי המהירות המרבית שבה ${the(who)} ${by(who, 'יכול', 'יכולה', 'יכולים')} לנוע במסלול במהירות קבועה בלי להחליק?`, (m) => (m.after.mu ? Math.sqrt(m.after.mu * m.g * m.after.R!) : 'לא כתבתם מקדם חיכוך. מוסיפים אותו בנתוני ההתחלה.'), (m) => [line('החיכוך הוא שמפנה אל המרכז, והמסה מצטמצמת:', 'v', '√(μₛ · g · R)', `√(${n(m.after.mu!)} · ${n(m.g)} · ${n(m.after.R!)})`, Math.sqrt(m.after.mu! * m.g * m.after.R!), 'm/s')]),
  ],
  givens: ({ names: [who], values: { R, v0, a, m, mu } }) => [
    m ? `רדיוס המסלול ${q(R!, 'm')}, ומסת ${the(who!)} ${q(m!, 'kg')}.` : `רדיוס המסלול ${q(R!, 'm')}.`,
    ...startMotion(who!, v0!, a!),
    ...(a ? ['זו תאוצה משיקית: היא משנה את גודל המהירות.'] : []),
    ...(mu ? [`מקדם החיכוך הסטטי בין ${the(who!)} למסלול הוא ${f(mu)}.`] : []),
  ],
  gravity: true,
  goes: (names, first) => `${the(names[0]!)} ${first ? by(names[0]!, 'נע', 'נעה', 'נעים') : `${by(names[0]!, 'ממשיך', 'ממשיכה', 'ממשיכים')} לנוע`} במסלול`,
  recap: (names, s) => `מהירות ${the(names[0]!)} היא ${q(s.v!, 'm/s')}, ורדיוס המסלול ${q(s.R!, 'm')}`,
}

/** בנקודה נתונה במעגל אנכי: תחתית או ראש */
const point = (id: string, name: string, text: (who: Name) => string, up: boolean, formula: string, value: (m: number, v: number, R: number, g: number) => number, none?: (v: number, R: number, g: number) => string | null): AskDef =>
  ask(
    id,
    'כוחות במעגל אנכי',
    name,
    'N',
    text,
    (m) => none?.(m.after.v!, m.after.R!, m.g) ?? value(m.after.m!, m.after.v!, m.after.R!, m.g),
    (m) => [
      { text: up ? 'בתחתית מרכז המעגל נמצא מעל הגוף, ולכן הכוח כלפי מעלה גדול מהמשקל:' : 'בראש המעגל מרכז המעגל נמצא מתחת לגוף:' },
      line('לפי החוק השני בכיוון אל המרכז:', id.startsWith('T') ? 'T' : 'N', formula, formula.replace('m', n(m.after.m!)).replace('v²', `${n(m.after.v!)}²`).replace('R', n(m.after.R!)).replace('g', n(m.g)), value(m.after.m!, m.after.v!, m.after.R!, m.g), 'N'),
    ],
  )

const vertical: Topic = {
  id: 'circle-vertical',
  group: 'תנועה מעגלית',
  name: 'מעגל אנכי',
  about: 'הכוח בתחתית, בראש גבעה ובראש לולאה, והמהירות הקריטית. המהירות בנקודה נתונה.',
  story: 'קרון עובר בנקודה במסלול מעגלי אנכי.',
  bodies: [{ label: 'איזה גוף נע?', start: wagon }],
  fields: [
    field('R', 'רדיוס המסלול', 'm', 10, { positive: true, gender: 'm' }),
    field('v', 'המהירות בנקודה', 'm/s', 15, { min0: true }),
    field('m', 'המסה', 'kg', 200, { positive: true }),
  ],
  begin: ({ values: { R, v, m } }) => ({ t: 0, R: R!, v: v!, m: m! }),
  derive: () => {},
  axes: [],
  changes: [
    { id: 'v', name: () => 'המהירות בנקודה משתנה', fields: [field('v', 'המהירות החדשה', 'm/s', 20, { min0: true })], text: (names, { v }) => `מהירות ${the(names[0]!)} בנקודה היא ${q(v!, 'm/s')}`, apply: (s, { v }) => void (s.v = v!) },
    newRadius,
    newMass,
  ],
  ends: [],
  asks: [
    point('Nbottom', 'הכוח מהמסלול בתחתית', (who) => `מהו הכוח שהמסלול מפעיל על ${the(who)} בתחתית המעגל?`, true, 'm · (g + v² / R)', (m, v, R, g) => m * (g + (v * v) / R)),
    point('Ncrest', 'הכוח מהמסלול בראש גבעה', (who) => `${the(who)} ${by(who, 'עובר', 'עוברת', 'עוברים')} בראש גבעה עגולה. מהו הכוח הנורמלי?`, false, 'm · (g − v² / R)', (m, v, R, g) => m * (g - (v * v) / R), (v, R, g) => (v * v > g * R + 1e-9 ? 'במהירות כזאת הגוף ניתק מהגבעה. הקטינו את המהירות.' : null)),
    point('Ntop', 'הכוח מהמסלול בראש לולאה', (who) => `${the(who)} ${by(who, 'נמצא', 'נמצאת', 'נמצאים')} בראש לולאה, מצידה הפנימי. מהו הכוח שהמסלול מפעיל?`, false, 'm · (v² / R − g)', (m, v, R, g) => m * ((v * v) / R - g), (v, R, g) => (v * v < g * R - 1e-9 ? 'במהירות כזאת הגוף לא נשאר על המסלול בראש. הגדילו את המהירות.' : null)),
    point('Ttop', 'המתיחות בראש, כשהגוף קשור בחבל', (who) => `${the(who)} ${by(who, 'קשור', 'קשורה', 'קשורים')} בחבל שאורכו כרדיוס. מהי המתיחות בנקודה העליונה?`, false, 'm · (v² / R − g)', (m, v, R, g) => m * ((v * v) / R - g), (v, R, g) => (v * v < g * R - 1e-9 ? 'במהירות כזאת החבל מתרפה לפני הראש. הגדילו את המהירות.' : null)),
    ask('vc', 'כוחות במעגל אנכי', 'המהירות הקריטית בראש', 'm/s', () => 'מהי המהירות הקטנה ביותר בראש המעגל שבה הגוף עדיין משלים את הסיבוב?', (m) => Math.sqrt(m.g * m.after.R!), (m) => [line('בגבול רק המשקל פונה אל המרכז:', 'v', '√(g · R)', `√(${n(m.g)} · ${n(m.after.R!)})`, Math.sqrt(m.g * m.after.R!), 'm/s')]),
  ],
  givens: ({ names: [who], values: { R, v, m } }) => [`רדיוס המסלול ${q(R!, 'm')}, ומסת ${the(who!)} ${q(m!, 'kg')}.`, `מהירות ${the(who!)} בנקודה היא ${q(v!, 'm/s')}.`],
  gravity: true,
  goes: () => '',
  recap: (names, s) => `מהירות ${the(names[0]!)} בנקודה היא ${q(s.v!, 'm/s')}`,
}

export const circleTopics: Topic[] = [flat, vertical]
