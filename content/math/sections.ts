import { formatNumber as f } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'
import { qty, trig } from '../quantity'
import { part } from '../section'
import { ladderScene, rampScene, sightScene, type Ladder, type Sight } from './1-trig'
import { eastOf, northOf, pullScene, ropeScene, speedOf, sumOf, windScene, type Rope, type Two, type Wind } from './2-vectors'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

const METER = { unit: 'מטר', sign: 'm' }
const NEWTON = { unit: 'ניוטון', sign: 'N' }
const near = (x: number) => Math.round(x * 100) / 100

export const ladder: Sections<Ladder> = {
  intro: (n) => `סולם באורך ${qty(n.r, 'm')} נשען על קיר אנכי, ויוצר זווית של ${n.angle}° עם הקרקע. ${trig(n)}`,
  whole: 0,
  scene: ladderScene,
  parts: [
    part<Ladder>({ weight: 1, ...METER, sym: 'y', got: 'הגובה על הקיר:', ask: () => 'לאיזה גובה על הקיר מגיע ראש הסולם?', answer: (n) => near(n.r * n.sin),
      hint: 'הגובה נמצא מול הזווית.', how: 'היתר כפול הסינוס.', math: (n) => `y = ${n.r} · ${n.sin}` }),
    part<Ladder>({ weight: 2, ...METER, sym: 'x', got: 'המרחק מהקיר:', ask: () => 'באיזה מרחק מהקיר נמצאת תחתית הסולם?', answer: (n) => near(n.r * n.cos),
      hint: 'המרחק נמצא ליד הזווית.', how: 'היתר כפול הקוסינוס.', math: (n) => `x = ${n.r} · ${n.cos}`,
      mistakes: (n) => [{ value: n.r * n.sin, explain: 'זה הגובה על הקיר.' }] }),
  ],
}

export const ramp: Sections<Ladder> = {
  intro: (n) => `בונים רמפה ישרה אל מרפסת בגובה ${qty(near(n.r * n.sin), 'm')}, בזווית של ${n.angle}° מעל הקרקע. ${trig(n)}`,
  whole: 0,
  scene: rampScene,
  parts: [
    part<Ladder>({ weight: 2, ...METER, sym: 'r', got: 'אורך הרמפה:', ask: () => 'מה אורך הרמפה?', answer: (n) => n.r,
      hint: 'הרמפה היא היתר. בודדו אותה מתוך הסינוס.', how: 'הגובה חלקי הסינוס.', math: (n) => `r = ${f(near(n.r * n.sin))} / ${n.sin}` }),
    part<Ladder>({ weight: 3, ...METER, sym: 'x', uses: ['r'], got: 'המרחק האופקי:', ask: () => 'באיזה מרחק אופקי מקיר המרפסת מתחילה הרמפה?', answer: (n) => near(n.r * n.cos),
      hint: 'זה הניצב שליד הזווית.', how: 'אורך הרמפה כפול הקוסינוס.', math: (n) => `x = ${n.r} · ${n.cos}` }),
  ],
}

export const tree: Sections<Sight> = {
  intro: (n) => `עומדים במרחק ${qty(n.d, 'm')} מגזע של עץ, ורואים מגובה הקרקע את צמרתו בזווית של 37° מעל האופק. (\u2066tan37° = 0.75\u2069, \u2066cos37° = 0.8\u2069)`,
  whole: 0,
  scene: sightScene,
  parts: [
    part<Sight>({ weight: 3, ...METER, sym: 'h', got: 'גובה העץ:', ask: () => 'מה גובה העץ?', answer: (n) => n.d * 0.75,
      hint: 'טנגנס: מול הזווית חלקי ליד הזווית.', how: 'המרחק כפול הטנגנס.', math: (n) => `h = ${n.d} · 0.75` }),
    part<Sight>({ weight: 4, ...METER, sym: 'r', got: 'המרחק אל הצמרת:', ask: () => 'מה המרחק בקו ישר מהעיניים שלכם אל צמרת העץ?', answer: (n) => near(n.d / 0.8),
      hint: 'זה היתר, והמרחק מהגזע נמצא ליד הזווית.', how: 'המרחק חלקי הקוסינוס.', math: (n) => `r = ${n.d} / 0.8`,
      mistakes: (n) => [{ value: n.d * 0.8, explain: 'היתר ארוך מהניצב, ולכן מחלקים בקוסינוס ולא כופלים.' }] }),
  ],
}

