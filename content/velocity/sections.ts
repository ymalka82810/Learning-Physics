import { formatNumber as f, seconds } from '../../src/questions/engine'
import { brakingDistance } from '../../src/physics/kinematics'
import type { mission } from '../../src/story/mission'

export type Reaction = { v: number; a: number; reaction: number }

const total = (n: Reaction) => n.v * n.reaction + brakingDistance(n.v, n.a)

export const reactionSections: NonNullable<Parameters<typeof mission<Reaction>>[0]['sections']> = {
  intro: (n) =>
    `משאית נוסעת במהירות ${n.v} מטר לשנייה, ופתאום ילד רץ אחרי כדור לכביש. לנהגת לוקח ${seconds(n.reaction)} להגיב, ואז היא בולמת, והמהירות יורדת ב־${n.a} מטר לשנייה בכל שנייה.`,
  parts: [
    {
      ask: () => 'כמה מטרים תעבור המשאית בזמן התגובה, לפני שהבלם נלחץ?',
      found: (n) => ({ text: 'הדרך בזמן התגובה:', math: `Δx₁ = ${f(n.v * n.reaction)} m` }),
      weight: 1,
      unit: 'מטר',
      answer: (n) => n.v * n.reaction,
      hint: () => 'בזמן התגובה עוד לא בולמים, ולכן המהירות קבועה.',
      solution: (n) => [{ text: 'מהירות קבועה: מהירות כפול זמן.', math: `Δx₁ = ${n.v} · ${n.reaction} = ${f(n.v * n.reaction)} m` }],
      mistakes: (n) => [{ value: n.v / n.reaction, explain: 'חילקת את המהירות בזמן. דרך היא מהירות כפול זמן.' }],
    },
    {
      ask: () => 'כמה זמן נמשכת הבלימה עצמה, מהלחיצה על הבלם ועד העצירה?',
      found: (n) => ({ text: 'זמן הבלימה:', math: `t = ${f(n.v / n.a)} s` }),
      weight: 1,
      unit: 'שניות',
      answer: (n) => n.v / n.a,
      hint: () => 'כל שנייה המהירות יורדת באותה כמות. כמה פעמים היא צריכה לרדת עד אפס?',
      solution: (n) => [{ text: 'המהירות שצריך לאבד, חלקי מה שמאבדים בכל שנייה.', math: `t = ${n.v} / ${n.a} = ${f(n.v / n.a)} s` }],
      mistakes: (n) => [{ value: n.v * n.a, explain: 'כפלת. צריך לבדוק כמה פעמים הירידה של שנייה אחת נכנסת במהירות.' }],
    },
    {
      ask: () => 'איזו דרך תעבור המשאית בזמן הבלימה בלבד?',
      found: (n) => ({ text: 'הדרך בזמן הבלימה:', math: `Δx₂ = ${f(brakingDistance(n.v, n.a))} m` }),
      weight: 2,
      unit: 'מטר',
      answer: (n) => brakingDistance(n.v, n.a),
      hint: () => 'בבלימה המהירות יורדת בקצב קבוע, ולכן המהירות הממוצעת היא חצי מההתחלתית.',
      solution: (n) => [{ text: 'נוסחת מרחק הבלימה.', math: `Δx₂ = ${n.v}² / (2 · ${n.a}) = ${f(brakingDistance(n.v, n.a))} m` }],
      mistakes: (n) => [{ value: n.v ** 2 / n.a, explain: 'כמעט. שכחת את ה־2 שבמכנה.' }],
    },
    {
      ask: (n) =>
        `שאלה הפוכה: משאית אחרת, שבולמת באותה עוצמה, השאירה סימני בלימה באורך ${f(4 * brakingDistance(n.v, n.a))} מטר, פי 4 משל המשאית שלנו. באיזו מהירות היא נסעה כשהתחילה לבלום?`,
      found: (n) => ({ text: 'בדרך בלימה פי 4, המהירות היא פי 2:', math: `v = ${2 * n.v} m/s` }),
      weight: 3,
      unit: 'מטר לשנייה',
      answer: (n) => 2 * n.v,
      hint: () => 'המהירות מופיעה בנוסחת הבלימה בריבוע. מה צריך לעשות למהירות כדי שהריבוע שלה יגדל פי 4?',
      solution: (n) => [
        { text: 'מבודדים את המהירות בנוסחת הבלימה.', math: `v² = 2 · ${n.a} · ${f(4 * brakingDistance(n.v, n.a))} = ${(2 * n.v) ** 2}` },
        { text: 'מוציאים שורש. מרחק פי 4 מגיע ממהירות פי 2 בלבד.', math: `v = √(${(2 * n.v) ** 2}) = ${2 * n.v} m/s` },
      ],
      mistakes: (n) => [{ value: 4 * n.v, explain: 'המרחק גדל פי 4, אבל המהירות בריבוע. לכן המהירות עצמה גדלה פחות.' }],
    },
    {
      ask: () => 'ובחזרה למשאית שלנו: מה כל הדרך עד העצירה, מהרגע שהנהגת ראתה את הילד?',
      found: (n) => ({ text: 'כל דרך העצירה:', math: `Δx = ${f(total(n))} m` }),
      weight: 2,
      unit: 'מטר',
      answer: total,
      hint: () => 'שני קטעים, וכבר חישבתם את שניהם.',
      solution: (n) => [
        { text: 'תגובה ועוד בלימה.', math: `Δx = ${f(n.v * n.reaction)} + ${f(brakingDistance(n.v, n.a))} = ${f(total(n))} m` },
      ],
      mistakes: (n) => [{ value: brakingDistance(n.v, n.a), explain: 'זה רק מרחק הבלימה. המשאית התקדמה גם בזמן התגובה.' }],
    },
  ],
}
