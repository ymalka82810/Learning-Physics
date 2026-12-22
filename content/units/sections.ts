import { formatNumber as f } from '../../src/questions/engine'
import type { mission } from '../../src/story/mission'

export type Sign = { km: number }

const meters = (n: Sign) => Math.round(n.km * 1000)

export const signSections: NonNullable<Parameters<typeof mission<Sign>>[0]['sections']> = {
  intro: (n) => `שלט בצד הדרך מראה שנשארו ${n.km} ק״מ לכפר.`,
  parts: [
    {
      ask: () => 'כמה מטרים אלה?',
      found: (n) => ({ text: 'המרחק מהשלט לכפר:', math: `${f(meters(n))} m` }),
      weight: 1,
      unit: 'מטר',
      answer: meters,
      hint: () => 'כמה מטרים יש בקילומטר אחד?',
      solution: (n) => [{ text: 'בכל קילומטר יש 1000 מטר, ולכן כופלים.', math: `${n.km} · 1000 = ${f(meters(n))} m` }],
      mistakes: (n) => [
        { value: n.km * 100, explain: 'כפלת ב־100. בקילומטר יש 1000 מטר.' },
        { value: n.km / 1000, explain: 'חילקת במקום לכפול. מטר קטן מקילומטר, ולכן צריך הרבה יותר מטרים.' },
      ],
    },
    {
      ask: () => 'שאלה הפוכה: מאז השלט נסעתם עוד 600 מטר. כמה קילומטרים נשארו?',
      found: (n) => ({ text: 'אחרי עוד 600 מטר נשארו:', math: `${f((meters(n) - 600) / 1000)} km` }),
      weight: 2,
      unit: 'ק״מ',
      answer: (n) => (meters(n) - 600) / 1000,
      hint: () => 'לפני שמחסרים, מעבירים את שני המספרים לאותה יחידה.',
      solution: (n) => [
        { text: 'מעבירים את 600 המטרים לקילומטרים.', math: `600 / 1000 = 0.6 km` },
        { text: 'עכשיו היחידות זהות, ומותר לחסר.', math: `${n.km} − 0.6 = ${f((meters(n) - 600) / 1000)} km` },
      ],
      mistakes: (n) => [{ value: meters(n) - 600, explain: 'זה מה שנשאר במטרים. שאלו על קילומטרים.' }],
    },
    {
      ask: () => 'ושאלה מהצד: מהשלט והלאה המשאית נוסעת 10 מטר בכל שנייה. כמה שניות ייקח להגיע מהשלט לכפר?',
      found: (n) => ({ text: 'הזמן מהשלט לכפר:', math: `t = ${f(meters(n) / 10)} s` }),
      weight: 2,
      unit: 'שניות',
      answer: (n) => meters(n) / 10,
      hint: () => 'כמה פעמים נכנסים 10 מטרים בכל הדרך? שימו לב ליחידות של הדרך.',
      solution: (n) => [{ text: 'הדרך במטרים, חלקי המטרים שעוברים בשנייה.', math: `t = ${f(meters(n))} / 10 = ${f(meters(n) / 10)} s` }],
      mistakes: (n) => [{ value: n.km / 10, explain: 'חילקת קילומטרים במטרים לשנייה. קודם מעבירים את הדרך למטרים.' }],
    },
  ],
}
