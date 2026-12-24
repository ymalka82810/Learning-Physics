import { along } from '../decor'
import type { Scene } from '../../src/engine/scene'
import { moveScene } from '../../src/engine/scenes'
import { toMetersPerSecond } from '../../src/physics/kinematics'
import { formatNumber as f } from '../../src/questions/engine'
import { int, pick } from '../../src/questions/random'
import { explorer, template, type Subtopic } from '../../src/questions/types'

type Distance = { km: number }
type Speed = { v: number }
type Trip = { v: number; minutes: number }

/** מהירויות בקמ״ש שיוצאות מספר שלם במטר לשנייה */
const SPEEDS = [18, 36, 54, 72, 90, 108]
const TRUCK_SPEEDS = [36, 54, 72, 90]
const ms = (n: Speed) => Math.round(toMetersPerSecond(n.v))
const trip = (n: Trip) => ms(n) * n.minutes * 60

const KM = { distance: 'km', speed: 'km/h', time: 'min' }
/** הזמן בציור בדקות */
const drive = (who: 'car' | 'truck', v: number, minutes: number) =>
  moveScene({
    who,
    label: `נסיעה במהירות קבועה של ${v} קמ״ש`,
    duration: minutes,
    meters: (v * minutes) / 60,
    position: (t) => (v * t) / 60,
    speed: () => v,
    units: KM,
  })

/** אותה נסיעה, ולידה רכב שני שעובר בכל שנייה 5 מטרים יותר */
export const withSecond = (who: 'car' | 'truck', v: number, minutes: number, names: [string, string]): Scene => {
  const faster = v + 18
  return {
    ...moveScene({
      who,
      label: `שני כלי רכב יוצאים יחד, והשני מהיר יותר מ־${v} קמ״ש`,
      duration: minutes,
      meters: (faster * minutes) / 60,
      position: (t) => (v * t) / 60,
      speed: () => v,
      units: KM,
      other: { position: (t) => (faster * t) / 60, names },
    }),
    // הסימונים של התשובה מציירים את הרכב הראשון, והשאלה כאן על השני
    tries: undefined,
  }
}

