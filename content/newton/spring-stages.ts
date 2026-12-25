import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { mission } from '../../src/story/mission'
import { qty } from '../quantity'
import { part } from '../section'
import {
  hungConstant, hungScene, hungText, liftForce, liftIntro, liftScene, liftStretch, pulledIntro, pulledScene, secondIntro, secondScene, secondStretch, springForce,
  type Hung, type Lift, type Pulled, type Second,
} from './14-spring'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

const NEWTON = { unit: 'ניוטון', sign: 'N' }
const PER_METER = { unit: 'ניוטון למטר', sign: 'N/m' }
const CM = { unit: 'ס״מ', sign: 'cm' }
const near = (x: number) => Math.round(x * 100) / 100

const pulled: Sections<Pulled> = {
  intro: pulledIntro,
  whole: 0,
  scene: pulledScene,
  parts: [
    part<Pulled>({ weight: 1, ...NEWTON, sym: 'F', got: 'כוח הקפיץ:', ask: () => 'מה גודל הכוח שהקפיץ מפעיל?', answer: springForce,
      hint: 'חוק הוק.', how: 'קבוע הקפיץ כפול ההתארכות.', math: (n) => `F = ${n.k} · ${n.x}` }),
    part<Pulled>({ weight: 2, ...NEWTON, sym: 'F₂', uses: ['F'], got: 'הכוח להתארכות כפולה:', ask: (n) => `באיזה כוח צריך למשוך כדי שההתארכות הכוללת תהיה ${qty(near(2 * n.x), 'm')}?`, answer: (n) => near(2 * springForce(n)),
      hint: 'ההתארכות כפולה.', how: 'התארכות כפולה, כוח כפול.', math: (n) => `F₂ = 2 · ${f(springForce(n))}` }),
  ],
}

const hung: Sections<Hung> = {
  intro: (n) => `תולים משקולת שמסתה ${qty(n.m, 'kg')} על קפיץ, והוא מתארך ב־${qty(n.x, 'm')}. המשקולת במנוחה. (g = ${G})`,
  whole: 0,
  scene: hungScene,
  parts: [
    part<Hung>({ weight: 2, ...NEWTON, sym: 'F', got: 'כוח הקפיץ:', ask: () => 'מה גודל הכוח שהקפיץ מפעיל על המשקולת?', answer: (n) => near(n.m * G),
      hint: 'המשקולת במנוחה.', how: 'כוח הקפיץ שווה למשקל.', math: (n) => `F = ${n.m} · ${G}` }),
    part<Hung>({ weight: 3, ...PER_METER, sym: 'k', uses: ['F'], got: 'קבוע הקפיץ:', ask: () => 'מהו קבוע הקפיץ?', answer: hungConstant,
      hint: 'בודדו את הקבוע בחוק הוק.', how: 'הכוח חלקי ההתארכות.', math: (n) => `k = ${f(near(n.m * G))} / ${n.x}` }),
  ],
}

const second: Sections<Second> = {
  intro: secondIntro,
  whole: 0,
  scene: secondScene,
  parts: [
    part<Second>({ weight: 3, ...PER_METER, sym: 'k', got: 'קבוע הקפיץ:', ask: () => 'מהו קבוע הקפיץ?', answer: (n) => near((100 * G) / n.u),
      hint: 'כוח הקפיץ שווה למשקל, וההתארכות במטרים.', how: 'המשקל חלקי ההתארכות במטרים.', math: (n) => `k = ${f(near(n.m1 * G))} / ${f((n.m1 * n.u) / 100)}` }),
    part<Second>({ weight: 4, ...CM, sym: 'Δℓ', uses: ['k'], got: 'ההתארכות החדשה:', ask: (n) => `בכמה סנטימטרים יתארך הקפיץ כשתולים עליו במקומה משקולת שמסתה ${qty(n.m2, 'kg')}?`, answer: secondStretch,
      hint: 'אותו קפיץ, אותו קבוע.', how: 'המשקל החדש חלקי הקבוע, ומעבר לסנטימטרים.', math: (n) => `Δℓ = (${f(near(n.m2 * G))} / ${f(near((100 * G) / n.u))}) · 100` }),
  ],
}

