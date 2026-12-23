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
      id: 'x₁',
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
      id: 't',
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
      id: 'x₂',
      uses: ['t'],
      ask: () => 'איזו דרך תעבור המשאית בזמן הבלימה בלבד?',
      found: (n) => ({ text: 'הדרך בזמן הבלימה:', math: `Δx₂ = ${f(brakingDistance(n.v, n.a))} m` }),
      weight: 2,
      unit: 'מטר',
      answer: (n) => brakingDistance(n.v, n.a),
      hint: () => 'בבלימה המהירות יורדת בקצב קבוע, ולכן המהירות הממוצעת היא חצי מההתחלתית.',
      solution: (n) => [{ text: 'מהירות ממוצעת כפול זמן הבלימה.', math: `Δx₂ = ${f(n.v / 2)} · ${f(n.v / n.a)} = ${f(brakingDistance(n.v, n.a))} m` }],
      mistakes: (n) => [{ value: n.v ** 2 / n.a, explain: 'כפלת במהירות ההתחלתית. המשאית מאטה, ולכן כופלים במהירות הממוצעת.' }],
    },
    {
      id: 'x',
      uses: ['x₁', 'x₂'],
      ask: () => 'מה כל הדרך עד העצירה, מהרגע שהנהגת ראתה את הילד?',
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
