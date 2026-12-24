import { flightScene } from '../../src/engine/scenes'
import { G } from '../../src/physics/dynamics'
import { fallDistance, fallSpeed } from '../../src/physics/flight'
import { formatNumber as f, seconds } from '../../src/questions/engine'
import { int } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Drop = { t: number }
type Height = { h: number }

export const freeFall: Subtopic = {
  id: 'fall-1',
  title: 'נפילה חופשית',
  lesson: {
    idea: [
      'עוזבים אבן, והיא נופלת יותר ויותר מהר. בכל שנייה נוספים לה בערך 10 מטר לשנייה. לזה קוראים תאוצת הכובד.',
      'אבן כבדה ואבן קלה נופלות יחד. נוצה מאחרת רק בגלל האוויר, ובשאלות כאן מתעלמים ממנו.',
      'זו תנועה בתאוצה קבועה, כמו מכונית שיוצאת מרמזור. רק הכיוון השתנה: למטה.',
    ],
    formulas: [
      { math: 'h = (g · t²) / 2', text: 'כמה מטרים נפלו בזמן t, כשמתחילים ממנוחה' },
      { math: 'v = g · t', text: 'המהירות אחרי זמן t' },
      { math: 'v² = 2 · g · h', text: 'המהירות אחרי נפילה של h, כשהזמן לא נתון' },
    ],
    symbols: [
      { sign: 'g', meaning: 'תאוצת הכובד. בוחרים את הערך בהגדרות', unit: 'מטר לשנייה בריבוע' },
      { sign: 'h', meaning: 'הגובה שממנו נופלים', unit: 'מטר' },
      { sign: 't', meaning: 'זמן הנפילה', unit: 'שניות' },
      { sign: 'v', meaning: 'המהירות', unit: 'מטר לשנייה' },
    ],
    changes: [
      { change: 'נופלים פי 2 יותר זמן', result: 'המהירות גדלה פי 2, אבל הדרך גדלה פי 4, כי הזמן בריבוע.' },
      { change: 'הגוף כבד יותר', result: 'שום דבר לא משתנה. המסה לא מופיעה בנוסחאות.' },
      { change: 'נופלים על הירח', result: 'שם g קטן בערך פי 6, ולכן הנפילה איטית בהרבה.' },
    ],
    explore: explorer({
      inputs: { t: { name: 'זמן הנפילה', unit: 'שניות', min: 0, max: 6, step: 0.5, start: 2 } },
      result: { name: 'הגובה', unit: 'מטר', value: (n) => fallDistance(n.t) },
      math: (n) => `h = (${G} · ${n.t}²) / 2 = ${f(fallDistance(n.t))} m`,
    }),
  },
  templates: [
    template<Drop>({
      id: 'fall-1-speed',
      difficulty: 'easy',
      numbers: (rng) => ({ t: int(rng, 2, 8) / 2 }),
      text: (n) =>
        `אבן ניתקת ממצוק ונופלת ממנוחה במשך ${seconds(n.t)}. מה המהירות שלה בסוף הנפילה? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר לשנייה',
      answer: (n) => G * n.t,
      hint: () => 'בכל שנייה נוספים לאבן 10 מטר לשנייה.',
      solution: (n) => [{ text: 'מתחילים ממנוחה, ולכן כופלים את תאוצת הכובד בזמן.', math: `v = ${G} · ${n.t} = ${f(G * n.t)} m/s` }],
      mistakes: (n) => [
        { value: fallDistance(n.t), explain: 'זו הדרך שהאבן נפלה, במטרים. השאלה היא על המהירות.' },
        { value: G, explain: 'זו תאוצת הכובד. היא אומרת כמה מהירות נוספת בכל שנייה, וצריך לכפול במספר השניות.' },
      ],
      scene: (n) => flightScene({ label: 'אבן נופלת ממצוק, והמרווחים בין הסימנים גדלים', from: fallDistance(n.t), duration: n.t, look: 'stone' }),
    }),
    template<Drop>({
      id: 'fall-1-height',
      difficulty: 'medium',
      numbers: (rng) => ({ t: int(rng, 5, 15) / 5 }),
      text: (n) =>
        `כדי למדוד את העומק של באר, מפילים לתוכה אבן ממנוחה. היא פוגעת במים אחרי ${seconds(n.t)}. מה העומק עד המים? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר',
      answer: (n) => fallDistance(n.t),
      hint: () => 'האבן מתחילה ממנוחה. אל תשכחו את הריבוע ואת החצי.',
      solution: (n) => [
        { text: 'בוחרים בנוסחה שיש בה גובה וזמן.', math: 'h = (g · t²) / 2' },
        { text: 'מציבים.', math: `h = (${G} · ${n.t}²) / 2 = ${fallDistance(n.t)} m` },
      ],
      mistakes: (n) => [
        { value: G * n.t ** 2, explain: 'כמעט. שכחת לחלק ב־2.' },
        { value: G * n.t, explain: 'זו המהירות בפגיעה, ולא הדרך.' },
        { value: (G * n.t) / 2, explain: 'שכחת להעלות את הזמן בריבוע.' },
      ],
      scene: (n) => flightScene({ label: 'אבן נופלת לתוך באר בעומק לא ידוע', from: fallDistance(n.t), duration: n.t, look: 'stone', start: 'well', height: 'h = ?' }),
    }),
    template<Height>({
      id: 'fall-1-impact',
      difficulty: 'hard',
      numbers: (rng) => ({ h: fallDistance(int(rng, 5, 15) / 5) }),
      text: (n) =>
        `פטיש נשמט ממנוחה מפיגום בגובה ${n.h} מטר. באיזו מהירות הוא פוגע בקרקע? התנגדות האוויר זניחה. (g = ${G})`,
      unit: 'מטר לשנייה',
      answer: (n) => fallSpeed(n.h),
      hint: () => 'הזמן לא נתון. איזו נוסחה מסתדרת בלעדיו?',
      solution: (n) => [
        { text: 'בוחרים בנוסחה בלי הזמן, ומציבים.', math: `v² = 2 · ${G} · ${n.h} = ${2 * G * n.h}` },
        { text: 'מוציאים שורש.', math: `v = √(${2 * G * n.h}) = ${f(fallSpeed(n.h))} m/s` },
      ],
      mistakes: (n) => [
        { value: 2 * G * n.h, explain: 'זו המהירות בריבוע. נשאר להוציא שורש.' },
        { value: Math.sqrt(G * n.h), explain: 'שכחת את ה־2 שבנוסחה.' },
        { value: G * n.h, explain: 'כפלת את תאוצת הכובד בגובה. כדי לקבל מהירות כופלים אותה בזמן, או משתמשים בנוסחה עם הריבוע.' },
      ],
      scene: (n) =>
        flightScene({ label: 'פטיש נופל מפיגום', look: 'hammer', start: 'scaffold', from: n.h, duration: fallSpeed(n.h) / G, height: `${n.h} m` }),
    }),
  ],
}
