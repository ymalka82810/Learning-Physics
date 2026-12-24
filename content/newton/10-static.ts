import { forcesScene, type Motion } from '../../src/engine/scenes'
import { clean, frictionForce, G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Box = { mass: number; mus: number }
type Push = Box & { part: number }
type Start = { mass: number; muk: number; mus: number; a: number }

const most = (n: Box) => frictionForce(n.mus, n.mass)
const gentle = (n: Push) => clean((most(n) * n.part) / 10)
const hardPush = (n: Start) => clean(frictionForce(n.muk, n.mass) + n.mass * n.a)
const scene = (mass: number, force: string, move?: Motion) =>
  forcesScene({
    label: 'דוחפים ארגז ימינה, והחיכוך פועל שמאלה',
    move,
    bodies: [{ text: `${mass} kg`, forces: [{ to: 'right', size: 1, text: force }, { to: 'left', size: 1, text: move ? 'fₖ' : 'fₛ', color: '#0a5cbd' }] }],
  })
const box = (rng: Parameters<typeof int>[0]): Box => ({ mass: int(rng, 20, 60, 10), mus: int(rng, 3, 7) / 10 })

export const staticFriction: Subtopic = {
  id: 'newton-10',
  title: 'חיכוך סטטי',
  lesson: {
    idea: [
      'דוחפים ארון והוא לא זז. משהו דוחף בחזרה בדיוק באותו כוח: החיכוך הסטטי.',
      'הוא מתאים את עצמו לדחיפה, אבל רק עד גבול. מעבר לגבול הארון מתחיל להחליק, ואז פועל החיכוך הקינטי, שקטן יותר.',
    ],
    formulas: [
      { math: 'fₛ ≤ μₛ · N', text: 'החיכוך הסטטי יכול להיות כל ערך עד הגבול הזה' },
      { math: 'fₖ = μₖ · N', text: 'אחרי שהגוף זז' },
    ],
    symbols: [
      { sign: 'fₛ', meaning: 'כוח החיכוך הסטטי', unit: 'ניוטון' },
      { sign: 'fₖ', meaning: 'כוח החיכוך הקינטי', unit: 'ניוטון' },
      { sign: 'μₛ', meaning: 'מקדם החיכוך הסטטי', unit: '' },
      { sign: 'μₖ', meaning: 'מקדם החיכוך הקינטי', unit: '' },
      { sign: 'N', meaning: 'הנורמל', unit: 'ניוטון' },
    ],
    changes: [
      { change: 'דוחפים קצת, והגוף לא זז', result: 'החיכוך שווה בדיוק לדחיפה, ולא למכפלה μₛ · N.' },
      { change: 'עוברים את הגבול', result: 'הגוף זז, והחיכוך קטן פתאום. לכן קשה יותר להתחיל להזיז מאשר להמשיך.' },
      { change: 'הגוף כבד יותר', result: 'הגבול גבוה יותר.' },
    ],
    explore: explorer({
      inputs: {
        m: { name: 'המסה', unit: 'ק״ג', min: 1, max: 60, step: 1, start: 20 },
        mu: { name: 'מקדם החיכוך הסטטי', unit: '', min: 0.1, max: 0.9, step: 0.1, start: 0.5 },
      },
      result: { name: 'הדחיפה הגדולה ביותר שלא מזיזה', unit: 'ניוטון', value: (n) => frictionForce(n.mu, n.m) },
      math: (n) => `fₛ = ${f(n.mu)} · ${n.m} · ${G} = ${f(frictionForce(n.mu, n.m))} N`,
    }),
  },
  templates: [
    template<Box>({
      id: 'newton-10-max',
      difficulty: 'easy',
      numbers: box,
      text: (n) => `ארגז של ${n.mass} ק״ג עומד על רצפה ישרה. מקדם החיכוך הסטטי הוא ${n.mus}. מה הכוח האופקי הגדול ביותר שאפשר להפעיל בלי שהוא יזוז? (g = ${G})`,
      unit: 'ניוטון',
      answer: most,
      hint: () => 'הגבול של החיכוך הסטטי הוא המקדם כפול הנורמל.',
      solution: (n) => [{ text: 'על רצפה ישרה הנורמל שווה למשקל.', math: `F = ${n.mus} · ${n.mass} · ${G} = ${f(most(n))} N` }],
      mistakes: (n) => [{ value: n.mus * n.mass, explain: 'כפלת במסה. הנורמל הוא המשקל, כלומר מסה כפול g.' }],
      scene: (n) => scene(n.mass, 'F = ?'),
    }),
    template<Push>({
      id: 'newton-10-below',
      difficulty: 'medium',
      numbers: (rng) => ({ ...box(rng), part: int(rng, 3, 8) }),
      text: (n) => `ארגז של ${n.mass} ק״ג, ומקדם החיכוך הסטטי ${n.mus}. דוחפים אותו בכוח אופקי של ${f(gentle(n))} ניוטון. מה כוח החיכוך? (g = ${G})`,
      unit: 'ניוטון',
      answer: gentle,
      hint: () => 'קודם בדקו אם הדחיפה בכלל עוברת את הגבול.',
      solution: (n) => [
        { text: 'הגבול.', math: `μₛ · N = ${f(most(n))} N` },
        { text: 'הדחיפה קטנה מהגבול, ולכן הארגז עומד והחיכוך שווה לה.', math: `fₛ = ${f(gentle(n))} N` },
      ],
      mistakes: (n) => [{ value: most(n), explain: 'זה הגבול. כל עוד לא הגעתם אליו, החיכוך שווה לדחיפה.' }],
      scene: (n) => scene(n.mass, `${f(gentle(n))} N`),
    }),
    template<Start>({
      id: 'newton-10-start',
      difficulty: 'hard',
      numbers: (rng) => {
        const muk = int(rng, 2, 4) / 10
        return { mass: int(rng, 10, 40, 10), muk, mus: clean(muk + 0.1), a: int(rng, 2, 5) }
      },
      text: (n) => `ארגז של ${n.mass} ק״ג. מקדם החיכוך הסטטי ${n.mus} והקינטי ${n.muk}. דוחפים אותו בכוח אופקי של ${f(hardPush(n))} ניוטון, והוא מתחיל לזוז. מה התאוצה שלו? (g = ${G})`,
      unit: 'מטר לשנייה בריבוע',
      answer: (n) => n.a,
      hint: () => 'כשהגוף זז, איזה מקדם קובע?',
      solution: (n) => [
        { text: 'החיכוך בזמן התנועה.', math: `fₖ = ${n.muk} · ${n.mass} · ${G} = ${f(frictionForce(n.muk, n.mass))} N` },
        { text: 'הכוח שנשאר ומאיץ.', math: `ΣF = ${f(hardPush(n))} − ${f(frictionForce(n.muk, n.mass))} = ${f(clean(hardPush(n) - frictionForce(n.muk, n.mass)))} N` },
        { text: 'החוק השני.', math: `a = ${f(clean(hardPush(n) - frictionForce(n.muk, n.mass)))} / ${n.mass} = ${n.a} m/s²` },
      ],
      mistakes: (n) => [{ value: clean((hardPush(n) - most(n)) / n.mass), explain: 'השתמשת במקדם הסטטי. אחרי שהגוף זז פועל החיכוך הקינטי.' }],
      scene: (n) => scene(n.mass, `${f(hardPush(n))} N`, { kind: 'along', a: n.a }),
    }),
  ],
}
