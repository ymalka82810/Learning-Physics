import { beside } from '../decor'
import { BLUE } from '../../src/engine/scene'
import { forcesScene, planScene } from '../../src/engine/scenes'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Two = { right: number; left: number }
type Three = { a: number; b: number; left: number }
type Corner = { x: number; y: number }

export const netForce: Subtopic = {
  id: 'newton-1',
  title: 'כוח ושקול כוחות',
  lesson: {
    idea: [
      'במשיכת חבל שתי קבוצות מושכות חזק, ולפעמים החבל כמעט לא זז. מה שקובע הוא לא כל כוח לבד, אלא מה שנשאר אחרי שמחברים את כולם.',
      'הכוח שנשאר נקרא שקול הכוחות. לכל כוח יש גודל וכיוון, ושניהם חשובים.',
    ],
    formulas: [
      { math: 'ΣF = F₁ + F₂', text: 'כוחות באותו כיוון: מחברים' },
      { math: 'ΣF = F₁ − F₂', text: 'כוחות בכיוונים מנוגדים: מחסרים' },
      { math: 'ΣF = √(F₁² + F₂²)', text: 'כוחות בזווית ישרה: משפט פיתגורס' },
    ],
    symbols: [
      { sign: 'F', meaning: 'כוח', unit: 'ניוטון (N)' },
      { sign: 'ΣF', meaning: 'שקול הכוחות, כלומר כל הכוחות יחד', unit: 'ניוטון' },
    ],
    changes: [
      { change: 'מישהו מצטרף ומושך באותו כיוון', result: 'השקול גדל בדיוק בכוח שלו.' },
      { change: 'מישהו מושך לכיוון ההפוך', result: 'השקול קטן. אם הכוחות שווים, השקול הוא אפס.' },
      { change: 'הכוח ההפוך גדול יותר', result: 'השקול מתהפך לכיוון שלו.' },
    ],
    explore: explorer({
      inputs: {
        r: { name: 'מושכים ימינה', unit: 'ניוטון', min: 50, max: 100, step: 5, start: 60 },
        l: { name: 'מושכים שמאלה', unit: 'ניוטון', min: 0, max: 50, step: 5, start: 20 },
      },
      result: { name: 'השקול, ימינה', unit: 'ניוטון', value: (n) => n.r - n.l },
      math: (n) => `ΣF = ${n.r} − ${n.l} = ${n.r - n.l} N`,
    }),
  },
  templates: [
    template<Two>({
      id: 'newton-1-opposite',
      difficulty: 'easy',
      numbers: (rng) => {
        const left = int(rng, 10, 60, 5)
        return { left, right: left + int(rng, 5, 60, 5) }
      },
      text: (n) =>
        `שני שכנים מתווכחים איפה תעמוד הספה. אחד מושך אותה ימינה ב־${n.right} ניוטון, והשני שמאלה ב־${n.left} ניוטון. מה גודל שקול הכוחות?`,
      unit: 'ניוטון',
      answer: (n) => n.right - n.left,
      hint: () => 'הכוחות מנוגדים, ולכן חלק מהם מתבטל. כמה נשאר?',
      solution: (n) => [
        { text: 'הכוח ימינה גדול יותר, ולכן גם השקול יהיה ימינה.' },
        { text: 'הכוחות בכיוונים הפוכים, ולכן מחסרים.', math: `ΣF = ${n.right} − ${n.left} = ${n.right - n.left} N` },
      ],
      mistakes: (n) => [{ value: n.right + n.left, explain: 'מחברים רק כוחות באותו כיוון. כאן הם מנוגדים, ולכן מחסרים.' }],
      scene: (n) =>
        forcesScene({
          label: 'ספה ועליה שני כוחות בכיוונים מנוגדים, והיא זזה לכיוון הגדול',
          move: { kind: 'along', a: 2 },
          decor: beside(['person', -130], ['person', 130]),
          bodies: [
            {
              text: '',
              look: 'sofa',
              forces: [
                { to: 'right', size: n.right, text: `${n.right} N` },
                { to: 'left', size: n.left, text: `${n.left} N`, color: '#0a5cbd' },
              ],
            },
          ],
        }),
    }),
    template<Three>({
      id: 'newton-1-three',
      difficulty: 'medium',
      numbers: (rng) => {
        const a = int(rng, 100, 300, 20)
        const b = int(rng, 100, 300, 20)
        return { a, b, left: int(rng, 40, 180, 20) }
      },
      text: (n) =>
        `רכב נתקע בחול. שני חברים דוחפים אותו קדימה בכוחות של ${n.a} ו־${n.b} ניוטון, והחול מתנגד בכוח של ${n.left} ניוטון אחורה. מה גודל שקול הכוחות?`,
      unit: 'ניוטון',
      answer: (n) => n.a + n.b - n.left,
      hint: () => 'קודם חברו את מי שדוחף קדימה, ואז החסירו את מה שמתנגד.',
      solution: (n) => [
        { text: 'שני החברים דוחפים יחד.', math: `${n.a} + ${n.b} = ${n.a + n.b} N` },
        { text: 'מחסרים את ההתנגדות.', math: `ΣF = ${n.a + n.b} − ${n.left} = ${n.a + n.b - n.left} N` },
      ],
      mistakes: (n) => [
        { value: n.a + n.b + n.left, explain: 'החול מתנגד לתנועה, ולכן את הכוח שלו מחסרים.' },
        { value: n.a + n.b, explain: 'שכחת את ההתנגדות של החול.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'רכב בחול: שני דוחפים קדימה, והחול מתנגד',
          decor: beside(['person', -42], ['person', -60]),
          move: { kind: 'along', a: 2 },
          bodies: [
            {
              text: '',
              look: 'car',
              forces: [
                { to: 'right', size: n.a + n.b, text: `${n.a} + ${n.b} N`, color: BLUE },
                { to: 'left', size: n.left, text: `${n.left} N` },
              ],
            },
          ],
        }),
    }),
    template<Corner>({
      id: 'newton-1-corner',
      difficulty: 'hard',
      numbers: (rng) => {
        const [a, b] = pick(rng, [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]] as const)
        const k = int(rng, 5, 50, 5)
        return { x: a * k, y: b * k }
      },
      text: (n) =>
        `שתי סירות גוררות אסדה. אחת מושכת מזרחה בכוח של ${n.x} ניוטון, והשנייה צפונה בכוח של ${n.y} ניוטון. מה גודל שקול הכוחות?`,
      unit: 'ניוטון',
      answer: (n) => Math.hypot(n.x, n.y),
      hint: () => 'הכוחות מאונכים זה לזה. ציירו משולש ישר זווית.',
      solution: (n) => [
        { text: 'השקול הוא היתר במשולש.', math: `ΣF = √(${n.x}² + ${n.y}²)` },
        { text: 'מחשבים.', math: `ΣF = √(${n.x ** 2 + n.y ** 2}) = ${f(Math.hypot(n.x, n.y))} N` },
      ],
      mistakes: (n) => [
        { value: n.x + n.y, explain: 'מחברים ישירות רק כשהכוחות באותו כיוון. כאן יש ביניהם זווית ישרה.' },
        { value: Math.abs(n.x - n.y), explain: 'מחסרים רק כשהכוחות מנוגדים. כאן יש ביניהם זווית ישרה.' },
      ],
      scene: (n) =>
        planScene({ label: 'אסדה נמשכת מזרחה וצפונה, מבט מלמעלה', kind: 'forces', towed: { load: 'raft', by: 'boat' }, east: n.x, north: n.y, unit: 'N', result: Math.hypot(n.x, n.y) }),
    }),
  ],
}
