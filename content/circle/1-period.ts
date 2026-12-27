import { around, circleScene } from '../../src/engine/circle'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'
import { qty } from '../quantity'
import { FREQ, near, one, PERIOD, PI } from './symbols'

export type Turns = { turns: number; time: number; R: number }
export type Ride = { R: number; T: number }
export type Horses = { r1: number; r2: number; T: number }
export type Disc = { rpm: number; R: number; angle: number }

export const frequency = (n: Turns) => near(n.turns / n.time)
export const period = (n: Turns) => near(n.time / n.turns)
export const speed = (n: Ride) => (2 * PI * n.R) / n.T
export const omega = (n: { T: number }) => (2 * PI) / n.T
export const discOmega = (n: Disc) => (2 * PI * n.rpm) / 60
export const turnTime = (n: Disc) => n.angle / (6 * n.rpm)
export const rimArc = (n: Disc) => (n.R * n.angle * PI) / 180

export const turnsScene = (n: Turns) =>
  circleScene({ label: 'קרוסלה מסתובבת בקצב קבוע', R: n.R, s: around((2 * PI * n.R * n.turns) / n.time), who: 'child', link: 'arm', radius: 'R', duration: Math.min(8, period(n) * 2) })
export const rideScene = (n: Ride) =>
  circleScene({ label: 'ילד יושב בקרוסלה שמסתובבת בקצב קבוע', R: n.R, s: around(speed(n)), who: 'child', link: 'arm', duration: Math.min(8, n.T) })
export const horsesScene = (n: Horses) =>
  circleScene({ label: 'שני סוסים בקרוסלה, במרחקים שונים מהמרכז', R: n.r2, s: around((2 * PI * n.r2) / n.T), who: 'child', link: 'arm', radius: `r₂ = ${n.r2} m`, note: `r₁ = ${n.r1} m`, duration: Math.min(8, n.T) })
export const discScene = (n: Disc) =>
  circleScene({ label: 'נקודה בשפה של דיסקה מסתובבת', R: n.R, s: around(discOmega(n) * n.R), who: 'coin', link: 'arm', duration: Math.min(8, (2 * PI) / discOmega(n)) })

export const turnsIntro = (n: Turns) => `קרוסלה ביריד משלימה ${qty(n.turns, 'סיבובים')} בתוך ${qty(n.time, 's')}, בקצב קבוע.`
export const rideIntro = (n: Ride) => `ילד יושב בקרוסלה במרחק ${qty(n.R, 'm')} מהמרכז. זמן המחזור של הקרוסלה ${qty(n.T, 's')}.`
export const horsesIntro = (n: Horses) => `בקרוסלה שזמן המחזור שלה ${qty(n.T, 's')} יש שני סוסים: האחד במרחק ${qty(n.r1, 'm')} מהמרכז, והשני במרחק ${qty(n.r2, 'm')} ממנו.`
export const discIntro = (n: Disc) => `דיסקה שרדיוסה ${qty(n.R, 'm')} מסתובבת בקצב קבוע של ${qty(n.rpm, 'סיבובים')} בדקה.`

export const RIDES: Ride[] = [{ R: 2, T: 3 }, { R: 3, T: 4 }, { R: 4, T: 9 }, { R: 5, T: 9 }, { R: 3, T: 9 }]
export const HORSES: Horses[] = [{ r1: 2, r2: 5, T: 9 }, { r1: 1, r2: 3, T: 6 }, { r1: 2, r2: 4, T: 7 }, { r1: 1, r2: 5, T: 6 }]
export const DISCS: Disc[] = [{ rpm: 30, R: 0.5, angle: 90 }, { rpm: 45, R: 0.2, angle: 135 }, { rpm: 20, R: 1.5, angle: 120 }, { rpm: 15, R: 2, angle: 180 }]