const lift: Sections<Lift> = {
  intro: liftIntro,
  whole: 0,
  scene: liftScene,
  parts: [
    part<Lift>({ weight: 3, ...NEWTON, sym: 'F', got: 'כוח הקפיץ:', ask: () => 'מה גודל הכוח שהקפיץ מפעיל על המשקולת?', answer: liftForce,
      hint: 'החוק השני: הקפיץ למעלה, המשקל למטה.', how: 'מסה כפול סכום התאוצות.', math: (n) => `F = ${n.m} · (${G} + ${n.a})`,
      mistakes: (n) => [{ value: n.m * G, explain: 'זה המשקל. המשקולת מאיצה, ולכן הקפיץ מפעיל כוח גדול יותר.' }] }),
    part<Lift>({ weight: 4, ...CM, sym: 'Δℓ', uses: ['F'], got: 'ההתארכות:', ask: () => 'בכמה סנטימטרים מתוח הקפיץ?', answer: liftStretch,
      hint: 'חוק הוק, ואז מעבר לסנטימטרים.', how: 'הכוח חלקי הקבוע, כפול 100.', math: (n) => `Δℓ = (${f(liftForce(n))} / ${n.k}) · 100` }),
  ],
}

export const springMissions = [
  mission<Hung>({
    subtopicId: 'newton-14',
    templateId: 'newton-14-constant',
    sections: hung,
    title: 'מאזן מקפיץ',
    event: ['המאזן היחיד נשאר בתחתית ההר. יש קפיץ ומשקולת ידועה, ואפשר לבנות מאזן לבד.', 'קודם צריך לדעת כמה הקפיץ קשיח.'],
    guess: {
      ask: 'תולים על אותו קפיץ מסה כפולה. מה קורה להתארכות?',
      options: ['היא כפולה', 'היא גדלה פי 4', 'היא לא משתנה'],
      right: 0,
      why: 'כוח הקפיץ גדל באותו יחס כמו ההתארכות.',
    },
    text: hungText,
    miss: { low: 'המאזן מראה פחות מדי, ושק האוכל כבד ממה שחשבתם.', high: 'המאזן מראה יותר מדי, והשקים יצאו קלים.' },
    win: 'יש לכם מאזן. אפשר לחלק את האוכל בדיוק.',
    fail: 'המאזן מטעה, וצריך לכייל אותו מחדש.',
  }),
]

export const springStages = [
  mission<Pulled>({
    subtopicId: 'newton-14',
    templateId: 'newton-14-force',
    sections: pulled,
    title: 'הקפיץ של הוו',
    event: ['וו הגרירה מחובר בקפיץ חזק. מושכים אותו כדי לחבר את העגלה.'],
    win: 'העגלה מחוברת, והקפיץ שלם.',
    fail: 'משכתם בכוח הלא נכון, והוו קפץ בחזרה.',
  }),
  mission<Second>({
    subtopicId: 'newton-14',
    templateId: 'newton-14-second',
    sections: second,
    title: 'שק כבד יותר',
    event: ['את הקפיץ כבר בדקתם עם משקולת אחת. עכשיו תולים עליו משהו כבד יותר, ואין הרבה מקום עד הרצפה.'],
    win: 'השק תלוי באוויר, בדיוק כמו שתכננתם.',
    fail: 'השק נגע ברצפה, והמדידה לא שווה.',
  }),
  mission<Lift>({
    subtopicId: 'newton-14',
    templateId: 'newton-14-lift',
    sections: lift,
    title: 'המאזן במעלית',
    event: ['במחסן של הכפר יש מעלית משא ישנה. מה יראה מאזן הקפיץ כשהיא יוצאת לדרך? זה שלב קשה!'],
    win: 'לא התבלבלתם, גם כשהקפיץ נמתח פתאום.',
    fail: 'חשבתם שהמשקולת נעשתה כבדה יותר.',
  }),
]
