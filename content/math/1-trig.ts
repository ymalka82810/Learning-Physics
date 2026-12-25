import { triangleScene } from '../../src/engine/shapes'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { ANGLES, qty, trig, type Angle } from '../quantity'

export type Ladder = Angle & { r: number }
export type Sight = { d: number }

const leaning = (rng: Parameters<typeof int>[0]): Ladder => ({ r: 5 * int(rng, 1, 8), ...pick(rng, ANGLES) })
const near = (x: number) => Math.round(x * 100) / 100

export const ladderText = (n: Ladder) =>
  `סולם באורך ${qty(n.r, 'm')} נשען על קיר אנכי, ויוצר זווית של ${n.angle}° עם הקרקע. לאיזה גובה על הקיר מגיע ראש הסולם? ${trig(n)}`

export const ladderScene = (n: Ladder) =>
  triangleScene({ label: 'סולם נשען על קיר', what: 'ladder', angle: n.angle, long: `${n.r} m`, across: 'x = ?', up: 'y = ?' })
export const rampScene = (n: Ladder) =>
  triangleScene({ label: 'רמפה עולה מהקרקע אל מרפסת', what: 'ramp', angle: n.angle, long: 'r = ?', across: 'x = ?', up: `${f(near(n.r * n.sin))} m` })
export const sightScene = (n: Sight) =>
  triangleScene({ label: 'אדם מסתכל אל צמרת של עץ', what: 'sight', angle: 37, long: 'r = ?', across: `${n.d} m`, up: 'h = ?' })

export const trigonometry: Subtopic = {
  id: 'math-1',
  title: 'טריגונומטריה',
  lesson: {
    idea: [
      'סולם נשען על קיר. יחד עם הקיר והקרקע הוא יוצר משולש ישר זווית. הסולם הוא היתר, ושני האחרים הם הניצבים.',
      'כשהזווית ליד הקרקע נשארת אותה זווית, גם היחס בין הצלעות נשאר אותו יחס, בסולם קצר ובסולם ארוך. ליחסים האלה יש שמות: סינוס, קוסינוס וטנגנס.',
      'בפיזיקה זה הכלי לפרק כוח או מהירות בזווית לשני כיוונים: כמה קדימה וכמה למעלה.',
    ],
    formulas: [
      { math: 'sinθ = y / r', text: 'הניצב שמול הזווית חלקי היתר' },
      { math: 'cosθ = x / r', text: 'הניצב שליד הזווית חלקי היתר' },
      { math: 'tanθ = y / x', text: 'הניצב שמול הזווית חלקי הניצב שלידה' },
      { math: 'r² = x² + y²', text: 'משפט פיתגורס' },
    ],
    symbols: [
      { sign: 'θ', meaning: 'הזווית', unit: 'מעלות' },
      { sign: 'r', meaning: 'היתר, הצלע שמול הזווית הישרה', unit: 'מטר' },
      { sign: 'x', meaning: 'הניצב שליד הזווית', unit: 'מטר' },
      { sign: 'y', meaning: 'הניצב שמול הזווית', unit: 'מטר' },
    ],
    changes: [
      { change: 'מגדילים את הזווית, והיתר לא משתנה', result: 'הניצב שמול הזווית מתארך, והניצב שלידה מתקצר.' },
      { change: 'מאריכים את היתר פי 2 באותה זווית', result: 'שני הניצבים מתארכים פי 2.' },
      { change: 'הזווית היא 45 מעלות', result: 'שני הניצבים שווים, ולכן הטנגנס הוא 1.' },
    ],
    explore: explorer({
      inputs: {
        r: { name: 'אורך הסולם', unit: 'מטר', min: 1, max: 10, step: 1, start: 5 },
        a: { name: 'הזווית עם הקרקע', unit: 'מעלות', min: 0, max: 90, step: 5, start: 30 },
      },
      result: { name: 'הגובה על הקיר', unit: 'מטר', value: (n) => n.r * Math.sin((n.a * Math.PI) / 180) },
      math: (n) => `y = ${n.r} · sin${n.a}° = ${f(n.r * Math.sin((n.a * Math.PI) / 180))} m`,
    }),
  },
  templates: [
    template<Ladder>({
      id: 'math-1-ladder',
      difficulty: 'easy',
      numbers: leaning,
      text: ladderText,
      unit: 'מטר',
      answer: (n) => near(n.r * n.sin),
      hint: () => 'הגובה הוא הניצב שמול הזווית, והסולם הוא היתר.',
      solution: (n) => [{ text: 'הניצב שמול הזווית הוא היתר כפול הסינוס.', math: `y = ${n.r} · ${n.sin} = ${f(n.r * n.sin)} m` }],
      mistakes: (n) => [
        { value: n.r * n.cos, explain: 'זה המרחק של תחתית הסולם מהקיר. הגובה נמצא מול הזווית, ולכן הוא לפי הסינוס.' },
        { value: n.r / n.sin, explain: 'חילקת בסינוס. הניצב קצר מהיתר, ולכן כופלים.' },
      ],
      scene: ladderScene,
    }),
    template<Ladder>({
      id: 'math-1-ramp',
      difficulty: 'medium',
      numbers: leaning,
      text: (n) => `בונים רמפה ישרה אל מרפסת בגובה ${qty(near(n.r * n.sin), 'm')}, בזווית של ${n.angle}° מעל הקרקע. מה אורך הרמפה? ${trig(n)}`,
      unit: 'מטר',
      answer: (n) => n.r,
      hint: () => 'הגובה ידוע, ומחפשים את היתר. כתבו את הסינוס ובודדו את היתר.',
      solution: (n) => [
        { text: 'הסינוס הוא הגובה חלקי אורך הרמפה. מבודדים את אורך הרמפה.', math: `r = ${f(near(n.r * n.sin))} / ${n.sin} = ${n.r} m` },
      ],
      mistakes: (n) => [
        { value: n.r * n.sin * n.sin, explain: 'כפלת בסינוס. הרמפה היא היתר, ולכן היא ארוכה מהגובה.' },
        { value: (n.r * n.sin) / n.cos, explain: 'חילקת בקוסינוס. הגובה נמצא מול הזווית, ולכן משתמשים בסינוס.' },
      ],
      scene: rampScene,
    }),
    template<Sight>({
      id: 'math-1-tree',
      difficulty: 'hard',
      numbers: (rng) => ({ d: 4 * int(rng, 2, 10) }),
      text: (n) =>
        `עומדים במרחק ${qty(n.d, 'm')} מגזע של עץ, ורואים מגובה הקרקע את צמרתו בזווית של 37° מעל האופק. מה גובה העץ? (\u2066tan37° = 0.75\u2069)`,
      unit: 'מטר',
      answer: (n) => n.d * 0.75,
      hint: () => 'ידוע הניצב שליד הזווית, ומחפשים את הניצב שמולה. איזה יחס קושר ביניהם?',
      solution: (n) => [{ text: 'הטנגנס הוא הניצב שמול הזווית חלקי הניצב שלידה.', math: `h = ${n.d} · 0.75 = ${f(n.d * 0.75)} m` }],
      mistakes: (n) => [
        { value: n.d / 0.75, explain: 'חילקת בטנגנס. בזווית קטנה מ־45 מעלות העץ נמוך מהמרחק אליו.' },
        { value: n.d * 0.6, explain: 'השתמשת בסינוס. המרחק מהגזע הוא לא היתר, ולכן צריך טנגנס.' },
      ],
      scene: sightScene,
    }),
  ],
}