export const periodAndSpeed: Subtopic = {
  id: 'circle-1',
  title: 'זמן מחזור, תדירות ומהירות',
  lesson: {
    idea: [
      'בתנועה מעגלית במהירות קבועה הגוף חוזר לאותה נקודה שוב ושוב. הזמן של סיבוב אחד הוא זמן המחזור, ומספר הסיבובים בשנייה הוא התדירות.',
      'בסיבוב אחד עוברים את היקף המעגל, ולכן המהירות הקווית היא ההיקף חלקי זמן המחזור. המהירות הזאת תמיד משיקה למעגל.',
      'המהירות הזוויתית ω אומרת איזו זווית עוברים בשנייה, ברדיאנים. בקרוסלה לכולם אותה ω, אבל מי שרחוק מהמרכז עובר דרך ארוכה יותר, ולכן מהר יותר.',
    ],
    formulas: [
      { math: `${FREQ} = 1 / ${PERIOD}`, text: 'תדירות וזמן מחזור' },
      { math: `v = (2 · π · R) / ${PERIOD}`, text: 'מהירות קווית' },
      { math: `ω = (2 · π) / ${PERIOD}`, text: 'מהירות זוויתית' },
      { math: 'v = ω · R', text: 'הקשר בין שתי המהירויות' },
      { math: 'Δs = R · θ', text: 'אורך הקשת, כשהזווית ברדיאנים' },
    ],
    symbols: [
      { sign: PERIOD, meaning: 'זמן מחזור', unit: 'שניות' },
      { sign: FREQ, meaning: 'תדירות', unit: 'הרץ' },
      { sign: 'R', meaning: 'רדיוס הסיבוב', unit: 'מטר' },
      { sign: 'v', meaning: 'מהירות קווית', unit: 'מטר לשנייה' },
      { sign: 'ω', meaning: 'מהירות זוויתית', unit: 'רדיאן לשנייה' },
      { sign: 'θ', meaning: 'זווית. סיבוב שלם הוא 2π רדיאן', unit: 'רדיאן' },
    ],
    changes: [
      { change: 'מתרחקים מהמרכז פי 2', result: 'המהירות הקווית כפולה, המהירות הזוויתית לא משתנה.' },
      { change: 'זמן המחזור קצר פי 2', result: 'התדירות, ω ו־v כפולות.' },
    ],
    explore: explorer({
      inputs: {
        R: { name: 'הרדיוס', unit: 'מטר', min: 1, max: 10, step: 1, start: 3 },
        T: { name: 'זמן המחזור', unit: 'שניות', min: 2, max: 20, step: 1, start: 6 },
      },
      result: { name: 'המהירות הקווית', unit: 'מטר לשנייה', value: (n) => (2 * PI * n.R) / n.T },
      math: (n) => `v = (2 · π · ${n.R}) / ${n.T} = ${f((2 * PI * n.R) / n.T)} m/s`,
    }),
  },
  templates: [
    template<Turns>({
      id: 'circle-1-turns',
      difficulty: 'easy',
      numbers: (rng) => ({ ...pick(rng, [{ turns: 5, time: 20 }, { turns: 12, time: 60 }, { turns: 8, time: 40 }, { turns: 10, time: 25 }]), R: int(rng, 2, 5) }),
      text: (n) => `${turnsIntro(n)} מהו זמן המחזור של הקרוסלה?`,
      unit: 'שניות',
      answer: period,
      hint: () => 'זמן מחזור הוא הזמן של סיבוב אחד.',
      solution: (n) => [{ text: 'הזמן חלקי מספר הסיבובים.', math: `${PERIOD} = ${n.time} / ${n.turns} = ${f(period(n))} s` }],
      mistakes: (n) => [{ value: frequency(n), explain: 'זו התדירות. זמן מחזור הוא כמה שניות נמשך סיבוב אחד.' }],
      scene: turnsScene,
    }),
    template<Ride>({
      id: 'circle-1-speed',
      difficulty: 'medium',
      numbers: (rng) => ({ ...pick(rng, RIDES) }),
      text: (n) => `${rideIntro(n)} מהי מהירותו הקווית של הילד?`,
      unit: 'מטר לשנייה',
      answer: (n) => one(speed(n)),
      hint: () => 'בזמן מחזור אחד עוברים היקף שלם.',
      solution: (n) => [{ text: 'ההיקף חלקי זמן המחזור.', math: `v = (2 · π · ${n.R}) / ${n.T} = ${f(one(speed(n)))} m/s` }],
      mistakes: (n) => [{ value: omega(n), explain: 'זו המהירות הזוויתית. המהירות הקווית תלויה גם ברדיוס.' }, { value: n.R / n.T, explain: 'הדרך בסיבוב אחד היא ההיקף, לא הרדיוס.' }],
      scene: rideScene,
    }),
    template<Horses>({
      id: 'circle-1-horses',
      difficulty: 'hard',
      numbers: (rng) => ({ ...pick(rng, HORSES) }),
      text: (n) => `${horsesIntro(n)} בכמה גדולה המהירות הקווית של הסוס הרחוק מזו של הקרוב?`,
      unit: 'מטר לשנייה',
      answer: (n) => one(omega(n) * (n.r2 - n.r1)),
      hint: () => 'לשני הסוסים אותה מהירות זוויתית.',
      solution: (n) => [
        { text: 'המהירות הזוויתית.', math: `ω = (2 · π) / ${n.T} = ${f(omega(n))} rad/s` },
        { text: 'הפרש המהירויות הקוויות.', math: `Δv = ω · (${n.r2} − ${n.r1}) = ${f(one(omega(n) * (n.r2 - n.r1)))} m/s` },
      ],
      mistakes: () => [{ value: 0, explain: 'אותה מהירות זוויתית, אבל לא אותה מהירות קווית.' }],
      scene: horsesScene,
    }),
    template<Disc>({
      id: 'circle-1-disc',
      difficulty: 'challenge',
      numbers: (rng) => ({ ...pick(rng, DISCS) }),
      text: (n) => `${discIntro(n)} תוך כמה זמן מתקדמת נקודה על הדיסקה בזווית של \u2066${n.angle}°\u2069?`,
      unit: 'שניות',
      answer: turnTime,
      hint: () => 'עברו לסיבובים בשנייה, ואת הזווית לרדיאנים.',
      solution: (n) => [
        { text: 'המהירות הזוויתית.', math: `ω = (2 · π · ${n.rpm}) / 60 = ${f(discOmega(n))} rad/s` },
        { text: 'הזווית ברדיאנים חלקי המהירות הזוויתית.', math: `t = ((${n.angle} · π) / 180) / ω = ${f(turnTime(n))} s` },
      ],
      mistakes: (n) => [{ value: n.angle / discOmega(n), explain: 'הזווית במעלות. ω נמדדת ברדיאנים לשנייה.' }],
      scene: discScene,
    }),
  ],
}
