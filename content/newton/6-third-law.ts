import { drawThing } from '../../src/engine/things'
import { BLUE } from '../../src/engine/scene'
import { forcesScene } from '../../src/engine/scenes'
import { acceleration } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Crash = { truck: number; car: number; force: number }
type Skaters = { m1: number; m2: number; force: number }
type Ratio = { m1: number; a1: number; m2: number }

export const thirdLaw: Subtopic = {
  id: 'newton-6',
  title: 'החוק השלישי',
  lesson: {
    idea: [
      'דחפו קיר, והקיר דוחף אתכם בחזרה. אם אתם על גלגיליות, אתם תזוזו אחורה.',
      'כוחות באים תמיד בזוגות: אם גוף אחד דוחף גוף שני, השני דוחף אותו באותו כוח בדיוק ובכיוון ההפוך.',
    ],
    formulas: [
      { math: 'F₁ = −F₂', text: 'שני הכוחות שווים בגודל ומנוגדים בכיוון' },
      { math: 'm₁ · a₁ = m₂ · a₂', text: 'אותו כוח, ולכן הקל יותר מקבל תאוצה גדולה יותר' },
    ],
    symbols: [
      { sign: 'F₁, F₂', meaning: 'הכוח על כל אחד מהגופים', unit: 'ניוטון' },
      { sign: 'm₁, m₂', meaning: 'המסות', unit: 'קילוגרם' },
      { sign: 'a₁, a₂', meaning: 'גודלי התאוצות', unit: 'מטר לשנייה בריבוע' },
    ],
    changes: [
      { change: 'אחד הגופים כבד פי 2', result: 'הכוח עליו זהה, ולכן התאוצה שלו קטנה פי 2.' },
      { change: 'דוחפים חזק יותר', result: 'שני הכוחות גדלים יחד, ושני הגופים מאיצים יותר.' },
      {
        change: 'למה הכוחות לא מתבטלים?',
        result: 'כי כל אחד מהם פועל על גוף אחר. שקול מחשבים רק מהכוחות שפועלים על אותו גוף.',
      },
    ],
    explore: explorer({
      inputs: {
        F: { name: 'כוח הדחיפה', unit: 'ניוטון', min: 60, max: 240, step: 20, start: 120 },
        m: { name: 'המסה של מי שנדחף', unit: 'ק״ג', min: 20, max: 100, step: 10, start: 40 },
      },
      result: { name: 'התאוצה שלו', unit: 'מטר לשנייה בריבוע', value: (n) => acceleration(n.F, n.m) },
      math: (n) => `a = ${n.F} / ${n.m} = ${f(acceleration(n.F, n.m))} m/s²`,
    }),
  },
  templates: [
    template<Crash>({
      id: 'newton-6-crash',
      difficulty: 'easy',
      numbers: (rng) => ({ truck: int(rng, 8, 20) * 1000, car: int(rng, 10, 15) * 100, force: int(rng, 10, 60) * 1000 }),
      text: (n) =>
        `משאית של ${n.truck} ק״ג נוגעת מאחור במכונית של ${n.car} ק״ג, ומפעילה עליה כוח של ${n.force} ניוטון. מה גודל הכוח שהמכונית מפעילה על המשאית באותו רגע?`,
      unit: 'ניוטון',
      answer: (n) => n.force,
      hint: () => 'חשבו על החוק השלישי. האם המסה משנה כאן?',
      solution: (n) => [
        { text: 'הכוחות שני גופים מפעילים זה על זה תמיד שווים, גם כשהמסות שונות מאוד.', math: `F = ${n.force} N` },
      ],
      mistakes: (n) => [
        { value: 0, explain: 'גם המכונית מפעילה כוח. לכל כוח יש כוח תגובה שווה לו.' },
        {
          value: (n.force * n.car) / n.truck,
          explain: 'המסה לא משנה את הכוח. היא משנה רק את התאוצה שכל אחת מקבלת.',
        },
        {
          value: (n.force * n.truck) / n.car,
          explain: 'המסה לא משנה את הכוח. היא משנה רק את התאוצה שכל אחת מקבלת.',
        },
      ],
      scene: (n) =>
        forcesScene({
          label: 'משאית דוחפת מכונית, והמכונית דוחפת בחזרה',
          touching: true,
          move: { kind: 'along', a: 2 },
          bodies: [
            { text: '', look: 'truck', forces: [{ to: 'left', size: 1, text: '?', late: true }] },
            { text: '', look: 'car', forces: [{ to: 'right', size: 1, text: `${f(n.force)} N`, color: BLUE }] },
          ],
        }),
    }),
    template<Skaters>({
      id: 'newton-6-skaters',
      difficulty: 'medium',
      numbers: (rng) => {
        const m2 = int(rng, 40, 70, 10)
        return { m2, m1: m2 + int(rng, 10, 30, 10), force: m2 * int(rng, 1, 3) }
      },
      text: (n) =>
        `שני מחליקים עומדים על קרח חלק. הראשון, ${n.m1} ק״ג, דוחף את השני, ${n.m2} ק״ג, בכוח של ${n.force} ניוטון. מה התאוצה של המחליק השני?`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => acceleration(n.force, n.m2),
      hint: () => 'הכוח על שניהם שווה. התאוצה של כל אחד תלויה במסה שלו בלבד.',
      solution: (n) => [
        { text: 'על המחליק השני פועל הכוח שנתון, ומחלקים במסה שלו.', math: `a₂ = ${n.force} / ${n.m2} = ${n.force / n.m2} m/s²` },
      ],
      mistakes: (n) => [
        { value: n.force / n.m1, explain: 'זו התאוצה של המחליק הראשון. חלקו במסה של השני.' },
        { value: n.force / (n.m1 + n.m2), explain: 'הם לא זזים יחד, אלא מתרחקים. לכל אחד תאוצה משלו.' },
      ],
      scene: (n) =>
        forcesScene({
          floor: 'ice',
          label: 'שני מחליקים נהדפים זה מזה, והקל מתרחק מהר יותר',
          move: { kind: 'apart', masses: [n.m1, n.m2] },
          bodies: [
            { text: `${n.m1} kg`, look: 'person', forces: [{ to: 'left', size: n.force, text: 'F₁ = ?' }] },
            { text: `${n.m2} kg`, look: 'person', forces: [{ to: 'right', size: n.force, text: `${n.force} N` }] },
          ],
        }),
    }),
    template<Ratio>({
      id: 'newton-6-ratio',
      difficulty: 'hard',
      numbers: (rng) => ({ m2: pick(rng, [80, 100]), m1: pick(rng, [120, 160, 200]), a1: int(rng, 1, 2) }),
      text: (n) =>
        `שתי סירות קטנות עומדות זו ליד זו במים שקטים, והיושבים בהן נהדפים זה מזה. סירה אחת, עם הנוסע שבה ${n.m1} ק״ג, מקבלת תאוצה של ${n.a1} מטר לשנייה בריבוע. מה גודל התאוצה של השנייה, שמסתה עם הנוסע ${n.m2} ק״ג? מתעלמים מהתנגדות המים.`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => acceleration(n.m1 * n.a1, n.m2),
      hint: () => 'מצאו קודם את הכוח על הסירה הראשונה. מה הכוח על השנייה?',
      solution: (n) => [
        { text: 'הכוח על הסירה הראשונה.', math: `F = ${n.m1} · ${n.a1} = ${n.m1 * n.a1} N` },
        { text: 'על השנייה פועל אותו כוח, בכיוון ההפוך.', math: `a₂ = ${n.m1 * n.a1} / ${n.m2} = ${f((n.m1 * n.a1) / n.m2)} m/s²` },
      ],
      mistakes: (n) => [
        { value: n.a1, explain: 'הכוחות שווים, אבל המסות שונות, ולכן התאוצות שונות.' },
        { value: (n.m2 * n.a1) / n.m1, explain: 'היחס התהפך. הסירה הקלה יותר מקבלת תאוצה גדולה יותר.' },
      ],
      scene: (n) =>
        forcesScene({
          floor: 'water',
          label: 'שתי סירות עם נוסעים נהדפות זו מזו, והקלה מתרחקת מהר יותר',
          // בכל סירה נוסע. הן מתרחקות, ולכן הנוסעים זזים איתן
          front: (c, { cx, ground, t, skins }) => {
            const opened = 52 * (Math.min(2.5, Math.max(0, t - 1)) / 2.5) ** 2
            const light = n.m2 / (n.m1 + n.m2)
            drawThing(c, 'person', cx - 34 - opened * light, ground - 14, skins)
            drawThing(c, 'person', cx + 34 + opened * (1 - light), ground - 14, skins)
          },
          move: { kind: 'apart', masses: [n.m1, n.m2] },
          bodies: [
            { text: `${n.m1} kg`, look: 'boat', forces: [{ to: 'left', size: 1, text: `a = ${n.a1}`, color: BLUE }] },
            { text: `${n.m2} kg`, look: 'boat', forces: [{ to: 'right', size: 1, text: 'a = ?' }] },
          ],
        }),
    }),
  ],
}
