import { along } from '../decor'
import { moveScene, planScene } from '../../src/engine/scenes'
import { displacementAtRightAngle } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick, type Rng } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Walk = { there: number; back: number }
type Turn = { east: number; north: number }

const walk = (rng: Rng): Walk => {
  const back = int(rng, 10, 60, 10)
  return { back, there: back + int(rng, 10, 60, 10) }
}

/** הולכים קדימה וחוזרים חלק מהדרך, בקצב קבוע */
const walkScene = ({ there, back }: Walk, decor?: Parameters<typeof moveScene>[0]['decor'], west?: number) =>
  moveScene({
    who: 'person',
    decor,
    west,
    label: 'אדם הולך קדימה, מסתובב וחוזר חלק מהדרך',
    duration: there + back,
    meters: there,
    position: (t) => (t <= there ? t : there - (t - there)),
  })

export const distance: Subtopic = {
  id: 'velocity-1',
  title: 'דרך והעתק',
  lesson: {
    idea: [
      'יצאתם לקנות לחם במכולת וחזרתם הביתה. הרגליים הלכו הרבה, אבל בסוף אתם בדיוק איפה שהתחלתם.',
      'דרך היא כל מה שהלכתם. העתק הוא רק המרחק מנקודת ההתחלה לנקודת הסיום, ובאיזה כיוון.',
    ],
    formulas: [
      { math: 's = a + b', text: 'דרך: מחברים את כל הקטעים' },
      { math: 'Δx = x₂ − x₁', text: 'העתק: המקום בסוף פחות המקום בהתחלה' },
    ],
    symbols: [
      { sign: 's', meaning: 'הדרך', unit: 'מטרים' },
      { sign: 'Δx', meaning: 'ההעתק', unit: 'מטרים' },
      { sign: 'x₁, x₂', meaning: 'המקום בהתחלה והמקום בסוף (המקום ההתחלתי והסופי)', unit: 'מטרים' },
      { sign: 'a, b', meaning: 'הקטע קדימה והקטע חזרה', unit: 'מטרים' },
    ],
    changes: [
      { change: 'הולכים עוד קדימה', result: 'גם הדרך וגם ההעתק גדלים, באותו מספר מטרים.' },
      { change: 'חוזרים אחורה יותר', result: 'הדרך גדלה, כי הלכתם עוד. ההעתק קטן, כי התקרבתם להתחלה.' },
      { change: 'חוזרים עד ההתחלה', result: 'ההעתק הוא אפס, גם אם הלכתם קילומטרים.' },
    ],
    explore: explorer({
      inputs: {
        a: { name: 'הלכתם קדימה', unit: 'מטר', min: 40, max: 100, step: 10, start: 50 },
        b: { name: 'חזרתם אחורה', unit: 'מטר', min: 0, max: 40, step: 10, start: 10 },
      },
      result: { name: 'ההעתק', unit: 'מטר', value: (n) => n.a - n.b },
      math: (n) => `Δx = (${n.a} − ${n.b}) − 0 = ${n.a - n.b} m`,
    }),
  },
  templates: [
    template<Walk>({
      id: 'velocity-1-path',
      difficulty: 'easy',
      numbers: walk,
      text: (n) =>
        `יצאתם מהבית והלכתם ${n.there} מטר לכיוון התחנה. נזכרתם ששכחתם משהו, וחזרתם ${n.back} מטר לכיוון הבית. מהי הדרך הכוללת שהלכתם מהרגע שיצאתם מהבית ועד סוף החזרה?`,
      unit: 'מטר',
      answer: (n) => n.there + n.back,
      hint: () => 'דרך היא כל מה שהרגליים הלכו, גם קדימה וגם חזרה.',
      solution: (n) => [
        { text: 'הדרך סופרת כל קטע שהלכתם, ולכן מחברים.', math: `s = ${n.there} + ${n.back} = ${n.there + n.back} m` },
      ],
      mistakes: (n) => [{ value: n.there - n.back, explain: 'זה ההעתק, כלומר כמה אתם רחוקים מהבית. בדרך סופרים גם את החזרה.' }],
      scene: (n) => ({
        ...walkScene(n, along(['house', 0], ['station', n.there, 14], ['person', n.there - n.back, -20], ['parcel', n.there - n.back, -32])),
        label: 'הולכים מהבית לכיוון התחנה, חוזרים, ופוגשים שכן',
      }),
    }),
    template<Walk>({
      id: 'velocity-1-displacement',
      difficulty: 'medium',
      numbers: walk,
      text: (n) =>
        `שליח הלך ${n.there} מטר מזרחה מהמסעדה, הבין שעבר את הבניין, וחזר ${n.back} מטר מערבה. מה גודל ההעתק שלו מהמסעדה?`,
      unit: 'מטר',
      answer: (n) => n.there - n.back,
      hint: () => 'שכחו לרגע מהדרך. כמה רחוק הוא עומד עכשיו מהמסעדה?',
      solution: (n) => [
        { text: 'המקום בהתחלה הוא 0. החזרה מקרבת אותו להתחלה, ולכן מחסרים אותה מהמקום שבסוף.', math: `Δx = (${n.there} − ${n.back}) − 0 = ${n.there - n.back} m` },
      ],
      mistakes: (n) => [{ value: n.there + n.back, explain: 'זו הדרך. ההעתק הוא רק המרחק בין ההתחלה לסוף, ולכן את החזרה מחסרים.' }],
      scene: (n) => ({
        ...walkScene(n, along(['restaurant', 0], ['building', n.there - n.back, -24], ['building', -20]), 20),
        label: 'שליח הולך מהמסעדה, עובר את הבניין וחוזר',
      }),
    }),
    template<Turn>({
      id: 'velocity-1-corner',
      difficulty: 'hard',
      numbers: (rng) => {
        const [a, b] = pick(rng, [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]] as const)
        const k = int(rng, 10, 50, 10)
        return { east: a * k, north: b * k }
      },
      text: (n) =>
        `רוכב אופניים נסע ${n.east} מטר מזרחה, פנה בצומת ונסע ${n.north} מטר צפונה. מה גודל ההעתק שלו מנקודת ההתחלה?`,
      unit: 'מטר',
      answer: (n) => displacementAtRightAngle(n.east, n.north),
      hint: () => 'ציירו את המסלול. שני הקטעים וההעתק יוצרים משולש ישר זווית.',
      solution: (n) => [
        { text: 'ההעתק הוא היתר במשולש, ולכן משתמשים במשפט פיתגורס.', math: `Δx = √(${n.east}² + ${n.north}²)` },
        {
          text: 'מחשבים.',
          math: `Δx = √(${n.east ** 2 + n.north ** 2}) = ${f(displacementAtRightAngle(n.east, n.north))} m`,
        },
      ],
      mistakes: (n) => [
        { value: n.east + n.north, explain: 'זו הדרך שהוא נסע. ההעתק הוא הקו הישר מההתחלה לסוף, והוא קצר יותר.' },
        { value: Math.abs(n.east - n.north), explain: 'מחסרים רק כשחוזרים באותו קו. כאן הוא פנה, ולכן משתמשים במשפט פיתגורס.' },
      ],
      scene: (n) =>
        planScene({ label: 'רוכב אופניים, מלמעלה: מזרחה, פנייה בצומת, וצפונה', kind: 'path', rider: 'bike', east: n.east, north: n.north, unit: 'm', result: displacementAtRightAngle(n.east, n.north) }),
    }),
  ],
}
