import { forcesScene } from '../../src/engine/scenes'
import { clean, frictionForce, G, horizontalHold, tableAndHanging, weight } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'
import { part } from '../section'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

const FORCE = { unit: 'ניוטון', sign: 'N' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const v = (value: number) => f(clean(value))

type Box = { mass: number; mus: number }
type Push = Box & { part: number }
type Start = { mass: number; muk: number; mus: number; a: number }
type Limit = { mu: number }
type Ride = { mass: number; mu: number; a: number }
type Stack = { top: number; bottom: number; mu: number }
type Slope = { mass: number; angle: number; sin: number; cos: number }
type Climb = Slope & { a: number }
type Drag = Slope & { mu: number }
type Rough = { front: number; back: number; mu: number; a: number }
type Three = { first: number; second: number; third: number; a: number }
type Hang = { table: number; hanging: number; mu: number }

const most = (n: Box) => frictionForce(n.mus, n.mass)
const gentle = (n: Push) => clean((most(n) * n.part) / 10)

export const maxStatic: Sections<Box> = {
  // בסיפור זה ארון בפתח, ולא ארגז
  scene: (n) =>
    forcesScene({
      label: 'דוחפים ארון שחוסם את הפתח, והחיכוך מתנגד',
      decor: (c, { cx, ground }) => {
        c.strokeStyle = '#8a6a45'
        c.lineWidth = 7
        c.strokeRect(cx - 34, ground - 92, 68, 92)
      },
      bodies: [{ look: 'cupboard', text: `${n.mass} kg`, forces: [{ to: 'right', size: 1, text: 'F = ?' }, { to: 'left', size: 1, text: 'f', color: '#0a5cbd' }] }],
    }),
  intro: (n) => `ארון של ${n.mass} ק״ג חוסם את הפתח. מקדם החיכוך הסטטי שלו עם הרצפה ${n.mus}. (g = ${G})`,
  parts: [
    part<Box>({ weight: 1, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'מה הנורמל שהרצפה מפעילה?', answer: (n) => weight(n.mass),
      hint: 'רצפה ישרה.', how: 'שווה למשקל.', math: (n) => `N = ${n.mass} · ${G}` }),
    part<Box>({ weight: 2, ...FORCE, sym: 'F', uses: ['N'], got: 'הגבול:', ask: () => 'מה הדחיפה הגדולה ביותר שלא תזיז אותו?', answer: most,
      hint: 'מקדם כפול נורמל.', how: 'הגבול של החיכוך הסטטי.', math: (n) => `F = ${n.mus} · ${v(weight(n.mass))}` }),
    part<Box>({ weight: 2, ...FORCE, sym: 'fₛ', uses: ['F'], got: 'החיכוך בחצי דחיפה:', ask: () => 'דוחפים רק בחצי מהכוח הזה, והארון לא זז. מה כוח החיכוך עכשיו?', answer: (n) => most(n) / 2,
      hint: 'הארון לא זז.', how: 'החיכוך שווה לדחיפה.', math: (n) => `fₛ = ${v(most(n))} / 2`,
      mistakes: (n) => [{ value: most(n), explain: 'זה הגבול, לא החיכוך בפועל.' }] }),
  ],
}

export const below: Sections<Push> = {
  intro: (n) => `ארגז ציוד של ${n.mass} ק״ג, מקדם החיכוך הסטטי ${n.mus}. דוחפים אותו בכוח אופקי של ${f(gentle(n))} ניוטון. (g = ${G})`,
  parts: [
    part<Push>({ weight: 2, ...FORCE, sym: 'F', got: 'הגבול:', ask: () => 'מה הגבול של החיכוך הסטטי?', answer: most,
      hint: 'מקדם כפול נורמל.', how: 'מקדם כפול משקל.', math: (n) => `F = ${n.mus} · ${v(weight(n.mass))}` }),
    part<Push>({ weight: 2, ...FORCE, sym: 'fₛ', uses: ['F'], got: 'החיכוך עכשיו:', ask: () => 'מה כוח החיכוך עכשיו?', answer: gentle,
      hint: 'האם הדחיפה עברה את הגבול?', how: 'מתחת לגבול החיכוך שווה לדחיפה.', math: (n) => `fₛ = ${v(gentle(n))}`,
      mistakes: (n) => [{ value: most(n), explain: 'הגוף עומד, ולכן החיכוך רק מאזן את הדחיפה.' }] }),
    part<Push>({ weight: 3, ...FORCE, sym: 'F₂', uses: ['F'], got: 'כמה חסר:', ask: () => 'בכמה צריך להגדיל את הדחיפה כדי להגיע לגבול?', answer: (n) => clean(most(n) - gentle(n)),
      hint: 'גבול פחות דחיפה.', how: 'מחסרים.', math: (n) => `F₂ = ${v(most(n))} − ${v(gentle(n))}` }),
  ],
}

const hardPush = (n: Start) => clean(frictionForce(n.muk, n.mass) + n.mass * n.a)

export const start: Sections<Start> = {
  intro: (n) => `ארגז של ${n.mass} ק״ג. מקדם החיכוך הסטטי ${n.mus} והקינטי ${n.muk}. דוחפים אותו בכוח אופקי של ${f(hardPush(n))} ניוטון. (g = ${G})`,
  parts: [
    part<Start>({ weight: 2, ...FORCE, sym: 'F', got: 'הגבול הסטטי:', ask: () => 'איזה כוח צריך לעבור כדי שיתחיל לזוז?', answer: (n) => frictionForce(n.mus, n.mass),
      hint: 'המקדם הסטטי.', how: 'מקדם סטטי כפול משקל.', math: (n) => `F = ${n.mus} · ${v(weight(n.mass))}` }),
    part<Start>({ weight: 2, ...FORCE, sym: 'fₖ', got: 'החיכוך בתנועה:', ask: () => 'הדחיפה גדולה מספיק, והארגז זז. מה כוח החיכוך עכשיו?', answer: (n) => frictionForce(n.muk, n.mass),
      hint: 'המקדם הקינטי.', how: 'מקדם קינטי כפול משקל.', math: (n) => `fₖ = ${n.muk} · ${v(weight(n.mass))}` }),
    part<Start>({ weight: 3, ...ACCEL, sym: 'a', uses: ['fₖ'], got: 'התאוצה:', ask: () => 'מה התאוצה שלו?', answer: (n) => n.a,
      hint: 'החוק השני.', how: 'דחיפה פחות חיכוך, חלקי המסה.', math: (n) => `a = (${v(hardPush(n))} − ${v(frictionForce(n.muk, n.mass))}) / ${n.mass}` }),
  ],
}

export const truckLimit: Sections<Limit> = {
  intro: (n) => `ארגז תרופות עומד על משאית, ומקדם החיכוך הסטטי ביניהם ${n.mu}. (g = ${G})`,
  parts: [
    part<Limit>({ weight: 2, ...ACCEL, sym: 'a', got: 'התאוצה המקסימלית:', ask: () => 'כמה מהר המשאית יכולה להאיץ בלי שהארגז יחליק?', answer: (n) => clean(n.mu * G),
      hint: 'רק החיכוך מאיץ את הארגז.', how: 'מקדם כפול g.', math: (n) => `a = ${n.mu} · ${G}` }),
    part<Limit>({ weight: 1, unit: 'מטר לשנייה', sign: 'm/s', sym: 'u', uses: ['a'], got: 'המהירות אחרי 2 שניות:', ask: () => 'המשאית יוצאת ממנוחה ומאיצה בדיוק בתאוצה הזאת. מה המהירות שלה אחרי 2 שניות?', answer: (n) => clean(2 * n.mu * G),
      hint: 'תאוצה כפול זמן.', how: 'כופלים.', math: (n) => `u = ${v(n.mu * G)} · 2` }),
  ],
}

export const truckRide: Sections<Ride> = {
  intro: (n) => `ארגז של ${n.mass} ק״ג מונח על משאית שמאיצה ב־${n.a} מטר לשנייה בריבוע. מקדם החיכוך הסטטי ${n.mu}, והארגז לא מחליק.`,
  parts: [
    part<Ride>({ weight: 2, ...FORCE, sym: 'fₛ', got: 'החיכוך:', ask: () => 'מה כוח החיכוך על הארגז?', answer: (n) => n.mass * n.a,
      hint: 'זה הכוח האופקי היחיד.', how: 'החוק השני.', math: (n) => `fₛ = ${n.mass} · ${n.a}` }),
    part<Ride>({ weight: 2, ...FORCE, sym: 'F', got: 'הגבול:', ask: () => `מה הגבול של החיכוך? (g = ${G})`, answer: (n) => clean(n.mu * n.mass * G),
      hint: 'מקדם כפול משקל.', how: 'הגבול.', math: (n) => `F = ${n.mu} · ${n.mass} · ${G}` }),
    part<Ride>({ weight: 2, ...ACCEL, sym: 'a', uses: ['F'], got: 'התאוצה שבה יחליק:', ask: () => 'מעל איזו תאוצה הארגז יתחיל להחליק?', answer: (n) => clean(n.mu * G),
      hint: 'הגבול חלקי המסה.', how: 'החוק השני: הגבול של החיכוך חלקי המסה.', math: (n) => `a = ${v(n.mu * n.mass * G)} / ${n.mass}` }),
  ],
}

export const board: Sections<Stack> = {
  intro: (n) => `ארגז של ${n.top} ק״ג מונח על לוח של ${n.bottom} ק״ג, והלוח על קרח חלק. מקדם החיכוך הסטטי ביניהם ${n.mu}. (g = ${G})`,
  parts: [
    part<Stack>({ weight: 1, ...FORCE, sym: 'fₛ', got: 'החיכוך המקסימלי:', ask: () => 'מה החיכוך המקסימלי שהלוח יכול להפעיל על הארגז?', answer: (n) => clean(n.mu * n.top * G),
      hint: 'מקדם כפול משקל הארגז.', how: 'כופלים.', math: (n) => `fₛ = ${n.mu} · ${n.top} · ${G}` }),
    part<Stack>({ weight: 2, ...ACCEL, sym: 'a', uses: ['fₛ'], got: 'התאוצה המקסימלית:', ask: () => 'מה התאוצה הגדולה ביותר של הארגז?', answer: (n) => clean(n.mu * G),
      hint: 'החיכוך חלקי מסת הארגז.', how: 'החוק השני על הארגז לבדו.', math: (n) => `a = ${v(n.mu * n.top * G)} / ${n.top}` }),
    part<Stack>({ weight: 3, ...FORCE, sym: 'F', uses: ['a'], got: 'הכוח המקסימלי:', ask: () => 'מה הכוח הגדול ביותר שבו אפשר למשוך את הלוח כך שיזוזו יחד?', answer: (n) => clean((n.top + n.bottom) * n.mu * G),
      hint: 'החוק השני על שניהם.', how: 'מסה כוללת כפול תאוצה.', math: (n) => `F = ${n.top + n.bottom} · ${v(n.mu * G)}`,
      mistakes: (n) => [{ value: clean(n.top * n.mu * G), explain: 'צריך להאיץ גם את הלוח.' }] }),
  ],
}

const along = (n: Slope) => clean(weight(n.mass) * n.sin)
const given = (n: Slope) => `(g = ${G}, sin ${n.angle}° = ${n.sin}, cos ${n.angle}° = ${n.cos})`
const climbPull = (n: Climb) => clean(along(n) + n.mass * n.a)

export const climb: Sections<Climb> = {
  intro: (n) => `מושכים ארגז של ${n.mass} ק״ג במעלה רמפה חלקה בזווית ${n.angle} מעלות, בכוח של ${f(climbPull(n))} ניוטון לאורך הרמפה. ${given(n)}`,
  parts: [
    part<Climb>({ weight: 2, ...FORCE, sym: 'F₁', got: 'הכובד במורד:', ask: () => 'איזה חלק מהמשקל מושך במורד?', answer: along,
      hint: 'משקל כפול סינוס.', how: 'כופלים.', math: (n) => `F₁ = ${v(weight(n.mass))} · ${n.sin}` }),
    part<Climb>({ weight: 3, ...ACCEL, sym: 'a', uses: ['F₁'], got: 'התאוצה:', ask: () => 'מה התאוצה של הארגז?', answer: (n) => n.a,
      hint: 'שקול לאורך המדרון.', how: 'הכוח פחות הכובד במורד, חלקי המסה.', math: (n) => `a = (${v(climbPull(n))} − ${v(along(n))}) / ${n.mass}` }),
    part<Climb>({ weight: 2, ...FORCE, sym: 'F₂', uses: ['F₁'], got: 'למהירות קבועה:', ask: () => 'בהמשך הרמפה רוצים שהארגז יעלה במהירות קבועה. באיזה כוח צריך למשוך?', answer: along,
      hint: 'תאוצה אפס.', how: 'רק מאזנים את הכובד במורד.', math: (n) => `F₂ = ${v(along(n))}` }),
  ],
}

const rub = (n: Drag) => clean(n.mu * weight(n.mass) * n.cos)

export const dragUp: Sections<Drag> = {
  intro: (n) => `גוררים ארגז של ${n.mass} ק״ג במעלה רמפה בזווית ${n.angle} מעלות, במהירות קבועה. מקדם החיכוך ${n.mu}. ${given(n)}`,
  parts: [
    part<Drag>({ weight: 2, ...FORCE, sym: 'F₁', got: 'הכובד במורד:', ask: () => 'איזה חלק מהמשקל מושך במורד?', answer: along,
      hint: 'משקל כפול סינוס.', how: 'כופלים.', math: (n) => `F₁ = ${v(weight(n.mass))} · ${n.sin}` }),
    part<Drag>({ weight: 2, ...FORCE, sym: 'N', got: 'הנורמל:', ask: () => 'באיזה כוח הרמפה דוחפת את הארגז, בניצב אליה?', answer: (n) => clean(weight(n.mass) * n.cos),
      hint: 'משקל כפול קוסינוס.', how: 'כופלים.', math: (n) => `N = ${v(weight(n.mass))} · ${n.cos}` }),
    part<Drag>({ weight: 2, ...FORCE, sym: 'fₖ', uses: ['N'], got: 'החיכוך:', ask: () => 'מה כוח החיכוך?', answer: rub,
      hint: 'מקדם כפול נורמל.', how: 'כופלים.', math: (n) => `fₖ = ${n.mu} · ${v(weight(n.mass) * n.cos)}` }),
    part<Drag>({ weight: 3, ...FORCE, sym: 'F', uses: ['F₁', 'fₖ'], got: 'הכוח הגורר:', ask: () => 'באיזה כוח גוררים את הארגז לאורך הרמפה?', answer: (n) => clean(along(n) + rub(n)),
      hint: 'הכובד והחיכוך שניהם במורד.', how: 'מחברים.', math: (n) => `F = ${v(along(n))} + ${v(rub(n))}`,
      mistakes: (n) => [{ value: clean(along(n) - rub(n)), explain: 'כשעולים החיכוך פונה במורד.' }] }),
  ],
}

export const barrel: Sections<Slope> = {
  intro: (n) => `חבית מים של ${n.mass} ק״ג עומדת על מדרון חלק בזווית ${n.angle} מעלות, ואתם מחזיקים אותה בכוח אופקי. ${given(n)}`,
  parts: [
    part<Slope>({ weight: 2, ...FORCE, sym: 'F₁', got: 'הכובד במורד:', ask: () => 'איזה חלק מהמשקל מושך במורד?', answer: along,
      hint: 'משקל כפול סינוס.', how: 'כופלים.', math: (n) => `F₁ = ${v(weight(n.mass))} · ${n.sin}` }),
    part<Slope>({ weight: 3, ...FORCE, sym: 'F', uses: ['F₁'], got: 'הכוח האופקי:', ask: () => 'באיזה כוח אופקי מחזיקים את החבית במקום?', answer: (n) => horizontalHold(n.mass, n.sin, n.cos),
      hint: 'רק F · cosθ פועל לאורך המדרון.', how: 'מבודדים את הכוח.', math: (n) => `F = ${v(along(n))} / ${n.cos}`,
      mistakes: (n) => [{ value: along(n), explain: 'כוח אופקי צריך להיות גדול יותר.' }] }),
    part<Slope>({ weight: 3, ...FORCE, sym: 'N', uses: ['F'], got: 'הנורמל:', ask: () => 'באיזה כוח המדרון דוחף את החבית, בניצב אליו?', answer: (n) => clean(weight(n.mass) * n.cos + horizontalHold(n.mass, n.sin, n.cos) * n.sin),
      hint: 'גם המשקל וגם הכוח האופקי לוחצים את החבית אל המדרון.', how: 'החלק של המשקל שניצב למדרון, ועוד החלק של הכוח האופקי שניצב לו.', math: (n) => `N = ${v(weight(n.mass))} · ${n.cos} + ${v(horizontalHold(n.mass, n.sin, n.cos))} · ${n.sin}`,
      mistakes: (n) => [{ value: clean(weight(n.mass) * n.cos), explain: 'שכחת שגם הכוח האופקי לוחץ את החבית אל המדרון.' }] }),
  ],
}

export const roughPair: Sections<Rough> = {
  intro: (n) => `מושכים שני ארגזים קשורים, ${n.front} ק״ג מקדימה ו־${n.back} ק״ג מאחור, בכוח של ${v((n.front + n.back) * (n.a + n.mu * G))} ניוטון. מקדם החיכוך של שניהם ${n.mu}. (g = ${G})`,
  parts: [
    part<Rough>({ weight: 2, ...FORCE, sym: 'fₖ', got: 'החיכוך על שניהם:', ask: () => 'מה החיכוך על שני הארגזים יחד?', answer: (n) => clean(n.mu * (n.front + n.back) * G),
      hint: 'מקדם כפול המשקל הכולל.', how: 'כופלים.', math: (n) => `fₖ = ${n.mu} · ${n.front + n.back} · ${G}` }),
    part<Rough>({ weight: 2, ...ACCEL, sym: 'a', uses: ['fₖ'], got: 'התאוצה:', ask: () => 'מה התאוצה?', answer: (n) => n.a,
      hint: 'החוק השני על שניהם.', how: 'הכוח המושך פחות החיכוך, חלקי המסה הכוללת.', math: (n) => `a = (${v((n.front + n.back) * (n.a + n.mu * G))} − ${v(n.mu * (n.front + n.back) * G)}) / ${n.front + n.back}` }),
    part<Rough>({ weight: 3, ...FORCE, sym: 'T', uses: ['a'], got: 'המתיחות:', ask: () => 'מה המתיחות בחבל?', answer: (n) => clean(n.back * (n.a + n.mu * G)),
      hint: 'על האחורי: מתיחות קדימה וחיכוך אחורה.', how: 'מסה כפול תאוצה, ועוד החיכוך שלו.', math: (n) => `T = ${n.back} · ${n.a} + ${v(n.mu * n.back * G)}`,
      mistakes: (n) => [{ value: n.back * n.a, explain: 'החבל צריך גם לנצח את החיכוך.' }] }),
  ],
}

export const chain: Sections<Three> = {
  intro: (n) => `שלושה קרונות אספקה קשורים: ${n.first} ק״ג בראש, אחריו ${n.second} ק״ג ואחריו ${n.third} ק״ג. מושכים את הראשון בכוח של ${(n.first + n.second + n.third) * n.a} ניוטון, בלי חיכוך.`,
  parts: [
    part<Three>({ weight: 1, ...ACCEL, sym: 'a', got: 'התאוצה:', ask: () => 'מה התאוצה של הקרונות?', answer: (n) => n.a,
      hint: 'כולם יחד.', how: 'כוח חלקי המסה הכוללת.', math: (n) => `a = ${(n.first + n.second + n.third) * n.a} / ${n.first + n.second + n.third}` }),
    part<Three>({ weight: 2, ...FORCE, sym: 'T₁', uses: ['a'], got: 'החבל הראשון:', ask: () => 'מה המתיחות בחבל שבין הראשון לשני?', answer: (n) => (n.second + n.third) * n.a,
      hint: 'הוא מושך שני קרונות.', how: 'מסה שמאחור כפול תאוצה.', math: (n) => `T₁ = ${n.second + n.third} · ${n.a}` }),
    part<Three>({ weight: 2, ...FORCE, sym: 'T₂', uses: ['a'], got: 'החבל האחרון:', ask: () => 'ומה המתיחות בחבל שבין השני לשלישי?', answer: (n) => n.third * n.a,
      hint: 'הוא מושך קרון אחד.', how: 'מסת האחרון כפול תאוצה.', math: (n) => `T₂ = ${n.third} · ${n.a}` }),
  ],
}

const hang = (n: Hang) => tableAndHanging({ table: n.table, hanging: n.hanging, coefficient: n.mu })

export const well: Sections<Hang> = {
  intro: (n) => `ארגז של ${n.table} ק״ג על שולחן קשור דרך גלגלת לדלי של ${n.hanging} ק״ג שתלוי מעל הבאר. מקדם החיכוך עם השולחן ${n.mu}. (g = ${G})`,
  parts: [
    part<Hang>({ weight: 2, ...FORCE, sym: 'fₖ', got: 'החיכוך:', ask: () => 'מה החיכוך על הארגז?', answer: (n) => clean(n.mu * n.table * G),
      hint: 'מקדם כפול משקל הארגז.', how: 'כופלים.', math: (n) => `fₖ = ${n.mu} · ${n.table} · ${G}` }),
    part<Hang>({ weight: 3, ...ACCEL, sym: 'a', uses: ['fₖ'], got: 'התאוצה:', ask: () => 'מה התאוצה?', answer: (n) => hang(n).acceleration,
      hint: 'משקל הדלי פחות החיכוך, חלקי שתי המסות.', how: 'החוק השני על שניהם.', math: (n) => `a = (${v(n.hanging * G)} − ${v(n.mu * n.table * G)}) / ${n.table + n.hanging}` }),
    part<Hang>({ weight: 3, ...FORCE, sym: 'T', uses: ['a'], got: 'המתיחות:', ask: () => 'מה המתיחות בחבל?', answer: (n) => hang(n).tension,
      hint: 'על הדלי: משקל למטה ומתיחות למעלה.', how: 'משקל פחות מסה כפול תאוצה.', math: (n) => `T = ${v(n.hanging * G)} − ${n.hanging} · ${v(hang(n).acceleration)}`,
      mistakes: (n) => [{ value: clean(n.hanging * G), explain: 'הדלי מאיץ, ולכן המתיחות קטנה ממשקלו.' }] }),
  ],
}