export const rope: Sections<Rope> = {
  intro: (n) => `גוררים ארגז בחבל בכוח של ${qty(n.F, 'N')}, והחבל יוצר זווית של ${n.angle}° מעל האופק. ${trig(n)}`,
  whole: 0,
  scene: ropeScene,
  parts: [
    part<Rope>({ weight: 1, ...NEWTON, sym: 'Fₓ', got: 'הרכיב האופקי:', ask: () => 'מה גודל הרכיב האופקי של הכוח?', answer: (n) => near(n.F * n.cos),
      hint: 'ליד הזווית: קוסינוס.', how: 'הכוח כפול הקוסינוס.', math: (n) => `Fₓ = ${n.F} · ${n.cos}` }),
    part<Rope>({ weight: 2, ...NEWTON, sym: 'Fᵧ', got: 'הרכיב האנכי:', ask: () => 'מה גודל הרכיב האנכי של הכוח?', answer: (n) => near(n.F * n.sin),
      hint: 'מול הזווית: סינוס.', how: 'הכוח כפול הסינוס.', math: (n) => `Fᵧ = ${n.F} · ${n.sin}` }),
  ],
}

export const wind: Sections<Wind> = {
  intro: (n) => `רחפן טס מזרחה במהירות ${qty(n.east, 'm/s')}, ורוח דוחפת אותו צפונה במהירות ${qty(n.north, 'm/s')}.`,
  whole: 0,
  scene: windScene,
  parts: [
    part<Wind>({ weight: 2, unit: 'מטר לשנייה', sign: 'm/s', sym: 'v', got: 'גודל המהירות:', ask: () => 'מה גודל המהירות של הרחפן ביחס לקרקע?', answer: speedOf,
      hint: 'שני כיוונים ניצבים: פיתגורס.', how: 'שורש של סכום הריבועים.', math: (n) => `v = √(${n.east}² + ${n.north}²)`,
      mistakes: (n) => [{ value: n.east + n.north, explain: 'המהירויות בכיוונים שונים, ולכן לא מחברים את הגדלים.' }] }),
    part<Wind>({ weight: 3, ...METER, sym: 'r', uses: ['v'], got: 'ההעתק אחרי 10 שניות:', ask: () => `מה גודל ההעתק של הרחפן אחרי ${qty(10, 's')}?`, answer: (n) => near(speedOf(n) * 10),
      hint: 'המהירות קבועה.', how: 'מהירות כפול זמן.', math: (n) => `r = ${f(speedOf(n))} · 10` }),
  ],
}

export const two: Sections<Two> = {
  intro: (n) =>
    `שני עובדים מושכים ארגז. הראשון בכוח של ${qty(n.F1, 'N')} מזרחה, והשני בכוח של ${qty(n.F2, 'N')} בזווית של ${n.angle}° מהמזרח אל הצפון. ${trig(n)}`,
  whole: 0,
  scene: pullScene,
  parts: [
    part<Two>({ weight: 3, ...NEWTON, sym: 'Fₓ', got: 'הרכיב מזרחה:', ask: () => 'מה גודל הרכיב של שקול הכוחות בכיוון מזרח?', answer: eastOf,
      hint: 'הכוח הראשון כולו מזרחה, ומהשני רק חלק.', how: 'מחברים את הרכיבים מזרחה.', math: (n) => `Fₓ = ${n.F1} + ${n.F2} · ${n.cos}` }),
    part<Two>({ weight: 3, ...NEWTON, sym: 'Fᵧ', got: 'הרכיב צפונה:', ask: () => 'מה גודל הרכיב של שקול הכוחות בכיוון צפון?', answer: northOf,
      hint: 'רק לכוח השני יש רכיב צפונה.', how: 'הכוח כפול הסינוס.', math: (n) => `Fᵧ = ${n.F2} · ${n.sin}` }),
    part<Two>({ weight: 4, ...NEWTON, sym: 'F', uses: ['Fₓ', 'Fᵧ'], got: 'גודל השקול:', ask: () => 'מה גודל שקול הכוחות שהעובדים מפעילים?', answer: sumOf,
      hint: 'שני רכיבים ניצבים: פיתגורס.', how: 'שורש של סכום הריבועים.', math: (n) => `F = √(${f(eastOf(n))}² + ${f(northOf(n))}²)` }),
  ],
}
