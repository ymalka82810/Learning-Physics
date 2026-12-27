/** פתרונות של ax² + bx + c = 0. roots ריק כשאין פתרון ממשי, ו־null כשזו לא משוואה ריבועית (a = 0) */
export function quadratic(a: number, b: number, c: number): { discriminant: number; roots: number[] } | null {
  if (a === 0 || ![a, b, c].every(Number.isFinite)) return null
  let discriminant = b * b - 4 * a * c
  // פתרון כפול, ולא שני פתרונות כמעט זהים בגלל שארית של החישוב הבינארי
  if (Math.abs(discriminant) <= Math.max(b * b, Math.abs(4 * a * c)) * 1e-12) discriminant = 0
  if (discriminant < 0) return { discriminant, roots: [] }
  const tidy = (x: number) => (x === 0 ? 0 : Number(x.toPrecision(12)))
  if (discriminant === 0) return { discriminant, roots: [tidy(-b / (2 * a))] }
  // בלי חיסור של שני מספרים קרובים, שמאבד ספרות כש־4ac קטן מאוד לעומת b²
  const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(discriminant)) / 2
  return { discriminant: tidy(discriminant), roots: [tidy(q / a), tidy(c / q)].sort((x, y) => y - x) }
}

/** הפרש של שתי מכפלות. כשהן שוות עד כדי שארית של החישוב הבינארי, ההפרש הוא 0 */
function cross(a: number, b: number, c: number, d: number) {
  const result = a * b - c * d
  return Math.abs(result) <= Math.max(Math.abs(a * b), Math.abs(c * d)) * 1e-12 ? 0 : result
}

/**
 * ‏a₁x + b₁y = c₁ ו־a₂x + b₂y = c₂, לפי כלל קרמר.
 * 'none': אין פתרון. 'many': אינסוף פתרונות (אותה משוואה פעמיים).
 */
export function linearSystem([a1, b1, c1, a2, b2, c2]: number[] & { length: 6 }): { x: number; y: number } | 'none' | 'many' {
  const d = cross(a1!, b2!, a2!, b1!)
  const dx = cross(c1!, b2!, c2!, b1!)
  const dy = cross(a1!, c2!, a2!, c1!)
  if (d !== 0) {
    const tidy = (n: number) => (n === 0 ? 0 : Number((n / d).toPrecision(12)))
    return { x: tidy(dx), y: tidy(dy) }
  }
  // משוואה שכל המקדמים שלה 0 והאיבר החופשי לא, אין לה פתרון
  const impossible = (a: number, b: number, c: number) => a === 0 && b === 0 && c !== 0
  return dx !== 0 || dy !== 0 || impossible(a1!, b1!, c1!) || impossible(a2!, b2!, c2!) ? 'none' : 'many'
}
