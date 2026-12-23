import { formatNumber as f } from '../../src/questions/engine'
import { toMetersPerSecond } from '../../src/physics/kinematics'
import type { mission } from '../../src/story/mission'
import { part } from '../section'

export type Sign = { km: number }

const meters = (n: Sign) => Math.round(n.km * 1000)

export const signSections: NonNullable<Parameters<typeof mission<Sign>>[0]['sections']> = {
  intro: (n) => `שלט בצד הדרך מראה שנשארו ${n.km} ק״מ לכפר.`,
  whole: 0,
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

export type Speed = { v: number }
export type Trip = { v: number; minutes: number }

const ms = (n: { v: number }) => Math.round(toMetersPerSecond(n.v))
const metres = (n: Trip) => ms(n) * n.minutes * 60

export const speedSections: NonNullable<Parameters<typeof mission<Speed>>[0]['sections']> = {
  intro: (n) => `מד המהירות במכונית מראה ${n.v} קמ״ש.`,
  whole: 0,
  parts: [
    part<Speed>({
      weight: 1, unit: 'מטר לשנייה', sign: 'm/s', sym: 'v', got: 'מהירות המכונית:',
      ask: () => 'כמה זה במטר לשנייה?',
      answer: ms,
      hint: 'בקילומטר 1,000 מטר, ובשעה 3,600 שניות.',
      how: 'מחלקים ב־3.6.', math: (n) => `v = ${n.v} / 3.6`,
      mistakes: (n) => [{ value: n.v * 3.6, explain: 'כפלת ב־3.6. ממעבר לקמ״ש למטר לשנייה מחלקים.' }],
    }),
    part<Speed>({
      weight: 1, unit: 'מטר', sign: 'm', sym: 'Δx', got: 'הדרך ב־10 שניות:',
      ask: () => 'כמה מטרים תעבור המכונית ב־10 שניות?',
      answer: (n) => ms(n) * 10,
      hint: 'כמה מטרים עוברים בכל שנייה?',
      how: 'מהירות כפול זמן.', math: (n) => `Δx = ${ms(n)} · 10`,
      mistakes: (n) => [{ value: n.v * 10, explain: 'כפלת את הקמ״ש בשניות. קודם צריך מטר לשנייה.' }],
    }),
    part<Speed>({
      weight: 2, unit: 'קמ״ש', sign: 'km/h', sym: 'v₂', got: 'מהירות המשאית שלפניכם:',
      ask: () => 'שאלה הפוכה: משאית לפניכם עוברת בכל שנייה 5 מטרים יותר מכם. מה מד המהירות שלה מראה, בקמ״ש?',
      answer: (n) => n.v + 18,
      hint: 'מצאו קודם את המהירות שלה במטר לשנייה, ואז חזרו לקמ״ש.',
      how: 'כופלים ב־3.6.', math: (n) => `v₂ = (${ms(n)} + 5) · 3.6`,
      mistakes: (n) => [{ value: n.v + 5, explain: 'הוספת 5 מטר לשנייה לקמ״ש. היחידות חייבות להיות זהות.' }],
    }),
    part<Speed>({
      weight: 2, unit: 'שניות', sign: 's', sym: 't', got: 'הזמן ל־1.8 ק״מ:',
      ask: () => 'שאלה מהצד: כמה שניות ייקח למכונית לעבור 1.8 ק״מ?',
      answer: (n) => 1800 / ms(n),
      hint: 'העבירו את הדרך למטרים, וחלקו במהירות.',
      how: 'דרך חלקי מהירות, באותן יחידות.', math: (n) => `t = 1800 / ${ms(n)}`,
      mistakes: (n) => [{ value: 1.8 / ms(n), explain: 'חילקת קילומטרים במטר לשנייה.' }],
    }),
  ],
}

export const tripSections: NonNullable<Parameters<typeof mission<Trip>>[0]['sections']> = {
  intro: (n) => `המשאית נוסעת במהירות קבועה של ${n.v} קמ״ש כבר ${n.minutes} דקות.`,
  whole: 4,
  parts: [
    part<Trip>({
      weight: 1, unit: 'מטר לשנייה', sign: 'm/s', sym: 'v', got: 'המהירות:',
      ask: () => 'מה המהירות במטר לשנייה?',
      answer: ms,
      hint: 'בין קמ״ש למטר לשנייה יש 3.6.',
      how: 'מחלקים ב־3.6.', math: (n) => `v = ${n.v} / 3.6`,
    }),
    part<Trip>({
      weight: 1, unit: 'שניות', sign: 's', sym: 't', got: 'זמן הנסיעה:',
      ask: () => 'כמה שניות נמשכה הנסיעה עד עכשיו?',
      answer: (n) => n.minutes * 60,
      hint: 'בדקה יש 60 שניות.',
      how: 'כופלים ב־60.', math: (n) => `t = ${n.minutes} · 60`,
    }),
    part<Trip>({
      weight: 2, unit: 'מטר', sign: 'm', sym: 'Δx', got: 'הדרך שעברתם:',
      ask: () => 'המוקד שואל: כמה מטרים עברתם?',
      answer: metres,
      hint: 'כבר יש לכם מהירות וזמן באותן יחידות.',
      how: 'מהירות כפול זמן.', math: (n) => `Δx = ${ms(n)} · ${n.minutes * 60}`,
      mistakes: (n) => [{ value: n.v * n.minutes, explain: 'כפלת קמ״ש בדקות. היחידות לא מתאימות.' }],
    }),
    part<Trip>({
      weight: 2, unit: 'ק״מ', sign: 'km', sym: 'Δx', got: 'אותה דרך בקילומטרים:',
      ask: () => 'ועל השלט כתוב בקילומטרים: כמה קילומטרים עברתם?',
      answer: (n) => metres(n) / 1000,
      hint: 'בקילומטר 1,000 מטר.',
      how: 'מחלקים ב־1,000.', math: (n) => `Δx = ${metres(n)} / 1000`,
      mistakes: (n) => [{ value: metres(n) * 1000, explain: 'כפלת במקום לחלק. קילומטר גדול ממטר.' }],
    }),
    part<Trip>({
      weight: 3, unit: 'קמ״ש', sign: 'km/h', sym: 'v₂', got: 'מהירות המשאית השנייה:',
      ask: () => 'שאלה הפוכה: משאית שנייה עברה את אותה דרך בזמן כפול. מה המהירות שלה בקמ״ש?',
      answer: (n) => n.v / 2,
      hint: 'אותה דרך, פי 2 זמן. מה קורה למהירות?',
      how: 'באותה דרך, זמן כפול פירושו חצי מהמהירות.', math: (n) => `v₂ = ${n.v} / 2`,
      mistakes: (n) => [{ value: n.v * 2, explain: 'יותר זמן לאותה דרך פירושו לאט יותר, לא מהר יותר.' }],
    }),
  ],
}