export const unitConversion: Subtopic = {
  id: 'units-1',
  title: 'יחידות ומעבר ביניהן',
  lesson: {
    idea: [
      '״הכפר במרחק 5״. חמישה מה? מטר, קילומטר, ימי הליכה? בפיזיקה מספר בלי יחידה לא אומר כלום.',
      'יש יחידות בסיס שכולם הסכימו עליהן: מטר לאורך, שנייה לזמן וקילוגרם למסה. לפני שמחשבים מעבירים הכול אליהן.',
      'מותר לכפול ולחלק יחידות שונות, למשל מטר חלקי שנייה. לחבר ולחסר מותר רק יחידות זהות: 3 מטר ועוד 2 שניות זה לא כלום.',
    ],
    formulas: [
      { math: '36 km/h = 10 m/s', text: 'אותה מהירות בשתי יחידות. כדאי לזכור את הזוג הזה' },
      { math: '1 km/h = (1000 m) / (3600 s)', text: 'למה זה כך: בקילומטר 1,000 מטר, ובשעה 3,600 שניות' },
      { math: 'Δx = v · t', text: 'במטר לשנייה ובשניות יוצאים מטרים. היחידות חייבות להתאים' },
    ],
    symbols: [
      { sign: 'v', meaning: 'מהירות', unit: 'מטר לשנייה (m/s), או קילומטר לשעה (km/h)' },
      { sign: 'Δx', meaning: 'העתק', unit: 'מטר (m), או קילומטר (km)' },
      { sign: 't', meaning: 'זמן', unit: 'שניות (s), דקות או שעות (h)' },
    ],
    changes: [
      { change: 'עוברים מקמ״ש למטר לשנייה', result: 'מחלקים ב־3.6, והמספר קטן. המהירות עצמה לא השתנתה.' },
      { change: 'עוברים ממטר לשנייה לקמ״ש', result: 'כופלים ב־3.6, והמספר גדל.' },
      { change: 'עוברים מקילומטר למטר', result: 'כופלים ב־1,000. ככל שהיחידה קטנה יותר, צריך יותר ממנה.' },
    ],
    explore: explorer({
      inputs: { v: { name: 'המהירות', unit: 'קמ״ש', min: 0, max: 126, step: 9, start: 72 } },
      result: { name: 'אותה מהירות', unit: 'מטר לשנייה', value: (n) => toMetersPerSecond(n.v) },
      math: (n) => `v = ${n.v} / 3.6 = ${f(toMetersPerSecond(n.v))} m/s`,
    }),
  },
  templates: [
    template<Distance>({
      id: 'units-1-distance',
      difficulty: 'easy',
      numbers: (rng) => ({ km: int(rng, 12, 95) / 10 }),
      text: (n) => `שלט בצד הדרך מראה שנשארו ${n.km} ק״מ. כמה מטרים אלה?`,
      unit: 'מטר',
      answer: (n) => n.km * 1000,
      hint: () => 'כמה מטרים יש בקילומטר אחד?',
      solution: (n) => [{ text: 'בכל קילומטר יש 1000 מטר, ולכן כופלים.', math: `${n.km} · 1000 = ${f(n.km * 1000)} m` }],
      mistakes: (n) => [
        { value: n.km * 100, explain: 'כפלת ב־100. בקילומטר יש 1000 מטר, וב־100 כופלים כשעוברים ממטר לסנטימטר.' },
        { value: n.km / 1000, explain: 'חילקת במקום לכפול. מטר קטן מקילומטר, ולכן צריך הרבה יותר מטרים.' },
      ],
      scene: (n) =>
        moveScene({
          who: 'truck',
          label: 'משאית נוסעת לאורך סרגל בקילומטרים, משלט בצד הדרך עד הכפר',
          decor: along(['sign', 0, 30, 1.5], ['village', n.km, -8]),
          duration: n.km,
          meters: n.km,
          position: (t) => t,
          units: KM,
        }),
    }),
    template<Speed>({
      id: 'units-1-speed',
      difficulty: 'medium',
      numbers: (rng) => ({ v: pick(rng, SPEEDS) }),
      text: (n) => `מד המהירות במכונית מראה ${n.v} קמ״ש. כמה זה במטר לשנייה?`,
      unit: 'מטר לשנייה',
      answer: ms,
      hint: () => 'העבירו את הקילומטרים למטרים ואת השעה לשניות, ואז חלקו.',
      solution: (n) => [
        { text: 'בשעה אחת, שהיא 3600 שניות, המכונית עוברת כך וכך מטרים.', math: `${n.v} · 1000 = ${n.v * 1000} m` },
        { text: 'מחלקים במספר השניות. זה בדיוק כמו לחלק ב־3.6.', math: `v = ${n.v * 1000} / 3600 = ${ms(n)} m/s` },
      ],
      mistakes: (n) => [
        { value: n.v * 3.6, explain: 'כפלת ב־3.6. כשעוברים מקמ״ש למטר לשנייה מחלקים.' },
        { value: (n.v * 1000) / 60, explain: 'חילקת ב־60, וזה מטרים בדקה. בשעה יש 3600 שניות.' },
      ],
      scene: (n) => drive('car', n.v, 6),
    }),
    template<Trip>({
      id: 'units-1-trip',
      difficulty: 'hard',
      numbers: (rng) => ({ v: pick(rng, TRUCK_SPEEDS), minutes: int(rng, 2, 9) }),
      text: (n) => `משאית נוסעת במהירות קבועה של ${n.v} קמ״ש במשך ${n.minutes} דקות. כמה מטרים היא עוברת?`,
      unit: 'מטר',
      answer: trip,
      hint: () => 'שלוש יחידות שונות בשאלה אחת. קודם מעבירים את המהירות למטר לשנייה ואת הזמן לשניות.',
      solution: (n) => [
        { text: 'המהירות במטר לשנייה.', math: `v = ${n.v} / 3.6 = ${ms(n)} m/s` },
        { text: 'הזמן בשניות.', math: `t = ${n.minutes} · 60 = ${n.minutes * 60} s` },
        { text: 'עכשיו היחידות מתאימות, וכופלים.', math: `Δx = ${ms(n)} · ${n.minutes * 60} = ${trip(n)} m` },
      ],
      mistakes: (n) => [
        { value: n.v * n.minutes, explain: 'כפלת קילומטר לשעה בדקות. היחידות לא מתאימות, ולכן המספר לא אומר כלום.' },
        { value: ms(n) * n.minutes, explain: 'המהירות כבר במטר לשנייה, אבל הזמן עוד בדקות.' },
        { value: n.v * n.minutes * 60, explain: 'הזמן כבר בשניות, אבל המהירות עוד בקמ״ש.' },
        { value: trip(n) / 1000, explain: 'זו הדרך בקילומטרים. ביקשו במטרים.' },
      ],
      scene: (n) => drive('truck', n.v, n.minutes),
    }),
  ],
}
