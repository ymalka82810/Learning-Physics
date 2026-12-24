export interface Span {
  left: number
  right: number
}

const WIDTH = 84

/** איפה הסימון עומד מעל כפתור. כשיש אצבע הוא נוטה קצת לכיוון שלה. */
export function pillAt(tab: Span, finger?: number): Span {
  return lean(tab, finger, Math.min(WIDTH, tab.right - tab.left - 4))
}

/** בלשוניות הסימון ממלא את כל הכפתור */
export function fillAt(tab: Span, finger?: number): Span {
  return lean(tab, finger, tab.right - tab.left)
}

function lean(tab: Span, finger: number | undefined, width: number): Span {
  const middle = (tab.left + tab.right) / 2
  const reach = (tab.right - tab.left) / 2
  const tilt = finger === undefined ? 0 : Math.max(-reach, Math.min(reach, finger - middle)) * 0.3
  return { left: middle + tilt - width / 2, right: middle + tilt + width / 2 }
}

/** הכפתור שהכי קרוב לאצבע */
export function tabAt(tabs: Span[], x: number) {
  const far = (t: Span) => Math.abs((t.left + t.right) / 2 - x)
  return tabs.reduce((best, t, i) => (far(t) < far(tabs[best]!) ? i : best), 0)
}

/** הקצה שמוביל מהיר מהקצה שנגרר, ולכן הסימון נמתח בדרך ומתכווץ כשהוא מגיע. באלפיות שנייה */
const LEADING = 42
const TRAILING = 85

export function ease(from: Span, to: Span, ms: number): Span {
  const rightward = to.left + to.right > from.left + from.right
  const step = (a: number, b: number, leads: boolean) => {
    const next = a + (b - a) * (1 - Math.exp(-ms / (leads ? LEADING : TRAILING)))
    return Math.abs(b - next) < 0.3 ? b : next
  }
  return { left: step(from.left, to.left, !rightward), right: step(from.right, to.right, rightward) }
}
