/*
 * השורה שכותבים בה תמיד מעל המקלדת. כשנוגעים בשדה בטלפון, גוללים אותו לחלק העליון של המסך.
 * לא מסתמכים על גודל המקלדת: בתוך אפליקציה אחרת הדפדפן לא תמיד יודע שהיא נפתחה.
 */
const FIELDS = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="password"], input[type="number"], input[type="tel"], input[type="url"]'
/** מקומות שמסדרים את עצמם סביב המקלדת, ולכן לא נוגעים בהם */
const SELF = '.chat, .ansbar, .calculator, dialog'

export function startKeyboardRoom() {
  if (!window.matchMedia('(pointer: coarse)').matches) return
  let field: HTMLElement | null = null
  let timer = 0
  const view = window.visualViewport

  const place = () => {
    if (!field?.isConnected) return
    const height = view?.height ?? window.innerHeight
    const { top } = field.getBoundingClientRect()
    // כבר בחלק העליון: לא מזיזים
    if (top >= height * 0.08 && top <= height * 0.3) return
    const before = field.style.scrollMarginTop
    field.style.scrollMarginTop = `${Math.round(height * 0.18)}px`
    field.scrollIntoView({ block: 'start', inline: 'nearest' })
    field.style.scrollMarginTop = before
  }
  const later = () => {
    window.clearTimeout(timer)
    // אחרי שהמקלדת של האתר או של הטלפון נפתחה
    timer = window.setTimeout(place, 120)
  }

  document.addEventListener('focusin', (e) => {
    const target = e.target as HTMLElement
    if (!target.matches(FIELDS) || target.closest(SELF)) return
    field = target
    // מקום לגלול גם שדה שנמצא בסוף העמוד
    document.body.style.paddingBottom = '65vh'
    later()
  })
  document.addEventListener('focusout', () => {
    field = null
    window.clearTimeout(timer)
    // ממתינים, כדי שהעמוד לא יקפוץ באמצע לחיצה על כפתור
    timer = window.setTimeout(() => (document.body.style.paddingBottom = ''), 400)
  })
  view?.addEventListener('resize', later)
}
