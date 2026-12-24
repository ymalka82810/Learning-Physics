import { forcesScene, moveScene, spaceScene } from '../../src/engine/scenes'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Glide = { speed: number; time: number }
type Balance = { engine: number; road: number; speed: number }
type Launch = { a: number; t1: number; t2: number }

const launchDistance = (n: Launch) => (n.a * n.t1 ** 2) / 2 + n.a * n.t1 * n.t2

export const firstLaw: Subtopic = {
  id: 'newton-3',
  title: 'החוק הראשון: התמדה',
  lesson: {
    idea: [
      'כשהאוטובוס בולם, אתם ממשיכים קדימה. אף אחד לא דחף אתכם: הגוף פשוט ממשיך במה שעשה קודם.',
      'זו ההתמדה. כששקול הכוחות הוא אפס, גוף שעומד ממשיך לעמוד, וגוף שנע ממשיך לנוע באותה מהירות ובקו ישר.',
    ],
    formulas: [
      { math: 'ΣF = 0', text: 'כששקול הכוחות הוא אפס, המהירות לא משתנה' },
      { math: 'Δx = v · t', text: 'ואז הדרך היא המהירות כפול הזמן' },
    ],
    symbols: [
      { sign: 'ΣF', meaning: 'שקול הכוחות', unit: 'ניוטון' },
      { sign: 'v', meaning: 'המהירות', unit: 'מטר לשנייה' },
      { sign: 'Δx', meaning: 'ההעתק. כשנעים רק קדימה הוא שווה לדרך', unit: 'מטרים' },
      { sign: 't', meaning: 'הזמן', unit: 'שניות' },
    ],
    changes: [
      { change: 'מכבים מנוע בחלל', result: 'החללית לא נעצרת. אין שם כמעט מה שיאט אותה, והיא ממשיכה באותה מהירות.' },
      { change: 'מפסיקים לדחוף ארגז על הרצפה', result: 'הוא נעצר, אבל רק בגלל החיכוך. בלי חיכוך הוא היה ממשיך.' },
      { change: 'נוסעים במהירות קבועה', result: 'השקול הוא אפס: כוח המנוע שווה בדיוק להתנגדות.' },
    ],
    explore: explorer({
      inputs: {
        v: { name: 'המהירות, כשהשקול אפס', unit: 'מטר לשנייה', min: 0, max: 20, step: 1, start: 6 },
        t: { name: 'כמה זמן עבר', unit: 'שניות', min: 1, max: 30, step: 1, start: 10 },
      },
      result: { name: 'הדרך', unit: 'מטר', value: (n) => n.v * n.t },
      math: (n) => `Δx = ${n.v} · ${n.t} = ${n.v * n.t} m`,
    }),
  },
  templates: [
    template<Glide>({
      id: 'newton-3-glide',
      difficulty: 'easy',
      numbers: (rng) => ({ speed: int(rng, 3, 10), time: int(rng, 4, 20, 2) }),
      text: (n) =>
        `מזחלת מחליקה על קרח חלק במהירות ${n.speed} מטר לשנייה. אף אחד לא מושך אותה, ואין חיכוך. מה תהיה המהירות שלה אחרי ${n.time} שניות?`,
      unit: 'מטר לשנייה',
      answer: (n) => n.speed,
      hint: () => 'אילו כוחות יכולים להאט אותה? או להאיץ אותה?',
      solution: (n) => [
        { text: 'אין כוח אופקי, ולכן השקול הוא אפס.', math: 'ΣF = 0' },
        { text: 'כשהשקול אפס המהירות לא משתנה, לא משנה כמה זמן עבר.', math: `v = ${n.speed} m/s` },
      ],
      mistakes: (n) => [
        { value: 0, explain: 'היא לא נעצרת לבד. כדי לעצור צריך כוח, וכאן אין חיכוך.' },
        { value: n.speed * n.time, explain: 'זו הדרך שהיא תעבור. השאלה היא על המהירות.' },
        { value: n.speed / n.time, explain: 'הזמן לא מאט אותה. רק כוח יכול לשנות מהירות.' },
      ],
      scene: (n) =>
        moveScene({
          who: 'sled',
          label: 'מזחלת מחליקה על קרח חלק',
          duration: n.time,
          meters: n.speed * n.time,
          position: (t) => n.speed * t,
        }),
    }),
    template<Balance>({
      id: 'newton-3-balance',
      difficulty: 'medium',
      numbers: (rng) => {
        const road = int(rng, 1000, 3000, 100)
        return { road, engine: road + int(rng, 1000, 3000, 100), speed: int(rng, 15, 25, 5) }
      },
      text: (n) =>
        `משאית נוסעת בכביש ישר במהירות קבועה של ${n.speed} מטר לשנייה. המנוע דוחף אותה קדימה בכוח של ${n.engine} ניוטון, והכביש מתנגד בכוח של ${n.road} ניוטון. גם האוויר מתנגד לתנועה. מהו גודלו של כוח ההתנגדות של האוויר?`,
      unit: 'ניוטון',
      answer: (n) => n.engine - n.road,
      hint: () => 'המהירות קבועה. מה זה אומר על שקול הכוחות?',
      solution: (n) => [
        { text: 'המהירות קבועה, ולכן השקול הוא אפס.', math: 'ΣF = 0' },
        {
          text: 'שתי ההתנגדויות יחד שוות לכוח המנוע, והאוויר משלים את מה שחסר.',
          math: `F = ${n.engine} − ${n.road} = ${n.engine - n.road} N`,
        },
      ],
      mistakes: (n) => [
        { value: n.engine + n.road, explain: 'הכביש והאוויר מתנגדים יחד למנוע. צריך להחסיר את הכביש מכוח המנוע.' },
        { value: 0, explain: 'השקול הוא אפס, אבל לא כל כוח לבד. האוויר משלים את ההתנגדות של הכביש.' },
      ],
      scene: (n) =>
        forcesScene({
          label: 'משאית במהירות קבועה: כוח מנוע קדימה והתנגדות אחורה',
          move: { kind: 'along', v: n.speed * 4 },
          bodies: [
            {
              text: '',
              look: 'truck',
              forces: [
                { to: 'right', size: n.engine, text: `${n.engine} N` },
                { to: 'left', size: n.engine, text: `${n.road} N + ?`, color: '#0a5cbd' },
              ],
            },
          ],
        }),
    }),
    template<Launch>({
      id: 'newton-3-launch',
      difficulty: 'hard',
      numbers: (rng) => ({ a: int(rng, 1, 4), t1: int(rng, 2, 6), t2: int(rng, 5, 20) }),
      text: (n) =>
        `חללית יוצאת ממנוחה בחלל הריק. המנוע פועל ${n.t1} שניות ונותן לה תאוצה של ${n.a} מטר לשנייה בריבוע, ואז נכבה. החללית ממשיכה לנוע עוד ${n.t2} שניות. איזו דרך היא עוברת בסך הכול, מתחילת התנועה?`,
      unit: 'מטר',
      answer: launchDistance,
      hint: () => 'אחרי שהמנוע נכבה אין שום כוח. מה קורה למהירות?',
      solution: (n) => [
        { text: 'הדרך בזמן שהמנוע פועל.', math: `Δx₁ = (${n.a} · ${n.t1}²) / 2 = ${(n.a * n.t1 ** 2) / 2} m` },
        { text: 'המהירות ברגע שהמנוע נכבה.', math: `v = ${n.a} · ${n.t1} = ${n.a * n.t1} m/s` },
        { text: 'בלי כוחות המהירות נשארת קבועה.', math: `Δx₂ = ${n.a * n.t1} · ${n.t2} = ${n.a * n.t1 * n.t2} m` },
        { text: 'מחברים.', math: `Δx = ${(n.a * n.t1 ** 2) / 2} + ${n.a * n.t1 * n.t2} = ${launchDistance(n)} m` },
      ],
      mistakes: (n) => [
        { value: (n.a * n.t1 ** 2) / 2, explain: 'חישבת כאילו היא נעצרת כשהמנוע נכבה. בלי כוחות היא ממשיכה לנוע.' },
        { value: (n.a * (n.t1 + n.t2) ** 2) / 2, explain: 'חישבת כאילו היא מאיצה כל הזמן. אחרי שהמנוע נכבה המהירות קבועה.' },
        { value: n.a * n.t1 * n.t2, explain: 'זו רק הדרך אחרי שהמנוע נכבה. צריך להוסיף את הדרך בזמן ההאצה.' },
      ],
      scene: (n) => spaceScene({ label: 'חללית מאיצה ואז ממשיכה עם מנוע כבוי', a: n.a, thrust: n.t1, coast: n.t2 }),
    }),
  ],
}

