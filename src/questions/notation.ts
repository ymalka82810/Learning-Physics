/*
 * לא בכל מקום לימוד מסמנים אותו דבר. בתוכן כותבים תמיד את הסימון הנפוץ,
 * וכאן הוא מוחלף בזמן ההצגה בסימון שהמורה קבע לכיתה. החישובים לא משתנים.
 */

/**
 * לכל גודל: האפשרויות, והראשונה היא הנפוצה ומה שכותבים בתוכן.
 * סימון לא יכול להופיע אצל שני גדלים, ולא להיות סימון שכבר יש לו משמעות אחרת בתוכן (למשל u או n).
 * אותם מפתחות מופיעים ב־firestore.rules.
 */
export const NOTATION = {
  displacement: { name: 'העתק', options: ['Δx', 's', 'S', 'd', 'Δr'], sample: 'Δx = v · t' },
  start: { name: 'מהירות התחלתית', options: ['v₀', 'vᵢ'], sample: 'v = v₀ + a · t' },
  average: { name: 'מהירות ממוצעת', options: ['v̄', '⟨v⟩', 'vₐᵥ'], sample: 'v̄ = Δx / t' },
  time: { name: 'זמן', options: ['t', 'Δt'], sample: 'v = Δx / t' },
  net: { name: 'שקול הכוחות', options: ['ΣF', 'R', 'Fₙₑₜ'], sample: 'ΣF = m · a' },
  weight: { name: 'משקל', options: ['W', 'G', 'Fg'], sample: 'W = m · g' },
  normal: { name: 'נורמל', options: ['N', 'Fₙ'], sample: 'f = μ · N' },
  friction: { name: 'חיכוך', options: ['f', 'Ff'], sample: 'f = μ · N' },
  tension: { name: 'מתיחות', options: ['T', 'Fₜ'], sample: 'T = m · a' },
  angle: { name: 'זווית', options: ['θ', 'α', 'β', 'φ'], sample: 'a = g · sinθ' },
  second: { name: 'היחידה שנייה', options: ['s', 'sec'], sample: 'v = 5 m/s' },
} as const

export type Quantity = keyof typeof NOTATION
export const QUANTITIES = Object.keys(NOTATION) as Quantity[]
export type Notation = Record<Quantity, string>

/** מה ששמור בכיתה, אחרי בדיקה. מה שחסר או לא מוכר מקבל את הסימון הנפוץ */
export function toNotation(saved: unknown): Notation {
  const chosen = (saved ?? {}) as Partial<Record<Quantity, unknown>>
  return Object.fromEntries(
    QUANTITIES.map((q) => {
      const options: readonly string[] = NOTATION[q].options
      return [q, options.find((o) => o === chosen[q]) ?? options[0]]
    }),
  ) as Notation
}

/** מה שנראה כמו סימון של גודל. יחידות נבדקות לפי מה שלפניהן: ב־"N = 5 N" רק הראשון הוא הנורמל */
const SIGNS = new RegExp(
  [
    'Δx|ΣF(?!\\u2060)|Δt|v₀|v̄|θ(?!\\u2060)',
    '(?<![A-Za-zΔΣ])W(?![A-Za-z])',
    '(?<![A-Za-zΔΣ])T(?![A-Za-z\\u2060])',
    '(?<![A-Za-zΔΣ]|[\\d?)] )N(?![A-Za-z/])',
    '(?<![A-Za-zΔΣ])f[ₖₛ]?(?![A-Za-z\\u2060])',
    // t₁ הוא רגע מסוים, וציר הזמן של גרף נשאר t
    '(?<![A-Za-zΔΣ])t(?![A-Za-z₀-₉]| \\[)',
    '(?<=[\\d?] |/|\\(|\\[)s(?![A-Za-z])',
  ].join('|'),
  'g',
)

/**
 * מחליף את הסימונים בנוסחה, ברשימת הסימונים או בתרשים.
 * prose: משפט בעברית, או יחידה שעומדת לבד. שם T הוא תמיד זמן כולל, ואות בודדת בסוגריים היא יחידה.
 */
export function inNotation(text: string, chosen: Notation, prose = false) {
  // בנושא ״דרך והעתק״ הדרך היא s. מי שבחר s להעתק מקבל d לדרך, כדי שלא יהיו שני s
  const road = !prose && chosen.displacement.toLowerCase() === 's' ? text.replace(/^s(?=[₁₂]? =|$)/, 'd') : text
  // בכמה שאלות T הוא זמן כולל, ומזהים אותו לפי היחידה
  const totalTime = prose || /^T = .* s$/.test(text)
  return road.replace(SIGNS, (sign, at: number) => {
    const alone = road[at - 1] === '(' && road[at + sign.length] === ')'
    switch (sign) {
      case 'Δx':
        return chosen.displacement
      case 'ΣF':
        return chosen.net
      case 'Δt':
        // הפרש בין שני זמנים, כשגם הזמן עצמו מסומן כך
        return chosen.time === 'Δt' ? 'Δt′' : sign
      case 'v₀':
        return chosen.start
      case 'v̄':
        return chosen.average
      case 'θ':
        return chosen.angle
      case 'W':
        return chosen.weight
      case 'T':
        return totalTime ? sign : chosen.tension
      case 'N':
        return alone || (prose && road === 'N') ? sign : chosen.normal
      case 't':
        // v(t) הוא פונקציה, ו״ב־t = 3״ הוא רגע
        return alone || /^ב־t = /.test(road.slice(at - 2)) ? sign : chosen.time
      case 's':
        return chosen.second
      default:
        // fₖ ו־fₛ מבדילים בין קינטי לסטטי, ולכן הם משתנים רק כשהאות עצמה אחרת
        return sign === 'f' ? chosen.friction : chosen.friction === 'Ff' ? `F${sign}` : sign
    }
  })
}
