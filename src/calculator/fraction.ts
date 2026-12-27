/** התוצאה כשבר פשוט, או null כשהיא שלמה או שאין שבר קטן שמתאים לה (כמו √2) */
export function asFraction(value: number): { top: number; bottom: number } | null {
  const size = Math.abs(value)
  if (!Number.isFinite(value) || size > 1e9) return null
  // שבר משולב
  let [top, lastTop, bottom, lastBottom, rest] = [Math.floor(size), 1, 1, 0, size - Math.floor(size)]
  while (rest > 0 && Math.abs(top / bottom - size) > Math.max(1, size) * 1e-11) {
    const next = 1 / rest
    const whole = Math.floor(next)
    ;[top, lastTop] = [whole * top + lastTop, top]
    ;[bottom, lastBottom] = [whole * bottom + lastBottom, bottom]
    rest = next - whole
    if (bottom > 10_000) return null
  }
  if (bottom === 1 || Math.abs(top / bottom - size) > Math.max(1, size) * 1e-11) return null
  return { top: Math.sign(value) * top, bottom }
}
